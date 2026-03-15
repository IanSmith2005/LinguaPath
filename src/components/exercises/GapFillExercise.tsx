import { useState, useRef, useEffect } from 'react'
import type { GapFillExercise as GapFillExerciseType } from '../../types/exercise'
import type { ExerciseResult } from '../../types/progress'
import { scoreGapFill, normalizeAnswer } from '../../services/exerciseService'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'

interface Props {
  exercise: GapFillExerciseType
  onComplete: (result: ExerciseResult) => void
}

export function GapFillExercise({ exercise, onComplete }: Props) {
  const blankCount = exercise.segments.filter((s) => s.isBlank).length
  const [inputs, setInputs] = useState<string[]>(() => Array(blankCount).fill(''))
  const [submitted, setSubmitted] = useState(false)
  const [blankCorrect, setBlankCorrect] = useState<boolean[]>([])
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  function handleSubmit() {
    if (submitted || inputs.some((v) => !v.trim())) return
    const correct = exercise.acceptedBlanks.map((accepted, i) =>
      accepted.includes(normalizeAnswer(inputs[i] ?? ''))
    )
    setBlankCorrect(correct)
    setSubmitted(true)
    onComplete(scoreGapFill(exercise, inputs))
  }

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    if (e.key === 'Enter') {
      if (idx < blankCount - 1) {
        inputRefs.current[idx + 1]?.focus()
      } else {
        handleSubmit()
      }
    }
  }

  let blankIdx = 0

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Fill in the missing words
        </p>
        <p className="text-xl font-bold text-gray-900">{exercise.prompt}</p>
      </div>

      <div className="flex flex-wrap items-end gap-x-1.5 gap-y-3 text-lg font-medium justify-center leading-relaxed">
        {exercise.segments.map((seg, i) => {
          if (!seg.isBlank) {
            return (
              <span key={i} className="text-gray-800 whitespace-nowrap">{seg.text}</span>
            )
          }
          const idx = blankIdx++
          const isCorrect = blankCorrect[idx]
          return (
            <input
              key={i}
              ref={(el) => { inputRefs.current[idx] = el }}
              type="text"
              value={inputs[idx]}
              onChange={(e) => {
                const next = [...inputs]
                next[idx] = e.target.value
                setInputs(next)
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              disabled={submitted}
              placeholder="___"
              style={{ width: `${Math.max(seg.text.length + 2, 6)}ch` }}
              className={cn(
                'border-b-2 bg-transparent text-center px-1 focus:outline-none transition-colors',
                submitted && isCorrect
                  ? 'border-green-500 text-green-700'
                  : submitted && !isCorrect
                  ? 'border-red-500 text-red-700'
                  : 'border-gray-400 focus:border-blue-500'
              )}
              aria-label={`Blank ${idx + 1}`}
            />
          )
        })}
      </div>

      {!submitted && (
        <Button
          onClick={handleSubmit}
          disabled={inputs.some((v) => !v.trim())}
          fullWidth
        >
          Check
        </Button>
      )}
    </div>
  )
}
