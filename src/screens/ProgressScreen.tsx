import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Checkin, Exercise } from '../lib/database.types'

interface Props {
  playerId: string | null
}

interface DaySummary {
  date: string
  dayName: string
  done: number
  total: number
  checkins: (Checkin & { exercise: Exercise })[]
}

export default function ProgressScreen({ playerId }: Props) {
  const [summaries, setSummaries] = useState<DaySummary[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedDate, setExpandedDate] = useState<string | null>(null)

  useEffect(() => {
    if (!playerId) return
    async function load() {
      const { data: checkins } = await supabase
        .from('checkins').select('*').eq('player_id', playerId!).order('date', { ascending: false })
      if (!checkins || checkins.length === 0) { setSummaries([]); setLoading(false); return }

      const exerciseIds = [...new Set(checkins.map(c => c.exercise_id))]
      const { data: exercises } = await supabase.from('exercises').select('*').in('id', exerciseIds)
      const { data: days } = await supabase.from('workout_days').select('*')

      const exerciseMap = new Map((exercises ?? []).map(e => [e.id, e]))
      const dayMap = new Map((days ?? []).map(d => [d.id, d]))

      const byDate = new Map<string, DaySummary>()
      for (const ci of checkins) {
        const ex = exerciseMap.get(ci.exercise_id)
        if (!ex) continue
        const day = dayMap.get(ex.workout_day_id)
        if (!byDate.has(ci.date)) {
          byDate.set(ci.date, { date: ci.date, dayName: day?.name ?? 'Workout', done: 0, total: 0, checkins: [] })
        }
        const summary = byDate.get(ci.date)!
        summary.total++
        if (ci.done) summary.done++
        summary.checkins.push({ ...ci, exercise: ex })
      }
      setSummaries([...byDate.values()])
      setLoading(false)
    }
    load()
  }, [playerId])

  if (loading) return <div className="text-center text-[#b0babd] py-12 px-4">Loading...</div>

  if (summaries.length === 0) {
    return (
      <div className="px-4 pt-4">
        <h2 className="text-white text-xl font-bold mb-4">My Progress</h2>
        <div className="text-center text-[#b0babd] py-12">
          <div className="text-4xl mb-3">📋</div>
          <p>No workouts logged yet.</p>
          <p className="text-sm mt-1">Check off exercises to track your progress.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <h2 className="text-white text-xl font-bold mb-4">My Progress</h2>
      <div className="flex flex-col gap-3">
        {summaries.map(s => {
          const pct = s.total > 0 ? Math.round((s.done / s.total) * 100) : 0
          const isExpanded = expandedDate === s.date

          return (
            <div key={s.date} className="bg-[#252d3d] rounded-2xl border border-[#2d3748] overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-4 py-3 active:bg-[#2d3748]"
                onClick={() => setExpandedDate(isExpanded ? null : s.date)}
              >
                <div className="text-left">
                  <div className="text-white font-medium text-sm">{s.date}</div>
                  <div className="text-[#b0babd] text-xs mt-0.5">{s.dayName}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className={`text-sm font-semibold ${pct === 100 ? 'text-[#307ebf]' : 'text-white'}`}>
                      {s.done}/{s.total}
                    </div>
                    <div className="text-[#b0babd] text-xs">{pct}%</div>
                  </div>
                  <span className="text-[#5a6578] text-sm">{isExpanded ? '▲' : '▼'}</span>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-[#2d3748] px-4 py-3 flex flex-col gap-2">
                  {s.checkins.map(ci => (
                    <div key={ci.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs ${ci.done ? 'bg-[#307ebf] text-white' : 'border border-[#3d4a5c]'}`}>
                          {ci.done ? '✓' : ''}
                        </span>
                        <span className="text-[#b0babd] text-sm">{ci.exercise.name}</span>
                      </div>
                      {ci.photo_url && (
                        <a href={ci.photo_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#307ebf]">📎</a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
