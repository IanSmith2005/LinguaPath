import type { LevelProgress } from './progress'

export type LevelId = string

export interface CompletionCriteria {
  minimumScore: number
  requireAllExercises: boolean
}

export interface Level {
  id: LevelId
  languageCode: string
  order: number
  title: string
  description: string
  icon: string
  colorClass: string
  completion: CompletionCriteria
  exerciseIds: string[]
}

export type LevelState = 'locked' | 'available' | 'completed'

export interface LevelNode {
  level: Level
  state: LevelState
  progress: LevelProgress | null
}
