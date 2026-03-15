export type LanguageCode = string

export interface LanguageMeta {
  code: LanguageCode
  name: string
  nativeName: string
  flagEmoji: string
  speechLang: string
  totalLevels: number
}

export interface LanguageConfig {
  meta: LanguageMeta
  loadLevels: () => Promise<Level[]>
  getExercisesForLevel: (levelId: string) => Promise<Exercise[]>
}

// Forward references — imported at bottom to avoid circular issues at type-check time.
import type { Level } from './level'
import type { Exercise } from './exercise'
export type { Level, Exercise }
