import { useMemo, useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { Exercise } from '../types/exercise'
import type { ExerciseResult } from '../types/progress'
import { PageShell } from '../components/layout/PageShell'
import { FlashcardExercise } from '../components/exercises/FlashcardExercise'
import { MultipleChoiceExercise } from '../components/exercises/MultipleChoiceExercise'
import { TypingExercise } from '../components/exercises/TypingExercise'
import { ListeningExercise } from '../components/exercises/ListeningExercise'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useLanguage } from '../hooks/useLanguage'
import { useLevels } from '../hooks/useLevels'
import { useProgress } from '../hooks/useProgress'
import { recordExerciseResult, removeFromReviewQueue } from '../services/progressService'
import { cn } from '../utils/cn'

type Phase = 'lesson' | 'retry' | 'review'

function ExerciseComponent({
  exercise,
  onComplete,
}: {
  exercise: Exercise
  onComplete: (result: ExerciseResult) => void
}) {
  switch (exercise.type) {
    case 'flashcard':
      return <FlashcardExercise exercise={exercise} onComplete={onComplete} />
    case 'multiple-choice':
      return <MultipleChoiceExercise exercise={exercise} onComplete={onComplete} />
    case 'typing':
      return <TypingExercise exercise={exercise} onComplete={onComplete} />
    case 'listening':
      return <ListeningExercise exercise={exercise} onComplete={onComplete} />
  }
}

function getFeedbackDetail(exercise: Exercise, passed: boolean): string | null {
  if ('explanation' in exercise && exercise.explanation) return exercise.explanation
  if (!passed) {
    if ('acceptedAnswers' in exercise)
      return `Answer: ${(exercise as { acceptedAnswers: string[] }).acceptedAnswers[0]}`
    if ('speechText' in exercise)
      return `The audio said: ${(exercise as { speechText: string }).speechText}`
  }
  return null
}

