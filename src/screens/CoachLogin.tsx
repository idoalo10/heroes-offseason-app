import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const COACH_PASSWORD = import.meta.env.VITE_COACH_PASSWORD as string

export default function CoachLogin() {
  const [pw, setPw] = useState('')
  const [error, setError] = useState(false)
  const navigate = useNavigate()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (pw === COACH_PASSWORD) {
      sessionStorage.setItem('coach_authed', '1')
      navigate('/coach/dashboard')
    } else {
      setError(true)
      setPw('')
    }
  }

  return (
    <div className="min-h-svh bg-[#1f2533] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="Heroes" className="w-24 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-1">Coach Dashboard</h1>
          <p className="text-[#b0babd] text-sm">Enter the coach password</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="password"
            placeholder="Password"
            value={pw}
            onChange={e => { setPw(e.target.value); setError(false) }}
            className="w-full bg-[#252d3d] border border-[#2d3748] rounded-xl px-4 py-3 text-white placeholder-[#5a6578] text-base outline-none focus:border-[#307ebf]"
          />
          {error && <p className="text-red-400 text-sm">Wrong password</p>}
          <button type="submit" className="w-full bg-[#307ebf] text-white font-semibold rounded-xl py-3 text-base active:opacity-90">
            Enter
          </button>
        </form>
      </div>
    </div>
  )
}
