import { useState } from 'react'
import type { ListeningExercise as ListeningExerciseType } from '../../types/exercise'
import type { ExerciseResult } from '../../types/progress'
import { scoreListening } from '../../services/exerciseService'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'

interface ListeningExerciseProps {
  exercise: ListeningExerciseType
  onComplete: (result: ExerciseResult) => void
}

export function ListeningExercise({ exercise, onComplete }: ListeningExerciseProps) {
  const [value, setValue] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [passed, setPassed] = useState<boolean | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasPlayed, setHasPlayed] = useState(false)

  function speak() {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(exercise.speechText)
    utterance.lang = exercise.speechLang
    utterance.rate = 0.85

    utterance.onstart = () => setIsPlaying(true)
    utterance.onend = () => {
      setIsPlaying(false)
      setHasPlayed(true)
    }
    utterance.onerror = () => setIsPlaying(false)

    window.speechSynthesis.speak(utterance)
  }

  function handleSubmit() {
    if (!value.trim() || submitted) return
    const scored = scoreListening(exercise, value)
    setPassed(scored.passed)
    setSubmitted(true)
    onComplete(scored)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Listening — what do you hear?
        </p>
        <p className="text-lg text-gray-700">{exercise.prompt}</p>
      </div>

      {/* Play button */}
      <div className="flex justify-center">
        <button
          onClick={speak}
          disabled={isPlaying}
          className={cn(
            'w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl',
            'transition-all duration-200 shadow-lg',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-blue-400',
            isPlaying
              ? 'bg-blue-400 scale-95'
              : 'bg-blue-500 hover:bg-blue-600 hover:scale-105'
          )}
          aria-label={isPlaying ? 'Playing...' : 'Play audio'}
        >
          {isPlaying ? (
            <svg className="w-8 h-8 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
              <path d="M11.5 4.5v15l-8.5-7.5 8.5-7.5zm2 0v15l8.5-7.5-8.5-7.5z" />
            </svg>
          ) : (
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      </div>

      {!window.speechSynthesis && (
        <p className="text-xs text-center text-orange-600 bg-orange-50 rounded-lg p-2">
          Your browser doesn't support text-to-speech. Try Chrome or Edge.
        </p>
      )}

      {/* Answer input */}
      <div className="flex flex-col gap-3">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={submitted}
          placeholder="Type what you heard..."
          className={cn(
            'w-full px-4 py-3 rounded-xl border-2 text-lg font-medium transition-colors',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2',
            submitted && passed === true
              ? 'border-green-400 bg-green-50 text-green-800 focus-visible:ring-green-300'
              : submitted && passed === false
              ? 'border-red-400 bg-red-50 text-red-800 focus-visible:ring-red-300'
              : 'border-gray-300 bg-white focus-visible:ring-blue-300'
          )}
          aria-label="Transcription input"
        />

        {!submitted && (
          <Button
            onClick={handleSubmit}
            disabled={!value.trim() || !hasPlayed}
            fullWidth
            title={!hasPlayed ? 'Listen first, then type your answer' : undefined}
          >
            Check
          </Button>
        )}
      </div>
    </div>
  )
}
