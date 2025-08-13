import React from 'react'

export default function Results({ question, options, results }) {
  const total = results.reduce((a,b)=>a+b,0) || 1
  return (
    <div className="card">
      <h3>Results</h3>
      <p><strong>Q:</strong> {question}</p>
      <ul className="list">
        {options.map((opt, i) => {
          const count = results[i] || 0
          const pct = Math.round((count / total) * 100)
          return (
            <li key={i} style={{ marginBottom: 12 }}>
              <div className="option"><span className="badge">{pct}%</span> {opt}</div>
              <div className="hint">{count} vote(s)</div>
              <div className="progress"><div style={{ width: `${pct}%` }} /></div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
