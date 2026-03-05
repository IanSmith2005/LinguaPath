import type { Exercise, FlashcardExercise, MultipleChoiceExercise, TypingExercise, ListeningExercise } from '../types/exercise'
import type { ExerciseResult } from '../types/progress'

function normalizeAnswer(answer: string): string {
  return answer
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics for lenient matching
    .replace(/[?.!,]/g, '') // strip punctuation
}

function makeResult(exerciseId: string, score: number): ExerciseResult {
  return {
    exerciseId,
    attemptedAt: new Date().toISOString(),
    score,
    passed: score >= 50,
  }
}

export function scoreFlashcard(
  exercise: FlashcardExercise,
  selfRatedPass: boolean
): ExerciseResult {
  return makeResult(exercise.id, selfRatedPass ? 100 : 0)
}

export function scoreMultipleChoice(
  exercise: MultipleChoiceExercise,
  selectedIndex: number
): ExerciseResult {
  const correct = selectedIndex === exercise.correctIndex
  return makeResult(exercise.id, correct ? 100 : 0)
}

export function scoreTyping(
  exercise: TypingExercise,
  typed: string
): ExerciseResult {
  const normalizedInput = normalizeAnswer(typed)
  const correct = exercise.acceptedAnswers.some(
    (a) => normalizeAnswer(a) === normalizedInput
  )
  return makeResult(exercise.id, correct ? 100 : 0)
}

export function scoreListening(
  exercise: ListeningExercise,
  typed: string
): ExerciseResult {
  const normalizedInput = normalizeAnswer(typed)
  const correct = exercise.acceptedAnswers.some(
    (a) => normalizeAnswer(a) === normalizedInput
  )
  return makeResult(exercise.id, correct ? 100 : 0)
}

export function scoreExercise(exercise: Exercise, answer: unknown): ExerciseResult {
  switch (exercise.type) {
    case 'flashcard':
      return scoreFlashcard(exercise, answer as boolean)
    case 'multiple-choice':
      return scoreMultipleChoice(exercise, answer as number)
    case 'typing':
      return scoreTyping(exercise, answer as string)
    case 'listening':
      return scoreListening(exercise, answer as string)
  }
}
