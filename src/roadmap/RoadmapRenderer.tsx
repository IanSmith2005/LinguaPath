import { useMemo } from 'react'
import type { Level, LevelId } from '../types/level'
import type { LanguageProgress } from '../types/progress'
import type { RoadmapLayoutComponent } from './IRoadmapLayout'
import { ZigzagLayout } from './ZigzagLayout'
import { computeLevelNodes } from '../services/levelService'

// ── Layout swap point ──────────────────────────────────────────────────────
// Change this one constant to switch the visual layout.
// Options: ZigzagLayout, GridLayout
const ACTIVE_LAYOUT: RoadmapLayoutComponent = ZigzagLayout
// ──────────────────────────────────────────────────────────────────────────

interface RoadmapRendererProps {
  levels: Level[]
  progress: LanguageProgress | null
  onLevelSelect: (levelId: LevelId) => void
}

export function RoadmapRenderer({ levels, progress, onLevelSelect }: RoadmapRendererProps) {
  const nodes = useMemo(
    () => computeLevelNodes(levels, progress),
    [levels, progress]
  )

  const Layout = ACTIVE_LAYOUT

  return (
    <Layout
      nodes={nodes}
      onNodeClick={(node) => {
        if (node.state !== 'locked') {
          onLevelSelect(node.level.id)
        }
      }}
    />
  )
}
