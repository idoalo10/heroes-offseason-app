import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { getStoredPlayerId } from './lib/player'
import NamePicker from './screens/NamePicker'
import PlayerLayout from './screens/PlayerLayout'
import WorkoutScreen from './screens/WorkoutScreen'
import VideosScreen from './screens/VideosScreen'
import ProgressScreen from './screens/ProgressScreen'
import CoachLogin from './screens/CoachLogin'
import CoachDashboard from './screens/CoachDashboard'

export default function App() {
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setPlayerId(getStoredPlayerId())
    setLoading(false)
  }, [])

  if (loading) return null

  return (
    <Routes>
      <Route
        path="/"
        element={
          playerId
            ? <Navigate to="/workout" replace />
            : <NamePicker onSelect={setPlayerId} />
        }
      />
      <Route element={<PlayerLayout playerId={playerId} setPlayerId={setPlayerId} />}>
        <Route path="/workout" element={<WorkoutScreen playerId={playerId} />} />
        <Route path="/videos" element={<VideosScreen />} />
        <Route path="/progress" element={<ProgressScreen playerId={playerId} />} />
      </Route>
      <Route path="/coach" element={<CoachLogin />} />
      <Route path="/coach/dashboard" element={<CoachDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
