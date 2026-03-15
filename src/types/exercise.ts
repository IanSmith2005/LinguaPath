export type ExerciseType = 'flashcard' | 'multiple-choice' | 'typing' | 'listening' | 'gap-fill'

interface BaseExercise {
  id: string
  levelId: string
  type: ExerciseType
  order: number
  points: number
}

export interface FlashcardExercise extends BaseExercise {
  type: 'flashcard'
  front: string
  back: string
}

export interface MultipleChoiceExercise extends BaseExercise {
  type: 'multiple-choice'
  prompt: string
  options: string[]
  correctIndex: number
  explanation?: string
}

export interface TypingExercise extends BaseExercise {
  type: 'typing'
  prompt: string
  acceptedAnswers: string[]
  hint?: string
}

export interface ListeningExercise extends BaseExercise {
  type: 'listening'
  speechText: string
  speechLang: string
  prompt: string
  acceptedAnswers: string[]
}

export interface GapFillExercise extends BaseExercise {
  type: 'gap-fill'
  prompt: string
  segments: Array<{ text: string; isBlank: boolean }>
  acceptedBlanks: string[][]  // per blank: list of accepted normalized words
  sourceId: string            // original exercise id
}

export type Exercise =
  | FlashcardExercise
  | MultipleChoiceExercise
  | TypingExercise
  | ListeningExercise
  | GapFillExercise
