import React, { useEffect, useMemo, useState } from 'react'
import { socket } from '../sockets'
import Results from './Results.jsx'

export default function TeacherView({ onBack }) {
  const [pollId, setPollId] = useState('')
  const [created, setCreated] = useState(false)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [timeLimit, setTimeLimit] = useState(60)
  const [active, setActive] = useState(null) // {id, question, options, timeLimit, expiresAt}
  const [partial, setPartial] = useState(null) // {counts, total}
  const [results, setResults] = useState(null)
  const [history, setHistory] = useState([])
  const [studentsCount, setStudentsCount] = useState(0)

  useEffect(() => {
    const h1 = (data) => setHistory(data.history || [])
    const h2 = (data) => setActive(data)
    const h3 = (data) => setResults(data)
    const h4 = (data) => setPartial(data)
    const h5 = (data) => setStudentsCount(data.count)
    socket.on('teacher:joined', h1)
    socket.on('poll:question', h2)
    socket.on('poll:results', h3)
    socket.on('poll:partial', h4)
    socket.on('students:count', h5)
    return () => {
      socket.off('teacher:joined', h1)
      socket.off('poll:question', h2)
      socket.off('poll:results', h3)
      socket.off('poll:partial', h4)
      socket.off('students:count', h5)
    }
  }, [])

  const createPoll = async () => {
    const res = await fetch((import.meta.env.VITE_SERVER_URL || 'http://localhost:5000') + '/api/polls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    })
    const { pollId: id } = await res.json()
    setPollId(id)
    socket.emit('teacher:join', { pollId: id })
    setCreated(true)
  }

  const startPoll = () => {
    if (!question.trim()) return alert('Enter a question')
    const clean = options.map(o => o.trim()).filter(Boolean)
    if (clean.length < 2) return alert('At least 2 options')
    setResults(null); setPartial(null)
    socket.emit('poll:start', { pollId, question, options: clean, timeLimit: Number(timeLimit) || 60 })
    setQuestion(''); setOptions(['',''])
  }

  const endEarly = () => {
    socket.emit('poll:end', { pollId })
  }

  const addOption = () => setOptions(prev => prev.length >= 6 ? prev : [...prev, ''])
  const removeOption = (i) => setOptions(prev => prev.filter((_,idx) => idx !== i))

  return (
    <div className="card">
      <div className="header">
        <button className="btn secondary" onClick={onBack}>← Back</button>
        <div>Students Connected: <span className="badge">{studentsCount}</span></div>
      </div>

      {!created ? (
        <div className="center">
          <button className="btn" onClick={createPoll}>Create New Poll</button>
        </div>
      ) : (
        <>
          <p>Share this <strong>Poll ID</strong> with students: <span className="kbd">{pollId}</span></p>

          {!active && !results && (
            <div className="card">
              <h3>New Question</h3>
              <input className="input" placeholder="Type your question..." value={question} onChange={e=>setQuestion(e.target.value)} />
              <div style={{ marginTop: 8 }}>
                {options.map((opt, i) => (
                  <div className="option" key={i} style={{ marginBottom: 6 }}>
                    <input className="input" placeholder={`Option ${i+1}`} value={opt}
                      onChange={e=>setOptions(prev => prev.map((v,idx)=> idx===i? e.target.value : v))} />
                    {options.length > 2 && <button className="btn secondary" onClick={()=>removeOption(i)}>Remove</button>}
                  </div>
                ))}
                <div className="row">
                  <button className="btn secondary" onClick={addOption}>+ Add Option</button>
                  <input className="input" style={{ maxWidth: 160 }} type="number" min="10" max="300" value={timeLimit} onChange={e=>setTimeLimit(e.target.value)} />
                  <span className="hint">Time Limit (seconds)</span>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <button className="btn" onClick={startPoll}>Start Poll</button>
              </div>
            </div>
          )}

          {active && (
            <div className="card">
              <h3>Poll Live</h3>
              <p><strong>Q:</strong> {active.question}</p>
              <p className="hint">Ends automatically after {active.timeLimit}s or end early.</p>
              <button className="btn secondary" onClick={endEarly}>End Now</button>
              {partial && (
                <div style={{ marginTop: 12 }}>
                  <h4>Live Submissions: {partial.total}</h4>
                  {active.options.map((o, i) => (
                    <div key={i} style={{ marginBottom: 6 }}>
                      <div>{o}</div>
                      <div className="progress"><div style={{ width: `${(partial.counts[i] || 0) * 5}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {results && <Results {...results} />}

          {!!history.length && (
            <div className="card" style={{ marginTop: 12 }}>
              <h3>Past Questions</h3>
              <ul className="list">
                {history.map((h, idx) => (
                  <li key={idx} style={{ marginBottom: 10 }}>
                    <div className="hint">Q{idx+1}</div>
                    <div><strong>{h.question}</strong></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
