import React, { useState } from 'react'
import TeacherView from './components/TeacherView.jsx'
import StudentView from './components/StudentView.jsx'

export default function App() {
  const [role, setRole] = useState(null)

  return (
    <div className="container">
      <div className="card">
        <div className="header">
          <h1>Live Polling System</h1>
          <span className="badge">React + Socket.io</span>
        </div>

        {!role && (
          <div className="grid">
            <div className="card">
              <h2>Teacher</h2>
              <p className="hint">Create a new poll and control questions.</p>
              <button className="btn" onClick={() => setRole('teacher')}>Continue as Teacher</button>
            </div>
            <div className="card">
              <h2>Student</h2>
              <p className="hint">Join with a Poll ID and submit answers.</p>
              <button className="btn" onClick={() => setRole('student')}>Continue as Student</button>
            </div>
          </div>
        )}

        {role === 'teacher' && <TeacherView onBack={() => setRole(null)} />}
        {role === 'student' && <StudentView onBack={() => setRole(null)} />}
      </div>
    </div>
  )
}
