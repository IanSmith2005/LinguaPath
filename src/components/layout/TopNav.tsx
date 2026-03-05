import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllLanguages } from '../../languages/registry'
import { cn } from '../../utils/cn'

interface TopNavProps {
  langCode: string
  currentLevel: number
  streak: number
  streakActive: boolean
  onOpenPassport?: () => void
}

export function TopNav({ langCode, currentLevel, streak, streakActive, onOpenPassport }: TopNavProps) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const allLanguages = getAllLanguages()
  const current = allLanguages.find((l) => l.meta.code === langCode)

  function handleSelect(code: string) {
    setMenuOpen(false)
    navigate(`/learn/${code}`)
  }

  return (
    <>
      <nav
        className="sticky top-0 z-50 border-b shrink-0"
        style={{
          background: 'linear-gradient(to right, #fef9f0, #fdf4e3)',
          borderColor: '#e8d5a3',
          boxShadow: '0 1px 8px rgba(180, 140, 80, 0.12)',
        }}
      >
        <div className="px-5 h-14 flex items-center justify-between gap-2">

          {/* ── Left: Language selector ── */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm transition-colors hover:bg-[#f0e2c0] focus:outline-none"
              style={{ color: '#3d2b1a' }}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              aria-label="Select language"
            >
              <span className="text-2xl leading-none">{current?.meta.flagEmoji ?? '🌍'}</span>
              <span className="uppercase tracking-wider text-xs font-extrabold" style={{ color: '#6b4c2a' }}>
                {current?.meta.code.toUpperCase() ?? langCode.toUpperCase()}
              </span>
              <svg
                className={cn('w-3.5 h-3.5 transition-transform', menuOpen && 'rotate-180')}
                style={{ color: '#9c7a55' }}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Dropdown */}
            {menuOpen && (
              <div
                role="listbox"
                className="absolute top-full left-0 mt-2 w-52 rounded-2xl border overflow-hidden z-50"
                style={{
                  background: '#fef9f0',
                  borderColor: '#e8d5a3',
                  boxShadow: '0 8px 24px rgba(100, 70, 20, 0.18)',
                }}
              >
                <div className="px-3 py-2 border-b" style={{ borderColor: '#e8d5a3' }}>
                  <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#9c7a55' }}>
                    Language
                  </p>
                </div>
                {allLanguages.map((lang) => {
                  const isActive = lang.meta.code === langCode
                  return (
                    <button
                      key={lang.meta.code}
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelect(lang.meta.code)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-left transition-colors hover:bg-[#f0e2c0]"
                      style={{ color: isActive ? '#b84d10' : '#3d2b1a' }}
                    >
                      <span className="text-xl">{lang.meta.flagEmoji}</span>
                      <div className="flex-1">
                        <p className={cn('leading-none', isActive ? 'font-bold' : 'font-medium')}>
                          {lang.meta.name}
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: '#9c7a55' }}>{lang.meta.nativeName}</p>
                      </div>
                      {isActive && (
                        <svg className="w-4 h-4 shrink-0" style={{ color: '#b84d10' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* ── Center: Brand ── */}
          <button
            onClick={() => navigate(`/learn/${langCode}`)}
            className="flex items-center gap-1.5 focus:outline-none"
            aria-label="Home"
          >
            <span className="text-xl">🦜</span>
            <span
              className="text-base font-extrabold tracking-tight"
              style={{ color: '#3d2b1a', fontFamily: 'Georgia, serif' }}
            >
              LinguaPath
            </span>
          </button>

          {/* ── Right: Stats + passport ── */}
          <div className="flex items-center gap-2">
            {/* Level badge */}
            <div
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold"
              style={{ background: '#dbeafe', color: '#1e5799' }}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span>{currentLevel}</span>
            </div>

            {/* Streak badge */}
            <div
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors"
              style={streakActive
                ? { background: '#fff3e0', color: '#c2410c' }
                : { background: '#f3f4f6', color: '#9ca3af' }
              }
              title={streakActive ? 'Streak active!' : 'Complete a level today to start your streak'}
            >
              <span className="text-sm leading-none">{streakActive ? '🔥' : '🕯️'}</span>
              <span>{streak}</span>
            </div>

            {/* Passport button — shown only when handler is provided (roadmap page) */}
            {onOpenPassport && (
              <button
                onClick={onOpenPassport}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors hover:bg-[#f0e2c0] focus:outline-none"
                style={{ color: '#6b4c2a', border: '1px solid #e8d5a3', background: '#fef9f0' }}
                title="Open my passport"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                </svg>
                <span>Passport</span>
              </button>
            )}

            {/* Avatar */}
            <button
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-extrabold hover:opacity-90 transition-opacity focus:outline-none"
              style={{ background: 'linear-gradient(135deg, #b84d10 0%, #6b4c2a 100%)' }}
              aria-label="User profile (coming soon)"
            >
              U
            </button>
          </div>
        </div>
      </nav>

      {/* Click-outside backdrop */}
      {menuOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
      )}
    </>
  )
}
