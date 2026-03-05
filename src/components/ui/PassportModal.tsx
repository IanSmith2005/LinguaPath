import type { ChapterNode } from '../../types/chapter'
import { PassportStamp } from './PassportStamp'

interface PassportModalProps {
  chapterNodes: ChapterNode[]
  langCode: string
  langFlag: string
  langName: string
  currentLevel: number
  onClose: () => void
}

export function PassportModal({
  chapterNodes,
  langFlag,
  langName,
  currentLevel,
  onClose,
}: PassportModalProps) {
  const completedCount = chapterNodes.filter((n) => n.state === 'completed').length

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(30, 15, 5, 0.7)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      {/* Passport book */}
      <div
        className="relative flex rounded-2xl overflow-hidden shadow-2xl"
        style={{ width: 560, height: 360, maxWidth: '95vw' }}
        onClick={(e) => e.stopPropagation()}
      >

        {/* ── Left cover / profile page ── */}
        <div
          className="flex flex-col items-center justify-center gap-3 p-6 shrink-0"
          style={{
            width: 180,
            background: 'linear-gradient(160deg, #1a3d2e 0%, #0d2419 100%)',
            borderRight: '3px solid #b8963e',
          }}
        >
          {/* Gold emblem ring */}
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-3xl"
            style={{ border: '2px solid #b8963e', background: 'rgba(184, 150, 62, 0.15)' }}
          >
            {langFlag}
          </div>
          <div className="text-center">
            <p className="text-[10px] font-bold tracking-widest text-[#b8963e] uppercase">
              Passport
            </p>
            <p className="text-xs font-bold text-white mt-0.5">{langName}</p>
          </div>
          <div
            className="w-full rounded-lg p-2.5 text-center mt-2"
            style={{ background: 'rgba(184, 150, 62, 0.12)', border: '1px solid rgba(184, 150, 62, 0.3)' }}
          >
            <p className="text-[10px] text-[#b8963e] uppercase tracking-wider">Level</p>
            <p className="text-2xl font-extrabold text-white">{currentLevel}</p>
          </div>
          <p className="text-[10px] text-[#b8963e] mt-auto">
            {completedCount} / {chapterNodes.length} stamps
          </p>
        </div>

        {/* ── Right: stamps page ── */}
        <div
          className="flex-1 relative overflow-y-auto p-5"
          style={{
            background: '#fef9f0',
            backgroundImage: `
              repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(180,140,80,0.08) 28px),
              repeating-linear-gradient(90deg, transparent, transparent 27px, rgba(180,140,80,0.08) 28px)
            `,
          }}
        >
          {/* Page header */}
          <p
            className="text-[10px] font-bold tracking-widest uppercase mb-4 text-center"
            style={{ color: '#9c7a55', fontFamily: 'Georgia, serif' }}
          >
            — Stamps Collected —
          </p>

          {/* Stamps grid */}
          <div className="grid grid-cols-3 gap-2 justify-items-center">
            {chapterNodes.map((node, i) => {
              const rotations = [-12, 8, -6, 15, -10]
              const rot = rotations[i % rotations.length]
              return (
                <div
                  key={node.chapter.id}
                  className="flex flex-col items-center gap-1"
                  style={{ transform: `rotate(${rot}deg)` }}
                >
                  <PassportStamp
                    chapter={node.chapter}
                    completed={node.state === 'completed'}
                    size={88}
                  />
                  {node.state !== 'completed' && (
                    <p
                      className="text-[9px] font-bold uppercase tracking-wider"
                      style={{ color: '#c4a878' }}
                    >
                      {node.state === 'locked' ? '🔒 Locked' : 'In progress'}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Binding line decoration */}
          <div
            className="absolute left-0 inset-y-0 w-px"
            style={{ background: 'repeating-linear-gradient(to bottom, #e8d5a3, #e8d5a3 6px, transparent 6px, transparent 12px)' }}
          />
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-colors"
          style={{ background: 'rgba(0,0,0,0.3)' }}
          aria-label="Close passport"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
