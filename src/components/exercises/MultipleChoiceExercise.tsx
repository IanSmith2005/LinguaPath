import { useState } from 'react'
import type { MultipleChoiceExercise as MultipleChoiceExerciseType } from '../../types/exercise'
import type { ExerciseResult } from '../../types/progress'
import { scoreMultipleChoice } from '../../services/exerciseService'
import { cn } from '../../utils/cn'

interface MultipleChoiceExerciseProps {
  exercise: MultipleChoiceExerciseType
  onComplete: (result: ExerciseResult) => void
}

type AnswerState = 'idle' | 'correct' | 'incorrect'

export function MultipleChoiceExercise({ exercise, onComplete }: MultipleChoiceExerciseProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [state, setState] = useState<AnswerState>('idle')

  function handleSelect(index: number) {
    if (state !== 'idle') return
    setSelected(index)
    const isCorrect = index === exercise.correctIndex
    setState(isCorrect ? 'correct' : 'incorrect')
    onComplete(scoreMultipleChoice(exercise, index))
  }

  function getOptionStyle(index: number) {
    if (state === 'idle') {
      return 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 cursor-pointer'
    }
    if (index === exercise.correctIndex) {
      return 'border-green-400 bg-green-50 text-green-800'
    }
    if (index === selected && index !== exercise.correctIndex) {
      return 'border-red-400 bg-red-50 text-red-800'
    }
    return 'border-gray-200 bg-white text-gray-400'
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Choose the correct answer
        </p>
        <p className="text-xl font-bold text-gray-900">{exercise.prompt}</p>
      </div>

      <div className="flex flex-col gap-3">
        {exercise.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleSelect(index)}
            disabled={state !== 'idle'}
            className={cn(
              'w-full px-5 py-3.5 rounded-xl border-2 text-left font-medium transition-all duration-200',
              'focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300',
              state !== 'idle' && index === selected && index !== exercise.correctIndex && 'animate-shake',
              getOptionStyle(index)
            )}
          >
            <span className="text-gray-400 font-bold mr-3">
              {String.fromCharCode(65 + index)}.
            </span>
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}
