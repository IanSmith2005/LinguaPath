import type { ChapterNode } from '../types/chapter'
import type { Exercise } from '../types/exercise'

export type GlobeZoomLevel = 'world' | 'region' | 'country'

export interface GlobeViewProps {
  chapterNodes: ChapterNode[]
  activeChapterId: string | null
  onChapterSelect: (chapterId: string) => void
  onLessonClick?: (levelId: string) => void
  newlyUnlockedChapterId?: string | null
  onUnlockAnimationDone?: () => void
  zoomLevel?: GlobeZoomLevel
  onZoomChange?: (zoom: GlobeZoomLevel) => void
  devMode?: boolean
  onToggleDevMode?: () => void
  justCompletedLevelId?: string | null
  getExercisesForLevel?: (levelId: string) => Promise<Exercise[]>
  onXpEarned?: () => void
}

export type GlobeViewComponent = React.ComponentType<GlobeViewProps>
