import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { storePlayerId } from '../lib/player'
import type { Player } from '../lib/database.types'

interface Props {
  onSelect: (id: string) => void
}

export default function NamePicker({ onSelect }: Props) {
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    supabase
      .from('players')
      .select('*')
      .order('name')
      .then(({ data }) => {
        setPlayers(data ?? [])
        setLoading(false)
      })
  }, [])

  function handleSelect(player: Player) {
    storePlayerId(player.id)
    onSelect(player.id)
  }

  const filtered = players.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-svh bg-[#1f2533] flex flex-col items-center justify-start px-4 pt-12 pb-8">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="Heroes" className="w-32 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-1">Off-Season Training</h1>
          <p className="text-[#b0babd] text-sm">Pick your name to get started</p>
        </div>

        <input
          type="text"
          placeholder="Search your name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-[#252d3d] border border-[#2d3748] rounded-xl px-4 py-3 text-white placeholder-[#5a6578] text-base mb-3 outline-none focus:border-[#307ebf]"
        />

        {loading ? (
          <div className="text-center text-[#b0babd] py-8">Loading...</div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map(player => (
              <button
                key={player.id}
                onClick={() => handleSelect(player)}
                className="w-full bg-[#252d3d] border border-[#2d3748] rounded-xl px-4 py-4 text-left flex items-center justify-between active:bg-[#2d3748] transition-colors"
              >
                <div>
                  <div className="text-white font-medium">{player.name}</div>
                  <div className="text-[#b0babd] text-sm">{player.position}</div>
                </div>
                <span className="text-[#307ebf]">›</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="text-center text-[#b0babd] py-8">No players found</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
