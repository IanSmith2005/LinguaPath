import { storageAdapter } from '../storage'
import type { UserProgress, LanguageProgress, LevelProgress, ExerciseResult, StreakRecord } from '../types/progress'
import type { Level } from '../types/level'
import { checkLevelCompletion, calculateLevelScore } from './levelService'
import { recordLevelCompletion } from './streakService'

const DEFAULT_USER_ID = 'default'
const REVIEW_QUEUE_CAP = 30

const DEFAULT_STREAK: StreakRecord = {
  lastCompletedDate: null,
  currentStreak: 0,
  longestStreak: 0,
}

function defaultProgress(): UserProgress {
  return {
    userId: DEFAULT_USER_ID,
    activeLanguage: 'pt',
    languages: {},
    streak: { ...DEFAULT_STREAK },
    xp: 0,
  }
}

function defaultLanguageProgress(languageCode: string): LanguageProgress {
  return { languageCode, levels: {}, reviewQueue: [] }
}

export async function loadUserProgress(): Promise<UserProgress> {
  const stored = await storageAdapter.loadProgress(DEFAULT_USER_ID)
  return stored ?? defaultProgress()
}

export async function saveUserProgress(progress: UserProgress): Promise<void> {
  await storageAdapter.saveProgress(progress)
}

export async function setActiveLanguage(languageCode: string): Promise<UserProgress> {
  const progress = await loadUserProgress()
  progress.activeLanguage = languageCode
  await saveUserProgress(progress)
  return progress
}

export async function recordExerciseResult(
  languageCode: string,
  level: Level,
  result: ExerciseResult,
  chapterLevelIds?: string[]
): Promise<{ progress: UserProgress; levelJustCompleted: boolean }> {
  const progress = await loadUserProgress()

  if (!progress.languages[languageCode]) {
    progress.languages[languageCode] = defaultLanguageProgress(languageCode)
  }

  const langProgress = progress.languages[languageCode]
  // Migrate stored data that predates reviewQueue
  if (!langProgress.reviewQueue) langProgress.reviewQueue = []

  const existing: LevelProgress = langProgress.levels[level.id] ?? {
    levelId: level.id,
    startedAt: new Date().toISOString(),
    completedAt: null,
    isComplete: false,
    score: 0,
    exerciseResults: [],
  }

  // Replace or add this exercise result
  const resultIndex = existing.exerciseResults.findIndex(
    (r) => r.exerciseId === result.exerciseId
  )
  if (resultIndex >= 0) {
    existing.exerciseResults[resultIndex] = result
  } else {
    existing.exerciseResults.push(result)
  }

  // Recalculate score and completion
  const wasComplete = existing.isComplete
  existing.score = calculateLevelScore(level, existing.exerciseResults)
  existing.isComplete = checkLevelCompletion(level, existing.exerciseResults)

  const levelJustCompleted = !wasComplete && existing.isComplete
  if (levelJustCompleted) {
    existing.completedAt = new Date().toISOString()
    progress.streak = recordLevelCompletion(progress.streak, existing.completedAt)
    // XP: +50 for level, +200 bonus if entire island is now complete
    if (!('xp' in progress)) (progress as UserProgress).xp = 0
    progress.xp = (progress.xp ?? 0) + 50
    if (chapterLevelIds && chapterLevelIds.length > 0) {
      const allDone = chapterLevelIds.every(
        id => id === level.id || langProgress.levels[id]?.isComplete === true
      )
      if (allDone) progress.xp += 200
    }
  }

  // Maintain review queue: add on failure, remove on success
  if (!result.passed) {
    const alreadyQueued = langProgress.reviewQueue.some(
      (item) => item.exerciseId === result.exerciseId
    )
    if (!alreadyQueued) {
      langProgress.reviewQueue.push({ exerciseId: result.exerciseId, levelId: level.id })
      if (langProgress.reviewQueue.length > REVIEW_QUEUE_CAP) {
        langProgress.reviewQueue.shift()
      }
    }
  } else {
    langProgress.reviewQueue = langProgress.reviewQueue.filter(
      (item) => item.exerciseId !== result.exerciseId
    )
  }

  langProgress.levels[level.id] = existing
  await saveUserProgress(progress)

  return { progress, levelJustCompleted }
}

export async function recordFlashcardReview(cardCount: number): Promise<UserProgress> {
  const progress = await loadUserProgress()
  if (!('xp' in progress)) (progress as UserProgress).xp = 0
  progress.xp = (progress.xp ?? 0) + cardCount * 2
  await saveUserProgress(progress)
  return progress
}

export async function removeFromReviewQueue(
  languageCode: string,
  exerciseId: string
): Promise<void> {
  const progress = await loadUserProgress()
  const lang = progress.languages[languageCode]
  if (lang) {
    lang.reviewQueue = (lang.reviewQueue ?? []).filter(
      (item) => item.exerciseId !== exerciseId
    )
    await saveUserProgress(progress)
  }
}

export async function forceCompleteLevel(
  languageCode: string,
  level: Level,
  allExerciseIds: string[]
): Promise<void> {
  const progress = await loadUserProgress()
  if (!progress.languages[languageCode]) {
    progress.languages[languageCode] = defaultLanguageProgress(languageCode)
  }
  const now = new Date().toISOString()
  const fakeResults: ExerciseResult[] = allExerciseIds.map((id) => ({
    exerciseId: id,
    passed: true,
    score: 100,
    attemptedAt: now,
  }))
  const levelProgress: LevelProgress = {
    levelId: level.id,
    startedAt: now,
    completedAt: now,
    isComplete: true,
    score: 100,
    exerciseResults: fakeResults,
  }
  progress.languages[languageCode].levels[level.id] = levelProgress
  progress.streak = recordLevelCompletion(progress.streak, now)
  if (!('xp' in progress)) (progress as UserProgress).xp = 0
  progress.xp = (progress.xp ?? 0) + 50
  await saveUserProgress(progress)
}

export async function resetProgress(): Promise<void> {
  await storageAdapter.clearAll()
}
