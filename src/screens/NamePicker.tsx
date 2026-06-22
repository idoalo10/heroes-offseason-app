import { useEffect, useState, useRef } from 'react'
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
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<Player | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.from('players').select('*').order('name')
      .then(({ data }) => { setPlayers(data ?? []); setLoading(false) })
  }, [])

  const filtered = players.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  function handleSelect(player: Player) {
    setSelected(player)
    setSearch(player.name)
    setOpen(false)
  }

  function handleConfirm() {
    if (!selected) return
    storePlayerId(selected.id)
    onSelect(selected.id)
  }

  return (
    <div className="min-h-svh bg-[#1f2533] flex flex-col items-center justify-start px-4 pt-12 pb-8">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="Heroes" className="w-32 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-1">Off-Season Training</h1>
          <p className="text-[#b0babd] text-sm">Select your name to get started</p>
        </div>

        <div className="relative mb-4">
          <input
            ref={inputRef}
            type="text"
            placeholder={loading ? 'Loading...' : 'Search your name...'}
            value={search}
            disabled={loading}
            onChange={e => { setSearch(e.target.value); setSelected(null); setOpen(true) }}
            onFocus={() => setOpen(true)}
            className="w-full bg-[#252d3d] border border-[#2d3748] rounded-xl px-4 py-3 text-white placeholder-[#5a6578] text-base outline-none focus:border-[#307ebf]"
          />

          {open && filtered.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-[#252d3d] border border-[#2d3748] rounded-xl shadow-xl overflow-hidden max-h-64 overflow-y-auto">
              {filtered.map(player => (
                <button
                  key={player.id}
                  onMouseDown={e => { e.preventDefault(); handleSelect(player) }}
                  className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-[#2d3748] active:bg-[#2d3748] border-b border-[#2d3748] last:border-0"
                >
                  <div>
                    <div className="text-white font-medium">{player.name}</div>
                    <div className="text-[#b0babd] text-xs">{player.position}</div>
                  </div>
                  {selected?.id === player.id && <span className="text-[#307ebf]">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {selected && (
          <button
            onClick={handleConfirm}
            className="w-full bg-[#307ebf] text-white font-bold rounded-2xl py-4 text-lg active:opacity-90 transition-opacity"
          >
            Let's go, {selected.name.split(' ')[0]} →
          </button>
        )}
      </div>
    </div>
  )
}
