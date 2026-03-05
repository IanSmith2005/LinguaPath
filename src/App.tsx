import { Routes, Route, Navigate } from 'react-router-dom'
import { RoadmapPage } from './pages/RoadmapPage'
import { LevelDetailPage } from './pages/LevelDetailPage'
import { ExercisePage } from './pages/ExercisePage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/learn/pt" replace />} />
      <Route path="/learn/:lang" element={<RoadmapPage />} />
      <Route path="/learn/:lang/level/:levelId" element={<LevelDetailPage />} />
      <Route
        path="/learn/:lang/level/:levelId/exercise/:exerciseId"
        element={<ExercisePage />}
      />
    </Routes>
  )
}
