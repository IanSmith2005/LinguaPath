import { useMemo, useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { ExerciseResult } from '../types/progress'
import { PageShell } from '../components/layout/PageShell'
import { FlashcardExercise } from '../components/exercises/FlashcardExercise'
import { MultipleChoiceExercise } from '../components/exercises/MultipleChoiceExercise'
import { TypingExercise } from '../components/exercises/TypingExercise'
import { ListeningExercise } from '../components/exercises/ListeningExercise'
import { GapFillExercise } from '../components/exercises/GapFillExercise'
import { ProgressBar } from '../components/ui/ProgressBar'
import { useLanguage } from '../hooks/useLanguage'
import { useLevels } from '../hooks/useLevels'
import { useProgress } from '../hooks/useProgress'
import { recordExerciseResult, removeFromReviewQueue, forceCompleteLevel } from '../services/progressService'
import { buildGapFill } from '../services/exerciseService'
import type { Exercise } from '../types/exercise'
import { cn } from '../utils/cn'

type Phase = 'lesson' | 'retry' | 'review'

function shuffleNoConsecutive(items: Exercise[]): Exercise[] {
  if (items.length <= 1) return [...items]
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  const srcOf = (ex: Exercise) => ex.type === 'gap-fill' ? ex.sourceId : ex.id
  for (let i = 1; i < arr.length; i++) {
    if (srcOf(arr[i]) === srcOf(arr[i - 1])) {
      for (let j = i + 1; j < arr.length; j++) {
        if (srcOf(arr[j]) !== srcOf(arr[i - 1])) {
          ;[arr[i], arr[j]] = [arr[j], arr[i]]
          break
        }
      }
    }
  }
  return arr
}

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
    case 'gap-fill':
      return <GapFillExercise exercise={exercise} onComplete={onComplete} />
  }
}

