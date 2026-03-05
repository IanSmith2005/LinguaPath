export interface ExerciseResult {
  exerciseId: string
  attemptedAt: string
  score: number
  passed: boolean
}

export interface LevelProgress {
  levelId: string
  startedAt: string
  completedAt: string | null
  isComplete: boolean
  score: number
  exerciseResults: ExerciseResult[]
}

export interface StreakRecord {
  lastCompletedDate: string | null
  currentStreak: number
  longestStreak: number
}

export interface ReviewItem {
  exerciseId: string
  levelId: string
}

export interface LanguageProgress {
  languageCode: string
  levels: Record<string, LevelProgress>
  reviewQueue: ReviewItem[]
}

export interface UserProgress {
  userId: string
  activeLanguage: string
  languages: Record<string, LanguageProgress>
  streak: StreakRecord
}
