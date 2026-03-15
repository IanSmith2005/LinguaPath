import { useMemo, useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { Exercise } from '../types/exercise'
import { PageShell } from '../components/layout/PageShell'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { useLanguage } from '../hooks/useLanguage'
import { useProgress } from '../hooks/useProgress'
import { useLevels } from '../hooks/useLevels'
import { cn } from '../utils/cn'

const EXERCISE_TYPE_LABELS: Record<string, string> = {
  flashcard: 'Flashcard',
  'multiple-choice': 'Multiple Choice',
  typing: 'Typing',
  listening: 'Listening',
  'gap-fill': 'Gap Fill',
}

export function LevelDetailPage() {
  const { levelId } = useParams<{ lang: string; levelId: string }>()
  const navigate = useNavigate()
  const { langCode, languageConfig } = useLanguage()
  const { levels } = useLevels(langCode)
  const { languageProgress } = useProgress()

  const level = useMemo(
    () => levels.find((l) => l.id === levelId) ?? null,
    [levels, levelId]
  )

  const [exercises, setExercises] = useState<Exercise[]>([])
  useEffect(() => {
    if (!level || !languageConfig) return
    languageConfig.getExercisesForLevel(level.id).then(setExercises)
  }, [level, languageConfig])

  const langProgress = languageProgress(langCode)
  const levelProgress = level ? (langProgress?.levels[level.id] ?? null) : null
  const completedIds = new Set(levelProgress?.exerciseResults.map((r) => r.exerciseId) ?? [])
  const score = levelProgress?.score ?? 0
  const isComplete = levelProgress?.isComplete ?? false

  function findFirstIncomplete(): string | null {
    for (const ex of exercises) {
      if (!completedIds.has(ex.id)) return ex.id
    }
    return exercises[0]?.id ?? null
  }

  function handleStart() {
    const firstId = findFirstIncomplete()
    if (!firstId || !level) return
    navigate(`/learn/${langCode}/level/${level.id}/exercise/${firstId}`)
  }

  if (!level) {
    return (
      <PageShell langCode={langCode}>
        <div className="text-center py-20 text-gray-500">
          {levels.length === 0 ? 'Loading level...' : 'Level not found.'}
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell langCode={langCode}>
      {/* Back */}
      <button
        onClick={() => navigate(`/learn/${langCode}`)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 font-medium transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to roadmap
      </button>

      {/* Level header */}
      <div className={cn('rounded-2xl p-6 mb-6 text-white', level.colorClass)}>
        <div className="flex items-center gap-3 mb-2">
          <span className="text-4xl">{level.icon}</span>
          <div>
            <p className="text-white/70 text-sm font-medium">Level {level.order}</p>
            <h1 className="text-2xl font-bold">{level.title}</h1>
          </div>
          {isComplete && (
            <span className="ml-auto flex items-center gap-1 text-xs font-bold bg-white/20 text-white px-3 py-1 rounded-full">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Complete
            </span>
          )}
        </div>
        <p className="text-white/80 text-sm">{level.description}</p>

        {score > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-white/70 mb-1">
              <span>Score</span>
              <span>{score}%</span>
            </div>
            <div className="h-2 bg-white/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-white/80 rounded-full transition-all duration-500"
                style={{ width: `${score}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Completion criteria */}
      <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-start gap-3 text-sm">
        <svg className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-gray-600">
          Complete all {level.exerciseIds.length} exercises with at least{' '}
          <strong>{level.completion.minimumScore}%</strong> to unlock the next level.
        </span>
      </div>

      {/* Exercise list */}
      <div className="flex flex-col gap-3 mb-8">
        <h2 className="text-base font-bold text-gray-800">Exercises</h2>
        {exercises.map((ex, i) => {
          const done = completedIds.has(ex.id)
          const exResult = levelProgress?.exerciseResults.find((r) => r.exerciseId === ex.id)
          const promptText = 'prompt' in ex ? ex.prompt : 'front' in ex ? ex.front : ''

          return (
            <button
              key={ex.id}
              onClick={() =>
                navigate(`/learn/${langCode}/level/${level.id}/exercise/${ex.id}`)
              }
              className={cn(
                'flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all',
                'hover:border-blue-300 hover:bg-blue-50',
                done ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-white'
              )}
            >
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0',
                  done ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
                )}
              >
                {done
                  ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  : i + 1
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 text-sm">
                  {EXERCISE_TYPE_LABELS[ex.type] ?? ex.type}
                </p>
                {promptText && (
                  <p className="text-xs text-gray-500 truncate mt-0.5">{promptText}</p>
                )}
              </div>
              {exResult && (
                <Badge variant={exResult.passed ? 'green' : 'orange'}>
                  {exResult.score}%
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      {/* CTA */}
      <Button fullWidth size="lg" onClick={handleStart} disabled={exercises.length === 0}>
        <span className="flex items-center justify-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            {isComplete
              ? <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/>
              : <path d="M8 5v14l11-7z"/>
            }
          </svg>
          {isComplete ? 'Practice Again' : levelProgress ? 'Continue' : 'Start Level'}
        </span>
      </Button>
    </PageShell>
  )
}
