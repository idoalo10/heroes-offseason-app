import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { getTodayDate } from '../lib/player'
import type { WorkoutDay, Exercise, Checkin } from '../lib/database.types'

interface Props {
  playerId: string | null
}

type Step = 'start' | 'type' | 'day' | 'workout'

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url)
    let videoId: string | null = null
    if (u.hostname.includes('youtube.com')) videoId = u.searchParams.get('v')
    else if (u.hostname === 'youtu.be') videoId = u.pathname.slice(1)
    if (!videoId) return null
    return `https://www.youtube.com/embed/${videoId}`
  } catch { return null }
}

function isInstagram(url: string) { return url.includes('instagram.com') }

// ─── Exercise Card ────────────────────────────────────────────────────────────

interface ExerciseCardProps {
  exercise: Exercise
  checkin: Checkin | undefined
  playerId: string
  date: string
  onCheckinChange: (exerciseId: string, done: boolean, photoUrl?: string) => void
}

function ExerciseCard({ exercise, checkin, playerId, date, onCheckinChange }: ExerciseCardProps) {
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [showVideo, setShowVideo] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const done = checkin?.done ?? false

  async function toggleDone() {
    setSaving(true)
    const newDone = !done
    if (checkin) {
      await supabase.from('checkins').update({ done: newDone }).eq('id', checkin.id)
    } else {
      await supabase.from('checkins').insert({ player_id: playerId, exercise_id: exercise.id, date, done: newDone })
    }
    onCheckinChange(exercise.id, newDone, checkin?.photo_url ?? undefined)
    setSaving(false)
  }

  async function handleMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const ext = file.name.split('.').pop()
    const path = `${playerId}/${date}/${exercise.id}.${ext}`
    const { data: uploadData } = await supabase.storage
      .from('checkin-photos')
      .upload(path, file, { upsert: true })
    if (uploadData) {
      const { data: urlData } = supabase.storage.from('checkin-photos').getPublicUrl(uploadData.path)
      const mediaUrl = urlData.publicUrl
      if (checkin) {
        await supabase.from('checkins').update({ photo_url: mediaUrl, done: true }).eq('id', checkin.id)
      } else {
        await supabase.from('checkins').insert({ player_id: playerId, exercise_id: exercise.id, date, done: true, photo_url: mediaUrl })
      }
      onCheckinChange(exercise.id, true, mediaUrl)
    }
    setUploading(false)
  }

  const embedUrl = exercise.video_url ? getYouTubeEmbedUrl(exercise.video_url) : null
  const instagramUrl = exercise.video_url && isInstagram(exercise.video_url) ? exercise.video_url : null
  const mediaUrl = checkin?.photo_url
  const isVideo = mediaUrl && (mediaUrl.includes('.mp4') || mediaUrl.includes('.mov') || mediaUrl.includes('.webm'))

  return (
    <div className={`bg-[#252d3d] rounded-2xl p-4 border transition-colors ${done ? 'border-[#307ebf]/50' : 'border-[#2d3748]'}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1">
          <div className="text-white font-semibold text-base">{exercise.name}</div>
          <div className="text-[#307ebf] text-sm font-medium mt-0.5">
            {exercise.sets} sets × {exercise.reps}
          </div>
        </div>
        <button
          onClick={toggleDone}
          disabled={saving}
          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border-2 transition-all ${
            done ? 'bg-[#307ebf] border-[#307ebf] text-white' : 'border-[#3d4a5c] text-transparent'
          }`}
        >
          ✓
        </button>
      </div>

      {exercise.tips && (
        <p className="text-[#b0babd] text-xs mb-3 leading-relaxed">{exercise.tips}</p>
      )}

      <div className="flex gap-2 flex-wrap">
        {embedUrl && (
          <button
            onClick={() => setShowVideo(v => !v)}
            className="text-xs text-[#b0babd] border border-[#2d3748] rounded-lg px-3 py-1.5 active:bg-[#2d3748]"
          >
            {showVideo ? 'Hide video' : '▶ Watch'}
          </button>
        )}
        {instagramUrl && (
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs text-[#b0babd] border border-[#2d3748] rounded-lg px-3 py-1.5">
            📱 Instagram
          </a>
        )}
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="text-xs text-[#b0babd] border border-[#2d3748] rounded-lg px-3 py-1.5 active:bg-[#2d3748]"
        >
          {uploading ? 'Uploading...' : mediaUrl ? '📎 Change' : '📎 Add photo/video'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          className="hidden"
          onChange={handleMedia}
        />
      </div>

      {mediaUrl && (
        <div className="mt-3 rounded-xl overflow-hidden">
          {isVideo ? (
            <video src={mediaUrl} controls className="w-full max-h-48 rounded-xl" />
          ) : (
            <img src={mediaUrl} alt="Proof" className="w-full object-cover max-h-48 rounded-xl" />
          )}
        </div>
      )}

      {showVideo && embedUrl && (
        <div className="mt-3 rounded-xl overflow-hidden aspect-video">
          <iframe
            src={embedUrl}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </div>
  )
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function WorkoutScreen({ playerId }: Props) {
  const [step, setStep] = useState<Step>('start')
  const [workoutDate] = useState(getTodayDate())
  const [workoutType, setWorkoutType] = useState<'gym' | 'home' | null>(null)
  const [days, setDays] = useState<WorkoutDay[]>([])
  const [selectedDay, setSelectedDay] = useState<WorkoutDay | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [checkins, setCheckins] = useState<Record<string, Checkin>>({})
  const [loading, setLoading] = useState(false)

  // Load days when type is selected
  useEffect(() => {
    if (!workoutType) return
    supabase
      .from('workout_days')
      .select('*')
      .eq('type', workoutType)
      .order('name')
      .then(({ data }) => setDays(data ?? []))
  }, [workoutType])

  // Load exercises + checkins when day is selected
  useEffect(() => {
    if (!selectedDay || !playerId) return
    setLoading(true)
    Promise.all([
      supabase.from('exercises').select('*').eq('workout_day_id', selectedDay.id).order('name'),
      supabase.from('checkins').select('*').eq('player_id', playerId).eq('date', workoutDate),
    ]).then(([exRes, ciRes]) => {
      setExercises(exRes.data ?? [])
      const ciMap: Record<string, Checkin> = {}
      for (const ci of (ciRes.data ?? [])) ciMap[ci.exercise_id] = ci
      setCheckins(ciMap)
      setLoading(false)
    })
  }, [selectedDay, playerId, workoutDate])

  function handleCheckinChange(exerciseId: string, done: boolean, photoUrl?: string) {
    setCheckins(prev => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] ?? { id: '', player_id: playerId!, exercise_id: exerciseId, date: workoutDate, photo_url: null }),
        done,
        photo_url: photoUrl ?? prev[exerciseId]?.photo_url ?? null,
      },
    }))
  }

  function reset() {
    setStep('start')
    setWorkoutType(null)
    setSelectedDay(null)
    setExercises([])
    setCheckins({})
  }

  const doneCount = exercises.filter(e => checkins[e.id]?.done).length

  // ── Step: Start ──────────────────────────────────────────────────────────
  if (step === 'start') {
    return (
      <div className="px-4 pt-8 flex flex-col items-center">
        <img src="/logo.svg" alt="Heroes" className="w-20 mb-6 opacity-90" />
        <h2 className="text-white text-2xl font-bold mb-1">Ready to train?</h2>
        <p className="text-[#b0babd] text-sm mb-8">Log today's workout</p>

        <div className="w-full max-w-xs flex flex-col gap-4">
          <p className="text-center text-[#b0babd] text-sm">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>

          <button
            onClick={() => setStep('type')}
            className="w-full bg-[#307ebf] text-white font-bold rounded-2xl py-4 text-lg active:opacity-90 transition-opacity"
          >
            Start Workout →
          </button>
        </div>
      </div>
    )
  }

  // ── Step: Type (gym / home) ───────────────────────────────────────────────
  if (step === 'type') {
    return (
      <div className="px-4 pt-6">
        <button onClick={() => setStep('start')} className="text-[#b0babd] text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>
        <h2 className="text-white text-xl font-bold mb-2">Where are you training?</h2>
        <p className="text-[#b0babd] text-sm mb-6">{workoutDate}</p>

        <div className="flex flex-col gap-3">
          {([
            { type: 'gym', emoji: '🏋️', label: 'Gym', desc: 'Full equipment workout' },
            { type: 'home', emoji: '🏠', label: 'Home / Outside', desc: 'Bodyweight & minimal equipment' },
          ] as const).map(opt => (
            <button
              key={opt.type}
              onClick={() => { setWorkoutType(opt.type); setStep('day') }}
              className="w-full bg-[#252d3d] border border-[#2d3748] rounded-2xl p-5 text-left flex items-center gap-4 active:bg-[#2d3748] transition-colors"
            >
              <span className="text-4xl">{opt.emoji}</span>
              <div>
                <div className="text-white font-bold text-lg">{opt.label}</div>
                <div className="text-[#b0babd] text-sm">{opt.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ── Step: Day ─────────────────────────────────────────────────────────────
  if (step === 'day') {
    return (
      <div className="px-4 pt-6">
        <button onClick={() => setStep('type')} className="text-[#b0babd] text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>
        <h2 className="text-white text-xl font-bold mb-1">Pick today's day</h2>
        <p className="text-[#b0babd] text-sm mb-6">{workoutDate} · {workoutType === 'gym' ? '🏋️ Gym' : '🏠 Home'}</p>

        {days.length === 0 ? (
          <div className="text-center text-[#b0babd] py-12">No days set up yet. Ask your coach to add them.</div>
        ) : (
          <div className="flex flex-col gap-3">
            {days.map(d => (
              <button
                key={d.id}
                onClick={() => { setSelectedDay(d); setStep('workout') }}
                className="w-full bg-[#252d3d] border border-[#2d3748] rounded-2xl px-5 py-4 text-left flex items-center justify-between active:bg-[#2d3748] transition-colors"
              >
                <div className="text-white font-semibold">{d.name}</div>
                <span className="text-[#307ebf]">›</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Step: Workout ─────────────────────────────────────────────────────────
  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => setStep('day')} className="text-[#b0babd] text-sm flex items-center gap-1">
          ← Back
        </button>
        <button onClick={reset} className="text-xs text-[#5a6578] border border-[#2d3748] px-3 py-1.5 rounded-lg">
          New workout
        </button>
      </div>

      <div className="mb-4">
        <h2 className="text-white text-xl font-bold">{selectedDay?.name}</h2>
        <p className="text-[#b0babd] text-sm">{workoutDate} · {workoutType === 'gym' ? '🏋️ Gym' : '🏠 Home'}</p>
      </div>

      {/* Instructions note */}
      {selectedDay?.instructions && (
        <div className="bg-[#1e3a5f]/40 border border-[#307ebf]/30 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[#307ebf] text-sm font-semibold">📋 Coach Notes</span>
          </div>
          <p className="text-[#b0babd] text-sm leading-relaxed whitespace-pre-wrap">
            {(selectedDay as WorkoutDay & { instructions?: string }).instructions}
          </p>
        </div>
      )}

      {/* Progress bar */}
      {exercises.length > 0 && (
        <div className="mb-4">
          <div className="flex justify-between text-xs text-[#b0babd] mb-1">
            <span>{doneCount} / {exercises.length} done</span>
            {doneCount === exercises.length && <span className="text-[#307ebf]">🔥 Complete!</span>}
          </div>
          <div className="h-1.5 bg-[#2d3748] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#307ebf] rounded-full transition-all"
              style={{ width: `${exercises.length ? (doneCount / exercises.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center text-[#b0babd] py-12">Loading...</div>
      ) : exercises.length === 0 ? (
        <div className="text-center text-[#b0babd] py-12">No exercises for this day yet.</div>
      ) : (
        <div className="flex flex-col gap-3 pb-4">
          {exercises.map(ex => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              checkin={checkins[ex.id]}
              playerId={playerId!}
              date={workoutDate}
              onCheckinChange={handleCheckinChange}
            />
          ))}
        </div>
      )}
    </div>
  )
}
