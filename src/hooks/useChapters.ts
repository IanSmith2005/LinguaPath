import { useMemo } from 'react'
import type { ChapterNode } from '../types/chapter'
import type { LanguageProgress } from '../types/progress'
import { computeChapterNodes } from '../services/chapterService'
import { ptChapters } from '../languages/pt/chapters'
import type { Level } from '../types/level'

// Add new language chapter sets here (one line per language)
const CHAPTER_MAP: Record<string, ReturnType<typeof ptChapters.map<never>>> = {
  pt: ptChapters as never,
}

interface UseChaptersResult {
  chapterNodes: ChapterNode[]
}

export function useChapters(
  langCode: string,
  levels: Level[],
  langProgress: LanguageProgress | null,
  unlockAll = false,
): UseChaptersResult {
  const chapters = (CHAPTER_MAP[langCode] ?? []) as typeof ptChapters

  const chapterNodes = useMemo<ChapterNode[]>(
    () => computeChapterNodes(chapters, levels, langProgress, unlockAll),
    [chapters, levels, langProgress, unlockAll],
  )

  return { chapterNodes }
}
