import type { LevelNode as LevelNodeType } from '../../types/level'
import { cn } from '../../utils/cn'

interface LevelNodeProps {
  node: LevelNodeType
  onClick: () => void
}

// Map the JSON colorClass values to Tailwind-safe inline style colors.
// Tailwind JIT cannot scan JSON files, so dynamic class names from JSON
// won't be generated. We use inline styles for the node colors instead.
const COLOR_MAP: Record<string, { bg: string; shadow: string; text: string }> = {
  'bg-green-500':  { bg: '#22c55e', shadow: '#16a34a', text: '#fff' },
  'bg-blue-500':   { bg: '#3b82f6', shadow: '#1d4ed8', text: '#fff' },
  'bg-purple-500': { bg: '#a855f7', shadow: '#7e22ce', text: '#fff' },
  'bg-orange-500': { bg: '#f97316', shadow: '#c2410c', text: '#fff' },
  'bg-teal-500':   { bg: '#14b8a6', shadow: '#0f766e', text: '#fff' },
  'bg-pink-500':   { bg: '#ec4899', shadow: '#be185d', text: '#fff' },
  'bg-yellow-500': { bg: '#eab308', shadow: '#a16207', text: '#fff' },
  'bg-red-500':    { bg: '#ef4444', shadow: '#b91c1c', text: '#fff' },
}

function getColor(colorClass: string) {
  return COLOR_MAP[colorClass] ?? { bg: '#6b7280', shadow: '#374151', text: '#fff' }
}

function LockIcon() {
  return (
    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

export function LevelNode({ node, onClick }: LevelNodeProps) {
  const { level, state } = node
  const isLocked = state === 'locked'
  const isCompleted = state === 'completed'
  const isAvailable = state === 'available'
  const color = getColor(level.colorClass)

  return (
    <div className="flex flex-col items-center gap-2.5">

      {/* Node button with depth shadow */}
      <div className="relative" style={{ width: 72, height: 72 }}>
        {/* Depth shadow — rendered FIRST so it sits behind the button visually */}
        {!isLocked && (
          <div
            className="absolute inset-0 rounded-full"
            style={{
              backgroundColor: isCompleted ? '#15803d' : color.shadow,
              transform: 'translateY(5px)',
              zIndex: 0,
            }}
          />
        )}
        {isLocked && (
          <div
            className="absolute inset-0 rounded-full bg-gray-400"
            style={{ transform: 'translateY(5px)', zIndex: 0 }}
          />
        )}

        {/* Main button — z-index 1 to sit above shadow */}
        <button
          onClick={isLocked ? undefined : onClick}
          disabled={isLocked}
          aria-label={`${level.title} — ${state}`}
          className={cn(
            'absolute inset-0 rounded-full flex items-center justify-center font-bold',
            'transition-transform duration-150 select-none',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2',
            isLocked
              ? 'cursor-not-allowed'
              : 'cursor-pointer hover:brightness-110 active:translate-y-1',
            isAvailable && 'animate-bounce shadow-lg',
          )}
          style={{
            zIndex: 1,
            backgroundColor: isLocked ? '#d1d5db' : isCompleted ? '#22c55e' : color.bg,
            color: isLocked ? '#9ca3af' : color.text,
            animationDuration: isAvailable ? '1.4s' : undefined,
          }}
        >
          {/* Subtle top highlight */}
          {!isLocked && (
            <span
              className="absolute rounded-full pointer-events-none"
              style={{
                top: 8, left: '50%', transform: 'translateX(-50%)',
                width: 32, height: 12,
                background: 'rgba(255,255,255,0.22)',
                filter: 'blur(3px)',
              }}
            />
          )}

          {isLocked && <LockIcon />}
          {isCompleted && <StarIcon />}
          {isAvailable && <span className="text-3xl leading-none">{level.icon}</span>}
        </button>
      </div>

      {/* START badge — only for available */}
      {isAvailable && (
        <button
          onClick={onClick}
          tabIndex={-1}
          aria-hidden="true"
          className="px-5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition-all duration-150 hover:brightness-110 active:scale-95"
          style={{ backgroundColor: color.bg }}
        >
          Start
        </button>
      )}

      {/* Level label — locked and completed */}
      {!isAvailable && (
        <p className={cn(
          'text-xs font-bold leading-tight text-center',
          isLocked ? 'text-gray-400' : 'text-gray-600'
        )}
          style={{ maxWidth: 80 }}
        >
          {level.title}
        </p>
      )}
    </div>
  )
}
