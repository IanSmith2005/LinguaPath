import type { Level, LevelNode } from '../types/level'
import type { ExerciseResult, LanguageProgress, LevelProgress } from '../types/progress'

export function computeLevelNodes(
  levels: Level[],
  progress: LanguageProgress | null,
  unlockAll = false
): LevelNode[] {
  const sorted = [...levels].sort((a, b) => a.order - b.order)

  return sorted.map((level, index) => {
    const levelProgress = progress?.levels[level.id] ?? null

    if (levelProgress?.isComplete) {
      return { level, state: 'completed', progress: levelProgress }
    }

    if (unlockAll || index === 0) {
      return { level, state: 'available', progress: levelProgress }
    }

    const priorLevel = sorted[index - 1]
    const priorComplete = progress?.levels[priorLevel.id]?.isComplete ?? false

    return {
      level,
      state: priorComplete ? 'available' : 'locked',
      progress: levelProgress,
    }
  })
}

export function checkLevelCompletion(
  level: Level,
  exerciseResults: ExerciseResult[]
): boolean {
  const { minimumScore, requireAllExercises } = level.completion

  if (requireAllExercises) {
    const attemptedIds = new Set(exerciseResults.map((r) => r.exerciseId))
    const allAttempted = level.exerciseIds.every((id) => attemptedIds.has(id))
    if (!allAttempted) return false
  }

  if (exerciseResults.length === 0) return false

  const totalPoints = level.exerciseIds.length * 100
  const earnedPoints = exerciseResults.reduce((sum, r) => sum + r.score, 0)
  const scorePercent = (earnedPoints / totalPoints) * 100

  return scorePercent >= minimumScore
}

export function calculateLevelScore(
  level: Level,
  exerciseResults: ExerciseResult[]
): number {
  if (level.exerciseIds.length === 0) return 0
  const totalPoints = level.exerciseIds.length * 100
  const earnedPoints = exerciseResults.reduce((sum, r) => sum + r.score, 0)
  return Math.round((earnedPoints / totalPoints) * 100)
}

export function getLevelProgress(
  levelProgress: LevelProgress | null
): number {
  if (!levelProgress) return 0
  if (levelProgress.isComplete) return 100
  return levelProgress.score
}
