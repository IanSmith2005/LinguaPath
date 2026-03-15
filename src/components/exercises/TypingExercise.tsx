import { useState, useRef } from 'react'
import type { TypingExercise as TypingExerciseType } from '../../types/exercise'
import type { ExerciseResult } from '../../types/progress'
import { scoreTyping } from '../../services/exerciseService'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'

interface TypingExerciseProps {
  exercise: TypingExerciseType
  onComplete: (result: ExerciseResult) => void
}

export function TypingExercise({ exercise, onComplete }: TypingExerciseProps) {
  const [value, setValue] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [passed, setPassed] = useState<boolean | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  function handleSubmit() {
    if (!value.trim() || submitted) return
    const scored = scoreTyping(exercise, value)
    setPassed(scored.passed)
    setSubmitted(true)
    if (!scored.passed) setShakeKey(k => k + 1)
    onComplete(scored)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Type your answer
        </p>
        <p className="text-xl font-bold text-gray-900">{exercise.prompt}</p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          key={shakeKey}
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={submitted}
          placeholder="Type in Portuguese..."
          autoFocus
          className={cn(
            'w-full px-4 py-3 rounded-xl border-2 text-lg font-medium transition-colors',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2',
            submitted && passed === true
              ? 'border-green-400 bg-green-50 text-green-800 focus-visible:ring-green-300'
              : submitted && passed === false
              ? 'border-red-400 bg-red-50 text-red-800 focus-visible:ring-red-300 animate-shake'
              : 'border-gray-300 bg-white focus-visible:ring-blue-300'
          )}
          aria-label="Answer input"
        />

        {exercise.hint && (
          <button
            onClick={() => setShowHint(true)}
            className="text-xs text-blue-500 hover:text-blue-700 text-left font-medium"
            disabled={showHint || submitted}
          >
            {showHint ? `Hint: ${exercise.hint}` : 'Show hint'}
          </button>
        )}

        {!submitted && (
          <Button
            onClick={handleSubmit}
            disabled={!value.trim()}
            fullWidth
          >
            Check
          </Button>
        )}
      </div>
    </div>
  )
}
