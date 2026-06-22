import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { clearStoredPlayer } from '../lib/player'
import type { Player } from '../lib/database.types'

interface Props {
  playerId: string | null
  setPlayerId: (id: string | null) => void
}

export default function PlayerLayout({ playerId, setPlayerId }: Props) {
  const [player, setPlayer] = useState<Player | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!playerId) {
      navigate('/', { replace: true })
      return
    }
    supabase
      .from('players')
      .select('*')
      .eq('id', playerId)
      .single()
      .then(({ data }) => setPlayer(data))
  }, [playerId, navigate])

  function handleLogout() {
    clearStoredPlayer()
    setPlayerId(null)
    navigate('/', { replace: true })
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center gap-1 px-4 py-2 text-xs font-medium transition-colors ${
      isActive ? 'text-[#307ebf]' : 'text-[#5a6578]'
    }`

  return (
    <div className="min-h-svh bg-[#1f2533] flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between px-4 pt-10 pb-3 border-b border-[#2d3748]">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="Heroes" className="w-8 h-8 object-contain" />
          <div>
            <div className="text-white font-semibold text-sm">{player?.name ?? '...'}</div>
            <div className="text-[#b0babd] text-xs">{player?.position}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="text-[#b0babd] text-xs px-3 py-1.5 rounded-lg border border-[#2d3748] active:bg-[#252d3d]"
        >
          Switch
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        <Outlet />
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[#1a2030] border-t border-[#2d3748] flex justify-around pb-safe-area-inset-bottom">
        <NavLink to="/workout" className={navClass}>
          <span className="text-xl">💪</span>
          <span>Workout</span>
        </NavLink>
        <NavLink to="/videos" className={navClass}>
          <span className="text-xl">🎥</span>
          <span>Videos</span>
        </NavLink>
        <NavLink to="/progress" className={navClass}>
          <span className="text-xl">📊</span>
          <span>Progress</span>
        </NavLink>
      </nav>
    </div>
  )
}
