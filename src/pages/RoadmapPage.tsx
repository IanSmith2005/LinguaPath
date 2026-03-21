import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { TopNav } from '../components/layout/TopNav'
import { ChapterSidebar } from '../components/sidebar/ChapterSidebar'
import { GlobeRenderer } from '../globe/GlobeRenderer'
import { PassportModal } from '../components/ui/PassportModal'
import { useLanguage } from '../hooks/useLanguage'
import { useLevels } from '../hooks/useLevels'
import { useProgress } from '../hooks/useProgress'
import { useStreak } from '../hooks/useStreak'
import { useChapters } from '../hooks/useChapters'

export function RoadmapPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const justCompletedLevelId = (location.state as { justCompletedLevelId?: string } | null)?.justCompletedLevelId ?? null
  const { langCode, isValid, languageConfig } = useLanguage()
  const { levels, isLoading: levelsLoading } = useLevels(langCode)
  const { progress, isLoading: progressLoading, languageProgress, currentLevel, refresh } = useProgress()
  const { currentStreak, streakActive } = useStreak(progress)

  // Only one chapter accordion open at a time
  const [openChapterId, setOpenChapterId] = useState<string | null>(null)
  // Which chapter is highlighted on the globe
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null)
  // Globe zoom — lifted so sidebar can drive it
  const [globeZoom, setGlobeZoom] = useState<'world' | 'region' | 'country'>('world')
  // Passport modal
  const [passportOpen, setPassportOpen] = useState(false)
  // Dev mode: unlock all levels
  const [devMode, setDevMode] = useState(() => localStorage.getItem('lpa:devmode') === 'true')
  // Unlock animation
  const [newlyUnlockedChapterId, setNewlyUnlockedChapterId] = useState<string | null>(null)

  const langProgress = languageProgress(langCode)
  const { chapterNodes } = useChapters(langCode, levels, langProgress, devMode)
  const isLoading = levelsLoading || progressLoading

  function toggleDevMode() {
    setDevMode((prev) => {
      const next = !prev
      localStorage.setItem('lpa:devmode', String(next))
      return next
    })
  }

  // Auto-open and highlight the correct chapter on load.
  // When returning from a completed level, open that level's chapter.
  // Otherwise fall back to the first non-locked chapter.
  useEffect(() => {
    if (chapterNodes.length === 0 || activeChapterId) return
    let target = justCompletedLevelId
      ? chapterNodes.find(n => n.chapter.levelIds.includes(justCompletedLevelId))
      : null
    if (!target) target = chapterNodes.find(n => n.state !== 'locked') ?? null
    if (target) {
      setActiveChapterId(target.chapter.id)
      setOpenChapterId(target.chapter.id)
    }
  }, [chapterNodes, activeChapterId, justCompletedLevelId])

  // Detect newly unlocked chapters by comparing to last-seen states in localStorage
  useEffect(() => {
    if (isLoading || chapterNodes.length === 0) return
    const key = `lpa:seen-chapters:${langCode}`
    const lastSeen = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, string>

    let newlyUnlocked: string | null = null
    for (const node of chapterNodes) {
      // Only animate when a chapter transitions locked → available (not on first-ever load)
      if (node.state === 'available' && lastSeen[node.chapter.id] === 'locked') {
        newlyUnlocked = node.chapter.id
        break
      }
    }

    // Persist current states for next comparison
    const snapshot: Record<string, string> = {}
    for (const node of chapterNodes) snapshot[node.chapter.id] = node.state
    localStorage.setItem(key, JSON.stringify(snapshot))

    if (newlyUnlocked) setNewlyUnlockedChapterId(newlyUnlocked)
  }, [chapterNodes, isLoading, langCode])

  /* ── Invalid language ── */
  if (!isValid) {
    return (
      <div
        className="h-screen flex flex-col items-center justify-center"
        style={{ background: '#faf0d7' }}
      >
        <p className="text-5xl mb-4">🌍</p>
        <p className="text-xl font-bold mb-2" style={{ color: '#2d1b0e', fontFamily: 'Georgia, serif' }}>
          Language not found
        </p>
        <p className="mb-6 text-sm" style={{ color: '#9c7a55' }}>"{langCode}" isn't supported yet.</p>
        <button
          onClick={() => navigate('/learn/pt')}
          className="px-5 py-2.5 text-white rounded-xl font-bold text-sm transition-colors hover:opacity-90"
          style={{ background: '#2d6a4f' }}
        >
          Go to Portuguese
        </button>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#faf0d7' }}>
      {/* Top nav with passport button */}
      <TopNav
        langCode={langCode}
        xp={progress?.xp ?? 0}
        streak={currentStreak}
        streakActive={streakActive}
        onOpenPassport={() => setPassportOpen(true)}
      />

      {/* ── Continue banner ── */}
      {!isLoading && (() => {
        const COLOR_MAP: Record<string, string> = {
          'bg-green-500': '#22c55e', 'bg-blue-500': '#3b82f6', 'bg-teal-500': '#14b8a6',
          'bg-orange-500': '#f97316', 'bg-purple-500': '#a855f7', 'bg-pink-500': '#ec4899',
          'bg-yellow-500': '#eab308', 'bg-red-500': '#ef4444', 'bg-indigo-500': '#6366f1',
          'bg-cyan-500': '#06b6d4',
        }
        const activeNode = chapterNodes.find((n) => n.state === 'available') ?? chapterNodes.find((n) => n.state !== 'locked')
        if (!activeNode) return null
        const nextLevel = activeNode.levels.find((l) => l.state !== 'completed') ?? activeNode.levels[0]
        if (!nextLevel) return null
        const accent = COLOR_MAP[nextLevel.level.colorClass] ?? '#9c7a55'
        return (
          <div
            className="shrink-0 flex items-center justify-between px-4 border-b"
            style={{
              background: `linear-gradient(to right, ${accent}18, ${accent}08)`,
              borderColor: `${accent}40`,
              borderLeft: `3px solid ${accent}`,
              minHeight: 34,
            }}
          >
            <div className="flex items-center gap-2 min-w-0 py-1">
              <span className="text-[11px] font-medium truncate" style={{ color: '#5a3e28' }}>
                <span className="font-bold" style={{ color: accent }}>{nextLevel.level.title}</span>
                <span className="text-[#9c7a55]"> · {activeNode.chapter.title}</span>
              </span>
            </div>
            <button
              onClick={async () => {
                if (!languageConfig) return
                const exercises = await languageConfig.getExercisesForLevel(nextLevel.level.id)
                if (exercises.length === 0) return
                const completedIds = new Set(
                  langProgress?.levels[nextLevel.level.id]?.exerciseResults.map((r) => r.exerciseId) ?? []
                )
                const first = exercises.find((ex) => !completedIds.has(ex.id)) ?? exercises[0]
                navigate(`/learn/${langCode}/level/${nextLevel.level.id}/exercise/${first.id}`)
              }}
              className="shrink-0 ml-3 flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-opacity hover:opacity-80"
              style={{ background: accent, color: '#fff' }}
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              Continue
            </button>
          </div>
        )
      })()}

      {/* Loading */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div
              className="w-10 h-10 border-4 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: '#e8823a', borderTopColor: 'transparent' }}
            />
            <p className="text-sm font-medium" style={{ color: '#9c7a55' }}>Loading your journey...</p>
          </div>
        </div>
      )}

      {/* ── Two-column layout ── */}
      {!isLoading && (
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Chapter sidebar (~30%) */}
          <div className="w-[30%] min-w-[210px] max-w-[320px] flex flex-col overflow-hidden shrink-0">
            <ChapterSidebar
              chapterNodes={chapterNodes}
              activeChapterId={activeChapterId}
              openChapterId={openChapterId}
              onChapterOpen={setOpenChapterId}
              onChapterSelect={(id) => {
                setActiveChapterId(id)
                setGlobeZoom('country')
              }}
              onLessonClick={async (levelId) => {
                if (!languageConfig) return
                const exercises = await languageConfig.getExercisesForLevel(levelId)
                if (exercises.length === 0) return
                const completedIds = new Set(
                  langProgress?.levels[levelId]?.exerciseResults.map((r) => r.exerciseId) ?? []
                )
                const first = exercises.find((ex) => !completedIds.has(ex.id)) ?? exercises[0]
                navigate(`/learn/${langCode}/level/${levelId}/exercise/${first.id}`)
              }}
            />
          </div>

          {/* Right: Globe / world map (~70%) */}
          <div className="flex-1 relative overflow-hidden">
            <GlobeRenderer
              chapterNodes={chapterNodes}
              activeChapterId={activeChapterId}
              onChapterSelect={(id) => {
                setActiveChapterId(id)
                setOpenChapterId(id)
              }}
              onLessonClick={async (levelId) => {
                if (!languageConfig) return
                const exercises = await languageConfig.getExercisesForLevel(levelId)
                if (exercises.length === 0) return
                const completedIds = new Set(
                  langProgress?.levels[levelId]?.exerciseResults.map((r) => r.exerciseId) ?? []
                )
                const first = exercises.find((ex) => !completedIds.has(ex.id)) ?? exercises[0]
                navigate(`/learn/${langCode}/level/${levelId}/exercise/${first.id}`)
              }}
              newlyUnlockedChapterId={newlyUnlockedChapterId}
              onUnlockAnimationDone={() => setNewlyUnlockedChapterId(null)}
              zoomLevel={globeZoom}
              onZoomChange={setGlobeZoom}
              devMode={devMode}
              onToggleDevMode={toggleDevMode}
              justCompletedLevelId={justCompletedLevelId}
              getExercisesForLevel={languageConfig?.getExercisesForLevel.bind(languageConfig)}
              onXpEarned={refresh}
            />
            {/* Dev mode toggle */}
            <button
              onClick={toggleDevMode}
              title={devMode ? 'Switch to User mode (lock levels)' : 'Switch to Editor mode (unlock all)'}
              className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition-colors"
              style={devMode
                ? { background: '#e8823a', color: '#fff' }
                : { background: 'rgba(0,0,0,0.15)', color: '#5a3e28' }}
            >
              {devMode ? '🔓 Editor' : '🔒 User'}
            </button>
          </div>
        </div>
      )}

      {/* Passport modal */}
      {passportOpen && (
        <PassportModal
          chapterNodes={chapterNodes}
          langCode={langCode}
          langFlag={languageConfig?.meta.flagEmoji ?? '🌍'}
          langName={languageConfig?.meta.name ?? langCode}
          currentLevel={currentLevel(langCode)}
          onClose={() => setPassportOpen(false)}
        />
      )}
    </div>
  )
}
