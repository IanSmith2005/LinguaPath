import type { ChapterNode } from '../types/chapter'

export type GlobeZoomLevel = 'world' | 'region' | 'country'

export interface GlobeViewProps {
  chapterNodes: ChapterNode[]
  activeChapterId: string | null
  onChapterSelect: (chapterId: string) => void
  zoomLevel?: GlobeZoomLevel
  onZoomChange?: (zoom: GlobeZoomLevel) => void
}

export type GlobeViewComponent = React.ComponentType<GlobeViewProps>