function getFeedbackDetail(exercise: Exercise, passed: boolean): string | null {
  if ('explanation' in exercise && exercise.explanation) return exercise.explanation
  if (!passed) {
    if (exercise.type === 'gap-fill')
      return `Answer: ${exercise.segments.map((s) => s.text).join(' ')}`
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
  const [sessionFailedResults, setSessionFailedResults] = useState<Map<string, ExerciseResult>>(new Map())
const [levelCompleted, setLevelCompleted] = useState(false)
  const [levelCompletedModal, setLevelCompletedModal] = useState(false)
  const [answeredResult, setAnsweredResult] = useState<ExerciseResult | null>(null)

  // ── Level + exercises ──
  const level = useMemo(
    () => levels.find((l) => l.id === levelId) ?? null,
    [levels, levelId]
  )

  const [exercises, setExercises] = useState<Exercise[]>([])
  useEffect(() => {
    if (!level || !languageConfig) return
    languageConfig.getExercisesForLevel(level.id).then(setExercises)
  }, [level, languageConfig])

  // Load cross-lesson review items once (after progress + exercises are ready)
  useEffect(() => {
    if (reviewLoaded.current || !languageConfig || !levelId || !progress) return
    const langProg = languageProgress(langCode)
    if (!langProg) return
    reviewLoaded.current = true

    const queue = langProg.reviewQueue ?? []
    const items = queue.filter((item) => item.levelId !== levelId).slice(0, 3)
    Promise.all(
      items.map((item) =>
        languageConfig.getExercisesForLevel(item.levelId).then((exs) =>
          exs.filter((ex) => ex.id === item.exerciseId)
        )
      )
    ).then((results) => setReviewList(results.flat()))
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
        setSessionFailedResults((prev) => new Map(prev).set(exercise.id, result))
      }
      // Gap-fill is a derived practice exercise — don't record it in progress
      if (exercise.type !== 'gap-fill') {
        const { levelJustCompleted } = await recordExerciseResult(langCode, level, result)
        await refresh()
        if (levelJustCompleted) {
          setLevelCompleted(true)
        }
      }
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
        const pool: Exercise[] = sessionFailedIds.flatMap((id) => {
          const ex = exercises.find((e) => e.id === id)
          if (!ex) return []
          if (ex.type === 'typing' || ex.type === 'listening') {
            const res = sessionFailedResults.get(id)
            if (res?.wordDiff && res.wordDiff.some((w) => !w.correct)) {
              return [buildGapFill(ex, res.wordDiff)]
            }
          }
          return [ex]
        })
        setRetryList(shuffleNoConsecutive(pool))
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
    navigate(`/learn/${langCode}`, { state: { justCompletedLevelId: level?.id } })
  }

  async function handleSkipLevel() {
    if (!level) return
    await forceCompleteLevel(langCode, level, level.exerciseIds)
    await refresh()
    setLevelCompleted(true)
    setLevelCompletedModal(true)
  }

  async function handleSkipExercise() {
    if (!exercise || !level) return
    const fakeResult: ExerciseResult = {
      exerciseId: exercise.id,
      passed: true,
      score: 100,
      attemptedAt: new Date().toISOString(),
    }
    await handleComplete(fakeResult)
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
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/learn/${langCode}`)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Exit exercise"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <button
              onClick={handleSkipExercise}
              title="Pass this exercise"
              className="px-2.5 py-1 rounded-lg text-xs font-bold transition-colors"
              style={{ background: '#6366f1', color: '#fff' }}
            >
              Pass
            </button>
            <button
              onClick={handleSkipLevel}
              title="Skip entire level"
              className="px-2.5 py-1 rounded-lg text-xs font-bold transition-colors"
              style={{ background: '#e8823a', color: '#fff' }}
            >
              Skip level
            </button>
          </div>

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
              <p className="font-extrabold text-base leading-tight flex items-center gap-2">
                {answeredResult.passed
                  ? <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Correct</>
                  : <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>Not quite</>
                }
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
                'flex items-center justify-center gap-2',
                answeredResult.passed ? 'bg-white text-green-700' : 'bg-white text-red-700'
              )}
            >
              Next
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Level completion celebration overlay */}
      {levelCompletedModal && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center"
          style={{ background: 'rgba(10,20,10,0.82)', backdropFilter: 'blur(6px)' }}
        >
          {/* Animated check ring */}
          <div className="animate-pop-in mb-8" style={{ opacity: 0 }}>
            <div className="relative flex items-center justify-center">
              {/* Glow ring */}
              <div
                className="absolute rounded-full"
                style={{
                  width: 140, height: 140,
                  background: 'radial-gradient(circle, rgba(74,222,128,0.25) 0%, transparent 70%)',
                }}
              />
              {/* Circle */}
              <svg width="120" height="120" viewBox="0 0 120 120">
                <circle
                  cx="60" cy="60" r="54"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="5"
                  opacity="0.25"
                />
                <circle
                  cx="60" cy="60" r="54"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="5"
                  strokeDasharray="339"
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
                {/* Checkmark */}
                <polyline
                  points="36,62 52,78 84,44"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="60"
                  className="animate-draw-check"
                  style={{ strokeDashoffset: 60 }}
                />
              </svg>
            </div>
          </div>

          {/* Text */}
          <div className="text-center px-8 animate-pop-in" style={{ opacity: 0, animationDelay: '0.15s' }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#4ade80' }}>
              Level complete
            </p>
            <h2 className="text-3xl font-extrabold text-white mb-2" style={{ fontFamily: 'Georgia, serif' }}>
              {level.title}
            </h2>
            <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.55)' }}>
              The next level is now unlocked.
            </p>
            <button
              onClick={handleModalClose}
              className="px-8 py-3.5 rounded-2xl font-extrabold text-sm transition-all hover:brightness-110 active:scale-95"
              style={{ background: '#22c55e', color: '#fff' }}
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </PageShell>
  )
}