export function ExercisePage() {
  const { levelId, exerciseId } = useParams<{
    lang: string
    levelId: string
    exerciseId: string
  }>()
  const navigate = useNavigate()
  const { langCode, languageConfig } = useLanguage()
  const { levels } = useLevels(langCode)
  const { progress, languageProgress, refresh } = useProgress()

  // ── Session state ──
  const [phase, setPhase] = useState<Phase>('lesson')
  const [localIndex, setLocalIndex] = useState(0)
  const [retryList, setRetryList] = useState<Exercise[]>([])
  const [reviewList, setReviewList] = useState<Exercise[]>([])
  const reviewLoaded = useRef(false)

  const [sessionFailedIds, setSessionFailedIds] = useState<string[]>([])
  const [levelCompleted, setLevelCompleted] = useState(false)
  const [levelCompletedModal, setLevelCompletedModal] = useState(false)
  const [answeredResult, setAnsweredResult] = useState<ExerciseResult | null>(null)

  // ── Level + exercises ──
  const level = useMemo(
    () => levels.find((l) => l.id === levelId) ?? null,
    [levels, levelId]
  )

  const exercises: Exercise[] = useMemo(() => {
    if (!level || !languageConfig) return []
    return languageConfig.getExercisesForLevel(level.id)
  }, [level, languageConfig])

  // Load cross-lesson review items once (after progress + exercises are ready)
  useEffect(() => {
    if (reviewLoaded.current || !languageConfig || !levelId || !progress) return
    const langProg = languageProgress(langCode)
    if (!langProg) return
    reviewLoaded.current = true

    const queue = langProg.reviewQueue ?? []
    const items = queue.filter((item) => item.levelId !== levelId).slice(0, 3)
    const loaded = items.flatMap((item) =>
      languageConfig.getExercisesForLevel(item.levelId)
        .filter((ex) => ex.id === item.exerciseId)
    )
    setReviewList(loaded)
  }, [progress, langCode, levelId, languageConfig, languageProgress])

  // ── Derive active exercise ──
  const lessonExercise = useMemo(
    () => exercises.findIndex((e) => e.id === exerciseId) >= 0
      ? exercises.find((e) => e.id === exerciseId) ?? null
      : null,
    [exercises, exerciseId]
  )
  const currentLessonIndex = exercises.findIndex((e) => e.id === exerciseId)

  const exercise: Exercise | null =
    phase === 'lesson' ? lessonExercise :
    phase === 'retry' ? (retryList[localIndex] ?? null) :
    (reviewList[localIndex] ?? null)

  // ── Progress display ──
  const totalCount =
    phase === 'lesson' ? exercises.length :
    phase === 'retry' ? retryList.length :
    reviewList.length
  const positionIndex =
    phase === 'lesson' ? currentLessonIndex : localIndex
  const progressPercent = totalCount > 0
    ? Math.round((positionIndex / totalCount) * 100)
    : 0

  // ── Handlers ──
  async function handleComplete(result: ExerciseResult) {
    if (!level || !exercise) return
    setAnsweredResult(result)

    if (phase === 'lesson' || phase === 'retry') {
      if (!result.passed && phase === 'lesson') {
        setSessionFailedIds((prev) =>
          prev.includes(exercise.id) ? prev : [...prev, exercise.id]
        )
      }
      const { levelJustCompleted } = await recordExerciseResult(langCode, level, result)
      await refresh()
      if (levelJustCompleted) setLevelCompleted(true)
    } else {
      // review phase: just clear from queue, no level scoring
      void removeFromReviewQueue(langCode, exercise.id)
    }
  }

  function finishSession() {
    // Move to review phase if not done yet
    if (phase !== 'review' && reviewList.length > 0) {
      setPhase('review')
      setLocalIndex(0)
      setAnsweredResult(null)
      return
    }
    // All phases done
    if (levelCompleted) {
      setLevelCompletedModal(true)
    } else {
      navigate(`/learn/${langCode}`)
    }
  }

  function handleNext() {
    if (!level) return
    setAnsweredResult(null)

    if (phase === 'lesson') {
      const nextIndex = currentLessonIndex + 1
      if (nextIndex < exercises.length) {
        navigate(
          `/learn/${langCode}/level/${level.id}/exercise/${exercises[nextIndex].id}`,
          { replace: true }
        )
        return
      }
      // End of lesson — start retry if there were failures
      if (sessionFailedIds.length > 0) {
        const failed = exercises.filter((ex) => sessionFailedIds.includes(ex.id))
        setRetryList(failed)
        setPhase('retry')
        setLocalIndex(0)
        return
      }
      finishSession()
      return
    }

    if (phase === 'retry') {
      const next = localIndex + 1
      if (next < retryList.length) {
        setLocalIndex(next)
        return
      }
      finishSession()
      return
    }

    // phase === 'review'
    const next = localIndex + 1
    if (next < reviewList.length) {
      setLocalIndex(next)
      return
    }
    finishSession()
  }

  function handleModalClose() {
    setLevelCompletedModal(false)
    navigate(`/learn/${langCode}`)
  }

  // ── Loading / not found ──
  if (!level || (phase === 'lesson' && !lessonExercise)) {
    return (
      <PageShell langCode={langCode}>
        <div className="text-center py-20 text-gray-500">
          {levels.length === 0 ? 'Loading exercise...' : 'Exercise not found.'}
        </div>
      </PageShell>
    )
  }

  if (!exercise) {
    return (
      <PageShell langCode={langCode}>
        <div className="text-center py-20 text-gray-500">Loading...</div>
      </PageShell>
    )
  }

  const feedbackDetail = answeredResult
    ? getFeedbackDetail(exercise, answeredResult.passed)
    : null

  const phaseLabel =
    phase === 'retry' ? 'Retry' :
    phase === 'review' ? 'Review' :
    null

  return (
    <PageShell langCode={langCode} wide>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => navigate(`/learn/${langCode}`)}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Exit exercise"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="flex items-center gap-2">
            {phaseLabel && (
              <span className={cn(
                'text-xs font-bold px-2.5 py-1 rounded-full',
                phase === 'retry' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
              )}>
                {phaseLabel}
              </span>
            )}
            <span className="text-sm font-medium text-gray-500">
              {positionIndex + 1} / {totalCount}
            </span>
          </div>

          <div className="w-6" />
        </div>

        <ProgressBar value={progressPercent} />
      </div>

      {/* Exercise card + Feedback side by side */}
      <div className="flex items-stretch gap-4">
        <div className={cn(
          'bg-white rounded-2xl border border-gray-200 shadow-sm p-6',
          answeredResult ? 'w-[70%]' : 'w-full'
        )}>
          <ExerciseComponent key={exercise.id} exercise={exercise} onComplete={handleComplete} />
        </div>

        {answeredResult && (
          <div
            className={cn(
              'w-[30%] rounded-2xl px-6 py-5 flex flex-col justify-between',
              answeredResult.passed ? 'bg-green-500' : 'bg-red-500'
            )}
          >
            <div className="text-white">
              <p className="font-extrabold text-base leading-tight">
                {answeredResult.passed ? '✓ Correct!' : '✗ Not quite'}
              </p>
              {feedbackDetail && (
                <p className="text-sm opacity-90 mt-2 leading-snug">{feedbackDetail}</p>
              )}
            </div>
            <button
              onClick={handleNext}
              className={cn(
                'mt-4 w-full px-6 py-3 rounded-xl font-extrabold text-sm',
                'transition-all duration-150 hover:brightness-105 active:scale-95',
                answeredResult.passed ? 'bg-white text-green-700' : 'bg-white text-red-700'
              )}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Level completion modal */}
      <Modal
        isOpen={levelCompletedModal}
        onClose={handleModalClose}
        title="Level Complete! 🎉"
      >
        <div className="text-center py-2">
          <p className="text-6xl mb-4">{level.icon}</p>
          <p className="text-gray-600 mb-1">
            You completed <strong>{level.title}</strong>!
          </p>
          <p className="text-sm text-gray-500 mb-6">
            The next level is now unlocked.
          </p>
          <Button fullWidth size="lg" onClick={handleModalClose}>
            Back to Roadmap
          </Button>
        </div>
      </Modal>
    </PageShell>
  )
}
