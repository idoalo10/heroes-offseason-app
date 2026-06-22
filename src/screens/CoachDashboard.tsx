import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Player, WorkoutDay, Exercise, PositionVideo, Checkin } from '../lib/database.types'

type Tab = 'overview' | 'workouts' | 'videos'

const ALL_POSITIONS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K/P', 'all']

const inputCls = 'bg-[#1f2533] border border-[#2d3748] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#307ebf] w-full'
const btnPrimary = 'bg-[#307ebf] text-white rounded-lg py-2 text-sm font-medium px-4'
const btnSecondary = 'border border-[#2d3748] text-[#b0babd] rounded-lg py-2 text-sm px-4'
const card = 'bg-[#252d3d] rounded-2xl p-4 border border-[#2d3748]'

export default function CoachDashboard() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('overview')

  useEffect(() => {
    if (!sessionStorage.getItem('coach_authed')) navigate('/coach', { replace: true })
  }, [navigate])

  function handleLogout() {
    sessionStorage.removeItem('coach_authed')
    navigate('/coach', { replace: true })
  }

  return (
    <div className="min-h-svh bg-[#1f2533] text-white max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="Heroes" className="w-8 h-8 object-contain" />
          <h1 className="text-lg font-bold">Coach Dashboard</h1>
        </div>
        <button onClick={handleLogout} className="text-sm text-[#b0babd] border border-[#2d3748] px-3 py-1.5 rounded-lg">
          Logout
        </button>
      </div>

      <div className="flex bg-[#252d3d] rounded-xl p-1 mb-6 gap-1">
        {(['overview', 'workouts', 'videos'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-[#307ebf] text-white' : 'text-[#b0babd]'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'workouts' && <WorkoutsTab />}
      {tab === 'videos' && <VideosTab />}
    </div>
  )
}

// ─── Multi-select position picker ────────────────────────────────────────────

function PositionMultiSelect({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false)

  function toggle(pos: string) {
    if (pos === 'all') { onChange(['all']); setOpen(false); return }
    const next = value.filter(v => v !== 'all')
    if (next.includes(pos)) onChange(next.filter(p => p !== pos))
    else onChange([...next, pos])
  }

  const label = value.length === 0 ? 'Select positions'
    : value.includes('all') ? 'All positions'
    : value.join(', ')

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className={`${inputCls} text-left flex items-center justify-between`}>
        <span className={value.length === 0 ? 'text-[#5a6578]' : 'text-white'}>{label}</span>
        <span className="text-[#5a6578] ml-2">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="absolute z-10 mt-1 w-full bg-[#252d3d] border border-[#2d3748] rounded-xl shadow-xl overflow-hidden">
          {ALL_POSITIONS.map(pos => (
            <button key={pos} type="button" onClick={() => toggle(pos)}
              className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between ${value.includes(pos) ? 'text-[#307ebf]' : 'text-[#b0babd]'} hover:bg-[#2d3748]`}>
              {pos}
              {value.includes(pos) && <span>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Overview Tab ────────────────────────────────────────────────────────────

function OverviewTab() {
  const [players, setPlayers] = useState<Player[]>([])
  const [checkins, setCheckins] = useState<Checkin[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)
  const [detail, setDetail] = useState<{ player: Player; date: string } | null>(null)

  function load() {
    return Promise.all([
      supabase.from('players').select('*').order('name'),
      supabase.from('checkins').select('*').order('date', { ascending: false }),
      supabase.from('exercises').select('*'),
    ]).then(([p, c, e]) => {
      setPlayers(p.data ?? [])
      setCheckins(c.data ?? [])
      setExercises(e.data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  async function resetAllCheckins() {
    if (!confirm('Delete ALL check-ins from all players? This cannot be undone.')) return
    const { error } = await supabase.from('checkins').delete().gte('date', '2000-01-01')
    if (error) { alert('Error: ' + error.message); return }
    setCheckins([])
  }

  if (loading) return <div className="text-center text-[#b0babd] py-12">Loading...</div>

  const dates = [...new Set(checkins.map(c => c.date))].slice(0, 14)
  const activePlayerIds = new Set(checkins.map(c => c.player_id))
  const activePlayers = players.filter(p => activePlayerIds.has(p.id))

  function getCompletion(playerId: string, date: string) {
    const day = checkins.filter(c => c.player_id === playerId && c.date === date)
    return { done: day.filter(c => c.done).length, total: day.length }
  }

  const photos = checkins.filter(c => c.photo_url)

  // Detail modal data
  const detailCheckins = detail
    ? checkins.filter(c => c.player_id === detail.player.id && c.date === detail.date)
    : []
  const exerciseMap = new Map(exercises.map(e => [e.id, e]))

  return (
    <div className="flex flex-col gap-6">
      {/* Reset button */}
      <div className="flex justify-end">
        <button onClick={resetAllCheckins}
          className="text-xs text-red-400 border border-red-900/30 px-3 py-1.5 rounded-lg">
          🗑 Reset all check-ins
        </button>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-[#b0babd] mb-3">Player Activity</h2>
        {dates.length === 0 ? (
          <p className="text-[#5a6578] text-sm">No workouts logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="text-xs w-full">
              <thead>
                <tr>
                  <th className="text-left text-[#5a6578] pb-2 pr-3 whitespace-nowrap">Player</th>
                  {dates.map(d => (
                    <th key={d} className="text-[#5a6578] pb-2 px-1 whitespace-nowrap font-normal">{d.slice(5)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activePlayers.map(player => (
                  <tr key={player.id}>
                    <td className="pr-3 py-1.5 text-white whitespace-nowrap">{player.name}</td>
                    {dates.map(date => {
                      const { done, total } = getCompletion(player.id, date)
                      return (
                        <td key={date} className="px-1 py-1.5 text-center">
                          {total === 0
                            ? <span className="text-[#2d3748]">–</span>
                            : <button onClick={() => setDetail({ player, date })}
                                className={`font-semibold underline decoration-dotted ${done === total ? 'text-[#307ebf]' : 'text-yellow-500'}`}>
                                {done === total ? '✓' : `${done}/${total}`}
                              </button>}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {photos.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-[#b0babd] mb-3">Proof Media</h2>
          <div className="grid grid-cols-3 gap-2">
            {photos.map(c => {
              const isVid = c.photo_url && (c.photo_url.includes('.mp4') || c.photo_url.includes('.mov') || c.photo_url.includes('.webm'))
              return (
                <button key={c.id} onClick={() => setSelectedPhoto(c.photo_url!)}
                  className="aspect-square rounded-xl overflow-hidden bg-[#252d3d]">
                  {isVid
                    ? <div className="w-full h-full flex items-center justify-center text-2xl">🎥</div>
                    : <img src={c.photo_url!} alt="Proof" className="w-full h-full object-cover" />}
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* Workout detail modal */}
      {detail && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50 p-4" onClick={() => setDetail(null)}>
          <div className="bg-[#252d3d] rounded-2xl w-full max-w-lg p-5 mb-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-white font-bold">{detail.player.name}</div>
                <div className="text-[#b0babd] text-xs">{detail.date}</div>
              </div>
              <button onClick={() => setDetail(null)} className="text-[#5a6578] text-lg">✕</button>
            </div>
            <div className="flex flex-col gap-2">
              {detailCheckins.map(ci => {
                const ex = exerciseMap.get(ci.exercise_id)
                const isVid = ci.photo_url && (ci.photo_url.includes('.mp4') || ci.photo_url.includes('.mov') || ci.photo_url.includes('.webm'))
                return (
                  <div key={ci.id} className="flex items-center justify-between bg-[#1f2533] rounded-xl px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${ci.done ? 'bg-[#307ebf] text-white' : 'border border-[#3d4a5c] text-transparent'}`}>✓</span>
                      <div>
                        <div className="text-white text-sm">{ex?.name ?? 'Unknown'}</div>
                        {ex && <div className="text-[#5a6578] text-xs">{ex.sets} × {ex.reps}</div>}
                      </div>
                    </div>
                    {ci.photo_url && (
                      <button onClick={() => setSelectedPhoto(ci.photo_url!)}>
                        {isVid
                          ? <span className="text-lg">🎥</span>
                          : <img src={ci.photo_url} alt="proof" className="w-10 h-10 rounded-lg object-cover" />}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4" onClick={() => setSelectedPhoto(null)}>
          {(selectedPhoto.includes('.mp4') || selectedPhoto.includes('.mov') || selectedPhoto.includes('.webm'))
            ? <video src={selectedPhoto} controls className="max-w-full max-h-full rounded-xl" />
            : <img src={selectedPhoto} alt="Proof" className="max-w-full max-h-full rounded-xl" />}
        </div>
      )}
    </div>
  )
}

// ─── Workouts Tab ────────────────────────────────────────────────────────────

function WorkoutsTab() {
  const [activeType, setActiveType] = useState<'gym' | 'home'>('gym')
  const [days, setDays] = useState<WorkoutDay[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const emptyDay = { name: '', type: activeType, order: 0, instructions: '' }
  const emptyEx = { name: '', sets: 3, reps: '', video_url: '', tips: '', order: 0 }

  const [dayForm, setDayForm] = useState(emptyDay)
  const [exForm, setExForm] = useState(emptyEx)
  const [editingDay, setEditingDay] = useState<WorkoutDay | null>(null)
  const [editingEx, setEditingEx] = useState<Exercise | null>(null)

  useEffect(() => {
    Promise.all([
      supabase.from('workout_days').select('*').order('name'),
      supabase.from('exercises').select('*').order('name'),
    ]).then(([d, e]) => {
      setDays(d.data ?? [])
      setExercises(e.data ?? [])
      setLoading(false)
    })
  }, [])

  // When switching type tab, reset selected day
  useEffect(() => {
    const first = days.filter(d => d.type === activeType)[0]
    setSelectedDayId(first?.id ?? null)
    setDayForm(f => ({ ...f, type: activeType }))
    setEditingDay(null)
    setEditingEx(null)
  }, [activeType, days.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const typeDays = days.filter(d => d.type === activeType)
  const dayExercises = exercises.filter(e => e.workout_day_id === selectedDayId)
  const selectedDay = days.find(d => d.id === selectedDayId)

  async function saveDay(e: React.FormEvent) {
    e.preventDefault()
    const payload: Record<string, unknown> = {
      name: dayForm.name,
      type: activeType,
      order: dayForm.order,
    }
    if (dayForm.instructions) payload.instructions = dayForm.instructions

    if (editingDay) {
      const { data, error } = await supabase.from('workout_days').update(payload).eq('id', editingDay.id).select().single()
      if (error) { alert('Error saving day: ' + error.message); return }
      if (data) setDays(prev => prev.map(d => d.id === data.id ? data : d))
      setEditingDay(null)
    } else {
      const { data, error } = await supabase.from('workout_days').insert(payload).select().single()
      if (error) { alert('Error adding day: ' + error.message); return }
      if (data) { setDays(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name))); setSelectedDayId(data.id) }
    }
    setDayForm({ ...emptyDay, type: activeType })
  }

  async function deleteDay(id: string) {
    if (!confirm('Delete this day and all its exercises?')) return
    await supabase.from('exercises').delete().eq('workout_day_id', id)
    await supabase.from('workout_days').delete().eq('id', id)
    setDays(prev => prev.filter(d => d.id !== id))
    setExercises(prev => prev.filter(e => e.workout_day_id !== id))
    setSelectedDayId(typeDays.find(d => d.id !== id)?.id ?? null)
  }

  async function saveExercise(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedDayId) return
    if (editingEx) {
      const { data } = await supabase.from('exercises').update(exForm).eq('id', editingEx.id).select().single()
      if (data) setExercises(prev => prev.map(ex => ex.id === data.id ? data : ex))
      setEditingEx(null)
    } else {
      const { data } = await supabase.from('exercises').insert({ ...exForm, workout_day_id: selectedDayId }).select().single()
      if (data) setExercises(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    }
    setExForm(emptyEx)
  }

  async function deleteExercise(id: string) {
    await supabase.from('exercises').delete().eq('id', id)
    setExercises(prev => prev.filter(e => e.id !== id))
  }

  if (loading) return <div className="text-center text-[#b0babd] py-12">Loading...</div>

  return (
    <div className="flex flex-col gap-6">
      {/* Gym / Home toggle */}
      <div className="flex bg-[#252d3d] rounded-xl p-1 gap-1">
        {(['gym', 'home'] as const).map(t => (
          <button key={t} onClick={() => setActiveType(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${activeType === t ? 'bg-[#307ebf] text-white' : 'text-[#b0babd]'}`}>
            {t === 'gym' ? '🏋️ Gym' : '🏠 Home'}
          </button>
        ))}
      </div>

      {/* Day form */}
      <section className={card}>
        <h2 className="text-sm font-semibold text-[#b0babd] mb-3">
          {editingDay ? 'Edit Day' : `Add ${activeType === 'gym' ? 'Gym' : 'Home'} Day`}
        </h2>
        <form onSubmit={saveDay} className="flex flex-col gap-2">
          <input placeholder="Day name (e.g. Day A – Push)" value={dayForm.name}
            onChange={e => setDayForm(f => ({ ...f, name: e.target.value }))} required className={inputCls} />
          <textarea
            placeholder="Coach instructions / notes for players (optional)"
            value={dayForm.instructions}
            onChange={e => setDayForm(f => ({ ...f, instructions: e.target.value }))}
            rows={3}
            className={`${inputCls} resize-none`}
          />
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary}>{editingDay ? 'Save' : 'Add Day'}</button>
            {editingDay && (
              <button type="button" onClick={() => { setEditingDay(null); setDayForm({ ...emptyDay, type: activeType }) }} className={btnSecondary}>Cancel</button>
            )}
          </div>
        </form>
      </section>

      {/* Day list */}
      <section>
        <h2 className="text-sm font-semibold text-[#b0babd] mb-3">
          {activeType === 'gym' ? '🏋️ Gym' : '🏠 Home'} Days ({typeDays.length})
        </h2>
        {typeDays.length === 0 ? (
          <p className="text-[#5a6578] text-sm">No {activeType} days yet. Add one above.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {typeDays.map(d => (
              <div key={d.id}
                className={`flex items-center justify-between bg-[#252d3d] rounded-xl px-3 py-2.5 border cursor-pointer ${selectedDayId === d.id ? 'border-[#307ebf]/50' : 'border-[#2d3748]'}`}
                onClick={() => setSelectedDayId(d.id)}>
                <div>
                  <span className="text-white text-sm">{d.name}</span>
                  {d.instructions && <span className="text-[#307ebf] text-xs ml-2">📋</span>}
                </div>
                <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                  <button onClick={() => { setEditingDay(d); setDayForm({ name: d.name, type: d.type, order: d.order, instructions: d.instructions ?? '' }) }}
                    className="text-xs text-[#b0babd] border border-[#2d3748] px-2 py-1 rounded-lg">Edit</button>
                  <button onClick={() => deleteDay(d.id)} className="text-xs text-red-400 border border-red-900/30 px-2 py-1 rounded-lg">Del</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Instructions preview */}
      {selectedDay?.instructions && (
        <div className="bg-[#1e3a5f]/30 border border-[#307ebf]/20 rounded-2xl p-4">
          <p className="text-[#307ebf] text-xs font-semibold mb-1">📋 Instructions for {selectedDay.name}</p>
          <p className="text-[#b0babd] text-xs whitespace-pre-wrap">{selectedDay.instructions}</p>
        </div>
      )}

      {/* Exercise form */}
      {selectedDayId && (
        <section className={card}>
          <h2 className="text-sm font-semibold text-[#b0babd] mb-3">
            {editingEx ? 'Edit Exercise' : 'Add Exercise'} — {selectedDay?.name}
          </h2>
          <form onSubmit={saveExercise} className="flex flex-col gap-2">
            <input placeholder="Exercise name" value={exForm.name}
              onChange={e => setExForm(f => ({ ...f, name: e.target.value }))} required className={inputCls} />
            <div className="flex gap-2">
              <input type="number" placeholder="Sets" value={exForm.sets}
                onChange={e => setExForm(f => ({ ...f, sets: +e.target.value }))} required className={inputCls} />
              <input placeholder="Reps (e.g. 8-10)" value={exForm.reps}
                onChange={e => setExForm(f => ({ ...f, reps: e.target.value }))} required className={inputCls} />
            </div>
            <input placeholder="YouTube URL (optional)" value={exForm.video_url}
              onChange={e => setExForm(f => ({ ...f, video_url: e.target.value }))} className={inputCls} />
            <textarea placeholder="Tips (optional)" value={exForm.tips}
              onChange={e => setExForm(f => ({ ...f, tips: e.target.value }))} rows={2}
              className={`${inputCls} resize-none`} />
            <div className="flex gap-2">
              <button type="submit" className={btnPrimary}>{editingEx ? 'Save' : 'Add Exercise'}</button>
              {editingEx && (
                <button type="button" onClick={() => { setEditingEx(null); setExForm(emptyEx) }} className={btnSecondary}>Cancel</button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Exercise list */}
      {dayExercises.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-[#b0babd] mb-3">Exercises — {selectedDay?.name}</h2>
          <div className="flex flex-col gap-2">
            {dayExercises.map(ex => (
              <div key={ex.id} className="bg-[#252d3d] rounded-xl px-3 py-2.5 border border-[#2d3748] flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="text-white text-sm font-medium">{ex.name}</div>
                  <div className="text-[#5a6578] text-xs">{ex.sets} × {ex.reps}</div>
                  {ex.tips && <div className="text-[#5a6578] text-xs mt-0.5">{ex.tips}</div>}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => { setEditingEx(ex); setExForm({ name: ex.name, sets: ex.sets, reps: ex.reps, video_url: ex.video_url ?? '', tips: ex.tips ?? '', order: ex.order }) }}
                    className="text-xs text-[#b0babd] border border-[#2d3748] px-2 py-1 rounded-lg">Edit</button>
                  <button onClick={() => deleteExercise(ex.id)} className="text-xs text-red-400 border border-red-900/30 px-2 py-1 rounded-lg">Del</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

// ─── Videos Tab ───────────────────────────────────────────────────────────────

function VideosTab() {
  const [videos, setVideos] = useState<PositionVideo[]>([])
  const [loading, setLoading] = useState(true)

  const emptyForm = { title: '', url: '', positions: [] as string[], equipment_tag: 'bodyweight', source: 'YouTube' as 'YouTube' | 'Instagram' }
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<PositionVideo | null>(null)

  useEffect(() => {
    supabase.from('position_videos').select('*').order('title')
      .then(({ data }) => { setVideos(data ?? []); setLoading(false) })
  }, [])

  async function saveVideo(e: React.FormEvent) {
    e.preventDefault()
    const payload = {
      title: form.title,
      url: form.url,
      position_tag: form.positions.join(',') || 'all',
      equipment_tag: form.equipment_tag,
      source: form.source,
    }
    if (editing) {
      const { data } = await supabase.from('position_videos').update(payload).eq('id', editing.id).select().single()
      if (data) setVideos(prev => prev.map(v => v.id === data.id ? data : v))
      setEditing(null)
    } else {
      const { data } = await supabase.from('position_videos').insert(payload).select().single()
      if (data) setVideos(prev => [...prev, data])
    }
    setForm(emptyForm)
  }

  async function deleteVideo(id: string) {
    await supabase.from('position_videos').delete().eq('id', id)
    setVideos(prev => prev.filter(v => v.id !== id))
  }

  if (loading) return <div className="text-center text-[#b0babd] py-12">Loading...</div>

  return (
    <div className="flex flex-col gap-6">
      <section className={card}>
        <h2 className="text-sm font-semibold text-[#b0babd] mb-3">{editing ? 'Edit Video' : 'Add Video'}</h2>
        <form onSubmit={saveVideo} className="flex flex-col gap-2">
          <input placeholder="Title" value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required className={inputCls} />
          <input placeholder="URL" value={form.url}
            onChange={e => setForm(f => ({ ...f, url: e.target.value }))} required className={inputCls} />

          <label className="text-xs text-[#5a6578]">Positions</label>
          <PositionMultiSelect
            value={form.positions}
            onChange={positions => setForm(f => ({ ...f, positions }))}
          />

          <select value={form.equipment_tag} onChange={e => setForm(f => ({ ...f, equipment_tag: e.target.value }))} className={inputCls}>
            <option value="bodyweight">bodyweight</option>
            <option value="bands">bands</option>
            <option value="dumbbells">dumbbells</option>
            <option value="full gym">full gym</option>
            <option value="agility ladder">agility ladder</option>
            <option value="cones">cones</option>
            <option value="kettlebell">kettlebell</option>
          </select>
          <select value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value as 'YouTube' | 'Instagram' }))} className={inputCls}>
            <option value="YouTube">YouTube</option>
            <option value="Instagram">Instagram</option>
          </select>

          <div className="flex gap-2">
            <button type="submit" className={btnPrimary}>{editing ? 'Save' : 'Add Video'}</button>
            {editing && (
              <button type="button" onClick={() => { setEditing(null); setForm(emptyForm) }} className={btnSecondary}>Cancel</button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-[#b0babd] mb-3">Videos ({videos.length})</h2>
        <div className="flex flex-col gap-2">
          {videos.map(v => {
            const tags = v.position_tag.split(',').map(t => t.trim())
            return (
              <div key={v.id} className="bg-[#252d3d] rounded-xl px-3 py-2.5 border border-[#2d3748] flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-medium truncate">{v.title}</div>
                  <div className="flex gap-1 flex-wrap mt-1">
                    {tags.map(t => <span key={t} className="text-xs bg-[#307ebf]/15 text-[#307ebf] px-1.5 py-0.5 rounded">{t}</span>)}
                    <span className="text-xs text-[#5a6578]">· {v.equipment_tag} · {v.source}</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => {
                    setEditing(v)
                    setForm({ title: v.title, url: v.url, positions: v.position_tag.split(',').map(t => t.trim()), equipment_tag: v.equipment_tag, source: v.source })
                  }} className="text-xs text-[#b0babd] border border-[#2d3748] px-2 py-1 rounded-lg">Edit</button>
                  <button onClick={() => deleteVideo(v.id)} className="text-xs text-red-400 border border-red-900/30 px-2 py-1 rounded-lg">Del</button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
