import React, { useEffect, useState } from 'react'

export default function Countdown({ expiresAt }) {
  const [remaining, setRemaining] = useState(Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)))

  useEffect(() => {
    const id = setInterval(() => {
      setRemaining(Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)))
    }, 250)
    return () => clearInterval(id)
  }, [expiresAt])

  return (
    <div>
      <strong>Time Left:</strong> {remaining}s
      <div className="progress" aria-hidden>
        <div style={{ width: `${(remaining/Math.max(1, (expiresAt - (expiresAt-remaining*1000))/1000))*100}%` }} />
      </div>
    </div>
  )
}
