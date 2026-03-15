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
        Tap to reveal
      </p>

      {/* 3D flip card */}
      <button
        onClick={() => !answered && setFlipped(true)}
        className="w-full max-w-sm h-48 select-none focus:outline-none"
        style={{ perspective: '900px' }}
        aria-label={flipped ? `Translation: ${exercise.back}` : `Word: ${exercise.front}. Tap to reveal.`}
      >
        <div
          className={cn('relative w-full h-full transition-transform duration-500')}
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 rounded-2xl border-2 border-gray-200 bg-white flex items-center justify-center p-6"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <span className="text-2xl font-bold text-gray-900">{exercise.front}</span>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 rounded-2xl border-2 border-blue-300 bg-blue-50 flex items-center justify-center p-6"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <span className="text-2xl font-bold text-blue-800">{exercise.back}</span>
          </div>
        </div>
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
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 011.998 1.958l.164 3.042M16 13v-2.172a2 2 0 00-.586-1.414L12 6m4 7l3 3m0 0l-3 3m3-3H9" />
                </svg>
                Not yet
              </span>
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => handleRate(true)}
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017a2 2 0 01-1.998-1.958l-.164-3.042M8 11V8.828a2 2 0 01.586-1.414L12 4M8 11l-3-3m0 0l3-3M5 8h11" />
                </svg>
                Got it
              </span>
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
