import React, { useState, useEffect, useRef, useMemo } from 'react'
import type { FlashcardCard } from '../../types/flashcard'

interface TrainerCard {
  prompt:    string
  answer:    string
  direction: 'pt-en' | 'en-pt'
  sourceId:  string
}

interface FlashcardTrainerProps {
  cards:        FlashcardCard[]
  chapterTitle: string
  onClose:      (reviewedCount: number) => void
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function normalize(s: string) {
  return s.trim().toLowerCase()
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/[.,!?;:'"]/g, '')
}

// Flame tiers — single flame that grows bigger and hotter
const FLAME_TIERS = [
  { min: 0,  size: 0,   color: 'transparent', glow: 'none',                                          moves: false },
  { min: 1,  size: 32,  color: '#fbbf24',      glow: '0 0 14px #fbbf2477',                           moves: false },
  { min: 3,  size: 44,  color: '#f97316',      glow: '0 0 22px #f9731699',                           moves: false },
  { min: 5,  size: 58,  color: '#ef4444',      glow: '0 0 32px #ef4444aa',                           moves: false },
  { min: 7,  size: 72,  color: '#dc2626',      glow: '0 0 45px #dc2626cc',                           moves: true  },
  { min: 10, size: 90,  color: '#ff4400',      glow: '0 0 65px #ff4400cc, 0 0 25px #ffcc00bb',       moves: true  },
]

function getTier(streak: number) {
  let tier = FLAME_TIERS[0]
  for (const t of FLAME_TIERS) {
    if (streak >= t.min) tier = t
  }
  return tier
}

// ── Flame column — module-level so React never remounts it on parent re-render ─
const FlameColumn = React.memo(function FlameColumn({ side, tier, streak }: {
  side: 'left' | 'right'
  tier: typeof FLAME_TIERS[number]
  streak: number
}) {
  if (tier.size === 0) return null
  return (
    <div
      className="absolute top-1/2 flex flex-col items-center gap-1 pointer-events-none select-none"
      style={{
        [side === 'left' ? 'right' : 'left']: 'calc(50% + 178px)',
        animation: `flameSway${side} 0.65s ease-in-out infinite alternate`,
      }}
    >
      {/* Single flame — grows in size, glows via textShadow */}
      <span style={{
        fontSize: tier.size,
        lineHeight: 1,
        transition: 'font-size 0.3s ease, text-shadow 0.4s ease',
        textShadow: tier.glow,
        display: 'block',
      }}>
        🔥
      </span>
      {/* Streak number below */}
      <span
        className="font-extrabold tabular-nums"
        style={{
          fontSize: Math.min(10 + streak, 22),
          color: tier.color,
          textShadow: tier.glow,
          lineHeight: 1,
          transition: 'all 0.3s ease',
        }}
      >
        {streak}
      </span>
    </div>
  )
})

export function FlashcardTrainer({ cards, chapterTitle, onClose }: FlashcardTrainerProps) {
  const deck = useMemo<TrainerCard[]>(() => shuffle(
    cards.flatMap(c => [
      { prompt: c.front, answer: c.back,  direction: 'pt-en' as const, sourceId: c.sourceId },
      { prompt: c.back,  answer: c.front, direction: 'en-pt' as const, sourceId: c.sourceId },
    ])
  ), [cards])

  const [queue,    setQueue]    = useState<TrainerCard[]>(deck)
  const [value,    setValue]    = useState('')
  const [result,   setResult]   = useState<'correct' | 'wrong' | null>(null)
  const [streak,   setStreak]   = useState(0)
  const [reviewed, setReviewed] = useState(0)
  const [mastered, setMastered] = useState(0)
  const [visible,  setVisible]  = useState(false)
  const [exiting,  setExiting]  = useState(false)
  const [shake,    setShake]    = useState(0)
  const inputRef     = useRef<HTMLInputElement>(null)
  const resultRef    = useRef<'correct' | 'wrong' | null>(null)
  const initialTotal = useMemo(() => deck.length, [deck])

  // Keep ref in sync so the global keydown closure always reads latest result
  resultRef.current = result

  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
    return () => cancelAnimationFrame(id)
  }, [])

