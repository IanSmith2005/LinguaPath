import { useState } from 'react'
import type { FlashcardExercise as FlashcardExerciseType } from '../../types/exercise'
import type { ExerciseResult } from '../../types/progress'
import { scoreFlashcard } from '../../services/exerciseService'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'

interface FlashcardExerciseProps {
  exercise: FlashcardExerciseType
  onComplete: (result: ExerciseResult) => void
}

export function FlashcardExercise({ exercise, onComplete }: FlashcardExerciseProps) {
  const [flipped, setFlipped] = useState(false)
  const [answered, setAnswered] = useState(false)

  function handleRate(pass: boolean) {
    setAnswered(true)
    onComplete(scoreFlashcard(exercise, pass))
  }

  return (
    <div className="flex flex-col items-center gap-8">
      <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
        Flashcard — tap to reveal
      </p>

      {/* Card */}
      <button
        onClick={() => !answered && setFlipped(true)}
        className={cn(
          'w-full max-w-sm h-48 rounded-2xl border-2 flex items-center justify-center p-6',
          'text-2xl font-bold transition-all duration-300 cursor-pointer select-none',
          flipped
            ? 'bg-blue-50 border-blue-300 text-blue-800'
            : 'bg-white border-gray-200 text-gray-900 hover:border-gray-300 hover:shadow-md'
        )}
        aria-label={flipped ? `Translation: ${exercise.back}` : `Word: ${exercise.front}. Tap to reveal.`}
      >
        {flipped ? exercise.back : exercise.front}
      </button>

      {flipped && !answered && (
        <div className="flex flex-col items-center gap-3 w-full max-w-sm">
          <p className="text-sm text-gray-600 font-medium">Did you know this?</p>
          <div className="flex gap-3 w-full">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => handleRate(false)}
              className="border-2 border-red-200 hover:border-red-300 hover:bg-red-50"
            >
              👎 Not yet
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => handleRate(true)}
            >
              👍 Got it!
            </Button>
          </div>
        </div>
      )}

      {!flipped && (
        <p className="text-xs text-gray-400">Tap the card to see the answer</p>
      )}
    </div>
  )
}
