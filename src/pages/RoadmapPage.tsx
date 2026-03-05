import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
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
  const { langCode, isValid, languageConfig } = useLanguage()
  const { levels, isLoading: levelsLoading } = useLevels(langCode)
  const { progress, isLoading: progressLoading, languageProgress, currentLevel } = useProgress()
  const { currentStreak, streakActive } = useStreak(progress)

  // Only one chapter accordion open at a time
  const [openChapterId, setOpenChapterId] = useState<string | null>(null)
  // Which chapter is highlighted on the globe
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null)
  // Passport modal
  const [passportOpen, setPassportOpen] = useState(false)
  // Dev mode: unlock all levels
  const [devMode, setDevMode] = useState(() => localStorage.getItem('lpa:devmode') === 'true')

  const langProgress = languageProgress(langCode)
  const { chapterNodes } = useChapters(langCode, levels, langProgress, devMode)

  function toggleDevMode() {
    setDevMode((prev) => {
      const next = !prev
      localStorage.setItem('lpa:devmode', String(next))
      return next
    })
  }

  // Auto-open and highlight the first available chapter on load
  useEffect(() => {
    if (chapterNodes.length === 0 || activeChapterId) return
    const first = chapterNodes.find((n) => n.state !== 'locked')
    if (first) {
      setActiveChapterId(first.chapter.id)
      setOpenChapterId(first.chapter.id)
    }
  }, [chapterNodes, activeChapterId])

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

  const isLoading = levelsLoading || progressLoading

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#faf0d7' }}>
      {/* Top nav with passport button */}
      <TopNav
        langCode={langCode}
        currentLevel={currentLevel(langCode)}
        streak={currentStreak}
        streakActive={streakActive}
        onOpenPassport={() => setPassportOpen(true)}
      />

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
              onChapterSelect={(id) => setActiveChapterId(id)}
              onLessonClick={(levelId) => {
                if (!languageConfig) return
                const exercises = languageConfig.getExercisesForLevel(levelId)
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