  // Global Enter handler — works even when input is read-only/disabled
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Enter') return
      e.preventDefault()
      if (resultRef.current === null) {
        // trigger submit via the input's current value
        inputRef.current?.dispatchEvent(new Event('submit-flash', { bubbles: true }))
      } else {
        advanceRef.current?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Re-focus input when card changes
  useEffect(() => {
    if (result === null) setTimeout(() => inputRef.current?.focus(), 50)
  }, [queue.length, result])

  // Session complete when queue is empty
  useEffect(() => {
    if (visible && queue.length === 0) {
      setExiting(true)
      setTimeout(() => onClose(reviewed), 600)
    }
  }, [queue.length, visible]) // eslint-disable-line

  const card    = queue[0]
  const tier    = getTier(streak)
  const xpSoFar = reviewed * 2

  function submit() {
    if (!value.trim() || resultRef.current !== null || !card) return
    const correct = normalize(value) === normalize(card.answer)
    setResult(correct ? 'correct' : 'wrong')
    setReviewed(r => r + 1)
    if (correct) {
      setStreak(s => s + 1)
      setMastered(m => m + 1)
    } else {
      setStreak(0)
      setShake(k => k + 1)
    }
  }

  function advance() {
    if (!card) return
    setQueue(prev => {
      const [current, ...rest] = prev
      if (resultRef.current === 'correct') return rest
      // Re-insert wrong card at a random position in the latter half of the queue,
      // so it comes back after seeing several new cards but not at the very end.
      const lo = Math.min(7, Math.floor(rest.length * 0.4))
      const hi = Math.min(15, Math.floor(rest.length * 0.6))
      const pos = lo + Math.floor(Math.random() * Math.max(1, hi - lo))
      return [...rest.slice(0, pos), current, ...rest.slice(pos)]
    })
    setValue('')
    setResult(null)
  }

  // Stable ref so the global keydown closure can call advance
  const advanceRef = useRef(advance)
  advanceRef.current = advance

  // Listen for custom submit event from global Enter
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    const handler = () => submit()
    el.addEventListener('submit-flash', handler)
    return () => el.removeEventListener('submit-flash', handler)
  }) // runs every render so submit() closure is always fresh

  function closeNow() {
    setExiting(true)
    setTimeout(() => onClose(reviewed), 300)
  }

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden"
      style={{
        background: 'rgba(4, 10, 18, 0.98)',
        opacity:    exiting ? 0 : visible ? 1 : 0,
        transition: 'opacity 0.3s ease',
      }}
    >
      {/* Background heat glow at high streaks */}
      {streak >= 7 && (
        <div className="absolute inset-0 pointer-events-none" style={{
          background: `radial-gradient(ellipse at 50% 50%, rgba(220,38,38,${Math.min(0.08, 0.01 * streak)}) 0%, transparent 65%)`,
        }} />
      )}

      {/* Flame columns on both sides */}
      <FlameColumn side="left"  tier={tier} streak={streak} />
      <FlameColumn side="right" tier={tier} streak={streak} />

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4 pb-2">
        <div>
          <p className="text-amber-200/40 text-[10px] font-bold tracking-widest uppercase">Vocabulary</p>
          <p className="text-amber-100/70 text-sm font-bold" style={{ fontFamily: 'Georgia, serif' }}>{chapterTitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold"
            style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.2)' }}>
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            +{xpSoFar} XP
          </div>
          <p className="text-white/30 text-xs font-bold tabular-nums">{mastered}/{initialTotal}</p>
          <button onClick={closeNow} className="text-white/25 hover:text-white/60 transition-colors text-xl leading-none">×</button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="absolute top-[60px] left-0 right-0 h-0.5" style={{ background: 'rgba(255,255,255,0.05)' }}>
        <div className="h-full transition-all duration-300" style={{
          width: `${(mastered / initialTotal) * 100}%`,
          background: streak >= 7 ? '#ef4444' : streak >= 4 ? '#f97316' : '#fbbf24',
        }} />
      </div>

      {/* Card — always centered */}
      <div className="w-full max-w-xs px-4 flex flex-col gap-4">

        {/* Direction */}
        <p className="text-center text-[10px] font-bold tracking-widest uppercase"
          style={{ color: card?.direction === 'pt-en' ? '#60a5fa' : '#34d399' }}>
          {card?.direction === 'pt-en' ? 'Portuguese → English' : 'English → Portuguese'}
        </p>

        {/* Prompt box */}
        <div className="rounded-2xl flex items-center justify-center py-7 px-5" style={{
          background: card?.direction === 'pt-en'
            ? 'linear-gradient(135deg, #1a3a5c 0%, #0d2035 100%)'
            : 'linear-gradient(135deg, #0d2518 0%, #071a10 100%)',
          border: '1px solid rgba(255,255,255,0.07)',
          boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
          minHeight: 88,
        }}>
          <p className="text-white text-2xl font-bold text-center" style={{ fontFamily: 'Georgia, serif' }}>
            {card?.prompt}
          </p>
        </div>

        {/* Input */}
        <div className="flex flex-col gap-1.5">
          <input
            key={`${queue.length}-${shake}`}
            ref={inputRef}
            type="text"
            value={value}
            onChange={e => { if (result === null) setValue(e.target.value) }}
            placeholder={card?.direction === 'pt-en' ? 'Type in English…' : 'Type in Portuguese…'}
            readOnly={result !== null}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            className="w-full px-4 py-3 rounded-xl text-base font-medium outline-none transition-all duration-200"
            style={{
              background: result === 'correct' ? 'rgba(34,197,94,0.12)' : result === 'wrong' ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.06)',
              border:     result === 'correct' ? '1.5px solid rgba(34,197,94,0.5)' : result === 'wrong' ? '1.5px solid rgba(239,68,68,0.5)' : '1.5px solid rgba(255,255,255,0.1)',
              color:      result === 'correct' ? '#86efac' : result === 'wrong' ? '#fca5a5' : '#f1f5f9',
              animation:  result === 'wrong' ? 'shake 0.35s ease' : undefined,
            }}
          />

          {result === 'wrong' && (
            <p className="text-xs text-center" style={{ color: 'rgba(252,165,165,0.65)' }}>
              Answer: <span className="font-bold text-emerald-400">{card?.answer}</span>
            </p>
          )}
          {result === 'correct' && (
            <p className="text-xs text-center font-bold" style={{ color: 'rgba(134,239,172,0.8)' }}>Correct!</p>
          )}
        </div>

        <p className="text-center text-[11px]" style={{ color: 'rgba(255,255,255,0.18)' }}>
          {result === null ? 'Enter to check' : 'Enter for next →'}
        </p>
      </div>

      <style>{`
        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        @keyframes flameSwayleft {
          from { transform: translateY(-50%) rotate(-6deg) scale(0.95); }
          to   { transform: translateY(-50%) rotate(4deg)  scale(1.05); }
        }
        @keyframes flameSwawright {
          from { transform: translateY(-50%) rotate(6deg)  scale(1.05); }
          to   { transform: translateY(-50%) rotate(-4deg) scale(0.95); }
        }
      `}</style>
    </div>
  )
}
