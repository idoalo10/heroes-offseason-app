import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { PositionVideo } from '../lib/database.types'

const POSITIONS = ['all', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K/P']
const EQUIPMENT = ['all', 'bodyweight', 'bands', 'dumbbells', 'full gym', 'agility ladder', 'cones', 'kettlebell']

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

export default function VideosScreen() {
  const [videos, setVideos] = useState<PositionVideo[]>([])
  const [loading, setLoading] = useState(true)
  const [posFilter, setPosFilter] = useState('all')
  const [eqFilter, setEqFilter] = useState('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    supabase.from('position_videos').select('*').order('title')
      .then(({ data }) => { setVideos(data ?? []); setLoading(false) })
  }, [])

  const filtered = videos.filter(v => {
    const tags = v.position_tag.split(',').map(t => t.trim())
    const posMatch = posFilter === 'all' || tags.includes('all') || tags.includes(posFilter)
    const eqMatch = eqFilter === 'all' || v.equipment_tag === eqFilter
    return posMatch && eqMatch
  })

  const chip = (active: boolean, blue = false) =>
    `flex-shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
      active
        ? blue
          ? 'bg-[#307ebf]/15 border-[#307ebf]/50 text-[#307ebf]'
          : 'bg-[#307ebf]/15 border-[#307ebf]/50 text-[#307ebf]'
        : 'border-[#2d3748] text-[#b0babd]'
    }`

  return (
    <div className="px-4 pt-4">
      <h2 className="text-white text-xl font-bold mb-4">Video Library</h2>

      <div className="flex gap-2 overflow-x-auto pb-1 mb-3 scrollbar-none">
        {POSITIONS.map(p => (
          <button key={p} onClick={() => setPosFilter(p)} className={chip(posFilter === p)}>
            {p}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 mb-4 scrollbar-none">
        {EQUIPMENT.map(e => (
          <button key={e} onClick={() => setEqFilter(e)} className={`${chip(eqFilter === e)} capitalize`}>
            {e}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-[#b0babd] py-12">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-[#b0babd] py-12">No videos match these filters.</div>
      ) : (
        <div className="flex flex-col gap-3 pb-4">
          {filtered.map(video => {
            const embedUrl = getYouTubeEmbedUrl(video.url)
            const isIG = video.source === 'Instagram'
            const isExpanded = expandedId === video.id
            const tags = video.position_tag.split(',').map(t => t.trim())

            return (
              <div key={video.id} className="bg-[#252d3d] rounded-2xl p-4 border border-[#2d3748]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="text-white font-medium text-sm mb-2">{video.title}</div>
                    <div className="flex gap-1.5 flex-wrap">
                      {tags.map(t => (
                        <span key={t} className="text-xs bg-[#307ebf]/15 text-[#307ebf] px-2 py-0.5 rounded-md">{t}</span>
                      ))}
                      <span className="text-xs bg-[#2d3748] text-[#b0babd] px-2 py-0.5 rounded-md capitalize">
                        {video.equipment_tag}
                      </span>
                    </div>
                  </div>
                  {isIG ? (
                    <a href={video.url} target="_blank" rel="noopener noreferrer"
                      className="flex-shrink-0 text-xs text-[#b0babd] border border-[#2d3748] rounded-lg px-3 py-1.5">
                      📱 Open
                    </a>
                  ) : (
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : video.id)}
                      className="flex-shrink-0 text-xs text-[#b0babd] border border-[#2d3748] rounded-lg px-3 py-1.5 active:bg-[#2d3748]"
                    >
                      {isExpanded ? 'Hide' : '▶ Watch'}
                    </button>
                  )}
                </div>

                {isExpanded && embedUrl && (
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
          })}
        </div>
      )}
    </div>
  )
}
