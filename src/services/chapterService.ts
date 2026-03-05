import type { Chapter, ChapterNode, ChapterState } from '../types/chapter'
import type { LevelNode } from '../types/level'
import type { LanguageProgress } from '../types/progress'
import { computeLevelNodes } from './levelService'

/**
 * Derive ChapterNode[] from chapters + level data + progress.
 * A chapter is:
 *   - 'completed' when all its levels are completed
 *   - 'available' when the previous chapter is completed (or it's chapter 1)
 *   - 'locked' otherwise
 * Chapters with no levelIds are treated as completed=false for unlock purposes.
 */
export function computeChapterNodes(
  chapters: Chapter[],
  allLevels: import('../types/level').Level[],
  langProgress: LanguageProgress | null,
  unlockAll = false,
): ChapterNode[] {
  const allLevelNodes = computeLevelNodes(allLevels, langProgress, unlockAll)
  const levelNodeMap = new Map(allLevelNodes.map((n) => [n.level.id, n]))

  const sorted = [...chapters].sort((a, b) => a.order - b.order)
  const nodes: ChapterNode[] = []

  for (let i = 0; i < sorted.length; i++) {
    const chapter = sorted[i]

    // Gather the ordered LevelNodes for this chapter
    const levels: LevelNode[] = chapter.levelIds
      .map((id) => levelNodeMap.get(id))
      .filter((n): n is LevelNode => n !== undefined)

    const totalLevels = levels.length
    const completedLevels = levels.filter((n) => n.state === 'completed').length

    let state: ChapterState
    // Chapters with no lessons are always locked (content not yet created)
    if (totalLevels === 0) {
      state = 'locked'
    } else if (unlockAll) {
      state = completedLevels === totalLevels ? 'completed' : 'available'
    } else if (i === 0) {
      state = completedLevels === totalLevels ? 'completed' : 'available'
    } else {
      const prevNode = nodes[i - 1]
      if (prevNode.state === 'locked' || prevNode.state !== 'completed') {
        state = 'locked'
      } else {
        state = completedLevels === totalLevels ? 'completed' : 'available'
      }
    }

    nodes.push({ chapter, state, completedLevels, totalLevels, levels })
  }

  return nodes
}
