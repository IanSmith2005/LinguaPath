import type { ChapterNode } from '../types/chapter'

export interface GlobeViewProps {
  chapterNodes: ChapterNode[]
  activeChapterId: string | null
  onChapterSelect: (chapterId: string) => void
}

export type GlobeViewComponent = React.ComponentType<GlobeViewProps>
