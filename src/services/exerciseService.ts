import type { Exercise, FlashcardExercise, MultipleChoiceExercise, TypingExercise, ListeningExercise, GapFillExercise } from '../types/exercise'
import type { ExerciseResult, WordDiff } from '../types/progress'

export function normalizeAnswer(answer: string): string {
  return answer
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[?.!,]/g, '')          // strip punctuation
}

function makeResult(exerciseId: string, score: number): ExerciseResult {
  return {
    exerciseId,
    attemptedAt: new Date().toISOString(),
    score,
    passed: score >= 50,
  }
}

function diffWords(typed: string, acceptedAnswers: string[]): WordDiff[] {
  const typedNorm = typed.trim().split(/\s+/).map(normalizeAnswer)

  // Pick the accepted answer with the most positional word matches
  let bestAnswer = acceptedAnswers[0]
  let bestScore = -1
  for (const ans of acceptedAnswers) {
    const ansNorm = ans.trim().split(/\s+/).map(normalizeAnswer)
    let score = 0
    for (let i = 0; i < Math.min(typedNorm.length, ansNorm.length); i++) {
      if (typedNorm[i] === ansNorm[i]) score++
    }
    if (score > bestScore) { bestScore = score; bestAnswer = ans }
  }

  const bestWords = bestAnswer.trim().split(/\s+/)
  return bestWords.map((word, i) => ({
    word,
    correct: i < typedNorm.length && normalizeAnswer(word) === typedNorm[i],
  }))
}

export function buildGapFill(
  exercise: TypingExercise | ListeningExercise,
  wordDiff: WordDiff[]
): GapFillExercise {
  const segments: GapFillExercise['segments'] = []
  const blankWordPositions: number[] = []
  let textBuf = ''

  for (let i = 0; i < wordDiff.length; i++) {
    const { word, correct } = wordDiff[i]
    if (correct) {
      textBuf += (textBuf ? ' ' : '') + word
    } else {
      if (textBuf) { segments.push({ text: textBuf, isBlank: false }); textBuf = '' }
      segments.push({ text: word, isBlank: true })
      blankWordPositions.push(i)
    }
  }
  if (textBuf) segments.push({ text: textBuf, isBlank: false })

  // For each blank position, collect valid words from all accepted answer variants
  const acceptedBlanks: string[][] = blankWordPositions.map((pos) => {
    const variants = new Set<string>()
    for (const ans of exercise.acceptedAnswers) {
      const words = ans.trim().split(/\s+/)
      if (pos < words.length) variants.add(normalizeAnswer(words[pos]))
    }
    return [...variants]
  })

  return {
    id: `${exercise.id}--gap`,
    type: 'gap-fill',
    levelId: exercise.levelId,
    order: exercise.order,
    points: exercise.points,
    prompt: exercise.prompt,
    segments,
    acceptedBlanks,
    sourceId: exercise.id,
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
  return makeResult(exercise.id, selectedIndex === exercise.correctIndex ? 100 : 0)
}

export function scoreTyping(
  exercise: TypingExercise,
  typed: string
): ExerciseResult {
  const normalizedInput = normalizeAnswer(typed)
  const correct = exercise.acceptedAnswers.some((a) => normalizeAnswer(a) === normalizedInput)
  const result = makeResult(exercise.id, correct ? 100 : 0)
  if (!correct) result.wordDiff = diffWords(typed, exercise.acceptedAnswers)
  return result
}

export function scoreListening(
  exercise: ListeningExercise,
  typed: string
): ExerciseResult {
  const normalizedInput = normalizeAnswer(typed)
  const correct = exercise.acceptedAnswers.some((a) => normalizeAnswer(a) === normalizedInput)
  const result = makeResult(exercise.id, correct ? 100 : 0)
  if (!correct) result.wordDiff = diffWords(typed, exercise.acceptedAnswers)
  return result
}

export function scoreGapFill(
  exercise: GapFillExercise,
  inputs: string[]
): ExerciseResult {
  const total = exercise.acceptedBlanks.length
  if (total === 0) return makeResult(exercise.id, 100)
  const correct = exercise.acceptedBlanks.filter((accepted, i) =>
    accepted.includes(normalizeAnswer(inputs[i] ?? ''))
  ).length
  return makeResult(exercise.id, Math.round((correct / total) * 100))
}

export function scoreExercise(exercise: Exercise, answer: unknown): ExerciseResult {
  switch (exercise.type) {
    case 'flashcard':       return scoreFlashcard(exercise, answer as boolean)
    case 'multiple-choice': return scoreMultipleChoice(exercise, answer as number)
    case 'typing':          return scoreTyping(exercise, answer as string)
    case 'listening':       return scoreListening(exercise, answer as string)
    case 'gap-fill':        return scoreGapFill(exercise, answer as string[])
  }
}
