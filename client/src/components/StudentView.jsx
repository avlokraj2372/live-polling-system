import React, { useEffect, useState } from 'react'
import { socket } from '../sockets'
import Countdown from './Countdown.jsx'
import Results from './Results.jsx'

export default function StudentView({ onBack }) {
  const [pollId, setPollId] = useState('')
  const [name, setName] = useState('')
  const [joined, setJoined] = useState(false)
  const [question, setQuestion] = useState(null) // {id, question, options, timeLimit, expiresAt}
  const [selected, setSelected] = useState(null)
  const [results, setResults] = useState(null)

  useEffect(() => {
    const h1 = (data) => {
      setQuestion(data); setResults(null); setSelected(null);
    }
    const h2 = (data) => {
      setQuestion(null)
      setResults(data)
    }
    socket.on('poll:question', h1)
    socket.on('poll:results', h2)
    return () => {
      socket.off('poll:question', h1)
      socket.off('poll:results', h2)
    }
  }, [])

  const join = () => {
    if (!pollId.trim()) return alert('Enter Poll ID')
    socket.emit('student:join', { pollId: pollId.trim().toUpperCase(), name })
    setJoined(true)
  }

  const submit = () => {
    if (selected == null) return alert('Select an option')
    socket.emit('poll:answer', { pollId, questionId: question.id, optionIndex: selected })
  }

  return (
    <div className="card">
      <div className="header">
        <button className="btn secondary" onClick={onBack}>← Back</button>
      </div>

      {!joined ? (
        <div className="grid">
          <div className="card">
            <h3>Join Poll</h3>
            <input className="input" placeholder="Your Name (optional)" value={name} onChange={e=>setName(e.target.value)} />
            <input className="input" placeholder="Poll ID" value={pollId} onChange={e=>setPollId(e.target.value.toUpperCase())} />
            <button className="btn" onClick={join}>Join</button>
            <p className="hint">Ask your teacher for the Poll ID.</p>
          </div>
        </div>
      ) : (
        <>
          {!question && !results && <p className="hint">Waiting for the next question…</p>}

          {question && (
            <div className="card">
              <h3>Question</h3>
              <p><strong>Q:</strong> {question.question}</p>
              <Countdown expiresAt={question.expiresAt} />
              <ul className="list">
                {question.options.map((opt, i) => (
                  <li key={i} className="option" style={{ marginBottom: 8 }}>
                    <input type="radio" id={`opt-${i}`} name="opt" checked={selected===i} onChange={()=>setSelected(i)} />
                    <label htmlFor={`opt-${i}`}>{opt}</label>
                  </li>
                ))}
              </ul>
              <button className="btn" onClick={submit}>Submit</button>
            </div>
          )}

          {results && <Results {...results} />}
        </>
      )}
    </div>
  )
}
