import type { ChapterNode } from '../../types/chapter'
import type { LevelNode } from '../../types/level'
import { cn } from '../../utils/cn'
import { PassportStamp } from '../ui/PassportStamp'

// ─── Color map ────────────────────────────────────────────────────────────────
const COLOR_MAP: Record<string, string> = {
  'bg-green-500':  '#22c55e',
  'bg-blue-500':   '#3b82f6',
  'bg-teal-500':   '#14b8a6',
  'bg-orange-500': '#f97316',
  'bg-purple-500': '#a855f7',
  'bg-pink-500':   '#ec4899',
  'bg-yellow-500': '#eab308',
  'bg-red-500':    '#ef4444',
}
function getColor(colorClass: string) {
  return COLOR_MAP[colorClass] ?? '#9c7a55'
}

// Subtle card tilts — straighten when open
const CARD_ROTATIONS = [-1.2, 1.0, -0.8, 1.4, -0.6]

// ─── Lesson row (travel itinerary style) ─────────────────────────────────────
function LessonRow({ node, onClick }: { node: LevelNode; onClick: () => void }) {
  const { level, state } = node
  const isLocked = state === 'locked'
  const isCompleted = state === 'completed'

  return (
    <button
      onClick={isLocked ? undefined : onClick}
      disabled={isLocked}
      className={cn(
        'w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors',
        isLocked ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#f0e2c0] cursor-pointer',
      )}
    >
      {/* Dotted connector line on left */}
      <div className="flex flex-col items-center shrink-0" style={{ width: 16 }}>
        <div
          className="w-3 h-3 rounded-full border-2 shrink-0"
          style={isCompleted
            ? { background: '#2d6a4f', borderColor: '#2d6a4f' }
            : isLocked
              ? { background: 'transparent', borderColor: '#c4a878' }
              : { background: '#e8823a', borderColor: '#e8823a' }
          }
        />
      </div>

      <span className="text-base shrink-0">{level.icon}</span>
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm font-semibold truncate leading-tight', isLocked ? 'text-[#c4a878]' : 'text-[#3d2b1a]')}>
          {level.title}
        </p>
        <p className="text-[11px] truncate" style={{ color: '#9c7a55' }}>{level.description}</p>
      </div>
      {isCompleted && <span className="text-xs shrink-0">✅</span>}
    </button>
  )
}

// ─── Polaroid-inspired chapter card ──────────────────────────────────────────
function ChapterItem({
  node,
  index,
  isOpen,
  isActive,
  onHeaderClick,
  onMapSelect,
  onLessonClick,
}: {
  node: ChapterNode
  index: number
  isOpen: boolean
  isActive: boolean
  onHeaderClick: () => void
  onMapSelect: () => void
  onLessonClick: (levelId: string) => void
}) {
  const { chapter, state, completedLevels, totalLevels } = node
  const isLocked = state === 'locked'
  const isCompleted = state === 'completed'
  const color = getColor(chapter.colorClass)
  const rotation = CARD_ROTATIONS[index % CARD_ROTATIONS.length]

  return (
    <div className="px-4 pt-4 pb-1">
      {/* ── Polaroid card wrapper (rotates when collapsed) ── */}
      <div
        className="relative"
        style={{
          transform: isOpen ? 'rotate(0deg)' : `rotate(${rotation}deg)`,
          transition: 'transform 0.3s ease',
          transformOrigin: 'center bottom',
        }}
      >
        {/* Main card */}
        <button
          onClick={isLocked ? onMapSelect : onHeaderClick}
          className={cn(
            'w-full text-left rounded-xl overflow-hidden transition-shadow duration-200 cursor-pointer',
          )}
          style={{
            background: '#fff',
            boxShadow: isOpen
              ? `0 8px 24px rgba(100, 70, 20, 0.22), 0 0 0 2px ${isActive && !isLocked ? color : 'transparent'}`
              : '0 3px 10px rgba(100, 70, 20, 0.14)',
          }}
        >
          {/* Photo strip */}
          <div className="flex">
            {/* Left photo area */}
            <div
              className="w-14 shrink-0 flex items-center justify-center py-4"
              style={{
                background: isLocked ? '#e5e7eb' : isCompleted ? '#2d6a4f' : color,
                opacity: isLocked ? 0.6 : 1,
              }}
            >
              <span className="text-2xl">{isLocked ? '🔒' : chapter.icon}</span>
            </div>

            {/* Caption area */}
            <div className="flex-1 px-3 pt-2.5 pb-2 min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-sm leading-none">{chapter.flag}</span>
                <p
                  className="text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: '#9c7a55', fontFamily: 'Georgia, serif' }}
                >
                  Ch.{chapter.order}
                </p>
              </div>
              <p
                className="text-sm font-bold leading-tight truncate"
                style={{ color: isLocked ? '#9c7a55' : '#2d1b0e' }}
              >
                {chapter.title}
              </p>
              <p className="text-[11px] truncate mt-0.5" style={{ color: '#9c7a55' }}>
                📍 {chapter.location.label}
              </p>

              {/* Progress bar */}
              {!isLocked && totalLevels > 0 && (
                <div className="mt-1.5">
                  <div className="h-1 rounded-full" style={{ background: '#e8d5a3' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(completedLevels / totalLevels) * 100}%`,
                        background: isCompleted ? '#2d6a4f' : color,
                      }}
                    />
                  </div>
                  <p className="text-[10px] mt-0.5" style={{ color: '#9c7a55' }}>
                    {completedLevels}/{totalLevels} lessons
                  </p>
                </div>
              )}
            </div>

            {/* Chevron */}
            {!isLocked && (
              <div className="flex items-center pr-2">
                <svg
                  className={cn('w-3.5 h-3.5 transition-transform duration-200', isOpen && 'rotate-180')}
                  style={{ color: '#9c7a55' }}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            )}
          </div>

          {/* Polaroid bottom strip */}
          <div
            className="px-3 py-1.5 flex items-center"
            style={{ background: '#fef9f0', borderTop: '1px solid #f0e2c0' }}
          >
            <p
              className="text-[10px] font-bold uppercase tracking-widest truncate"
              style={{ color: '#c4a878', fontFamily: 'Georgia, serif' }}
            >
              {chapter.location.label}
            </p>
          </div>
        </button>

        {/* Passport stamp overlay for completed chapters */}
        {isCompleted && (
          <div
            className="absolute -top-3 -right-3 pointer-events-none"
            style={{ transform: 'rotate(-18deg)', zIndex: 10 }}
          >
            <PassportStamp
              chapter={chapter}
              completed={true}
              size={60}
              style={{ opacity: 0.88 }}
            />
          </div>
        )}
      </div>

      {/* Lesson list — not rotated, drops straight below the card */}
      {isOpen && !isLocked && (
        <div
          className="mt-1 rounded-b-xl overflow-hidden"
          style={{
            background: '#fef9f0',
            border: '1px solid #e8d5a3',
            borderTop: 'none',
          }}
        >
          {/* Dotted vertical line connecting to lessons */}
          <div
            className="mx-5 border-l-2 border-dashed"
            style={{ borderColor: '#e8d5a3' }}
          />
          {node.levels.length === 0 ? (
            <p className="px-5 py-3 text-xs italic" style={{ color: '#9c7a55' }}>
              No lessons yet — coming soon!
            </p>
          ) : (
            node.levels.map((levelNode) => (
              <LessonRow
                key={levelNode.level.id}
                node={levelNode}
                onClick={() => onLessonClick(levelNode.level.id)}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
interface ChapterSidebarProps {
  chapterNodes: ChapterNode[]
  activeChapterId: string | null
  openChapterId: string | null
  onChapterOpen: (id: string | null) => void
  onChapterSelect: (id: string) => void
  onLessonClick: (levelId: string) => void
}

export function ChapterSidebar({
  chapterNodes,
  activeChapterId,
  openChapterId,
  onChapterOpen,
  onChapterSelect,
  onLessonClick,
}: ChapterSidebarProps) {
  const completedCount = chapterNodes.filter((n) => n.state === 'completed').length

  return (
    <aside
      className="flex flex-col h-full overflow-hidden"
      style={{
        background: '#faf0d7',
        backgroundImage: `
          radial-gradient(circle, rgba(180,140,80,0.06) 1px, transparent 1px)
        `,
        backgroundSize: '18px 18px',
        borderRight: '1px solid #e8d5a3',
      }}
    >
      {/* Sidebar header */}
      <div
        className="px-5 py-4 shrink-0 border-b"
        style={{ borderColor: '#e8d5a3', background: 'rgba(254,249,240,0.7)' }}
      >
        <p
          className="text-[11px] font-bold uppercase tracking-widest"
          style={{ color: '#9c7a55', fontFamily: 'Georgia, serif' }}
        >
          ✈ Learning Journey
        </p>
        <p className="text-xs mt-0.5" style={{ color: '#6b4c2a' }}>
          {completedCount} of {chapterNodes.length} chapters visited
        </p>
      </div>

      {/* Chapter list grouped by Act */}
      <div className="flex-1 overflow-y-auto pb-4">
        {groupByAct(chapterNodes).map((group) => (
          <div key={group.act}>
            {/* Act header */}
            <div className="px-4 pt-5 pb-1">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-px" style={{ background: '#e8d5a3' }} />
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <p
                    className="text-[9px] font-bold uppercase tracking-widest"
                    style={{ color: '#9c7a55', fontFamily: 'Georgia, serif' }}
                  >
                    {ACT_ROMAN[group.act] ?? `Act ${group.act}`}
                  </p>
                  <p
                    className="text-[11px] font-bold leading-tight"
                    style={{ color: '#6b4c2a', fontFamily: 'Georgia, serif' }}
                  >
                    {group.actTitle}
                  </p>
                  <span
                    className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide"
                    style={{ background: '#e8d5a3', color: '#6b4c2a' }}
                  >
                    {group.actLevel}
                  </span>
                </div>
                <div className="flex-1 h-px" style={{ background: '#e8d5a3' }} />
              </div>
            </div>

            {group.nodes.map((node) => (
              <ChapterItem
                key={node.chapter.id}
                node={node}
                index={node.chapter.order - 1}
                isOpen={openChapterId === node.chapter.id}
                isActive={activeChapterId === node.chapter.id}
                onHeaderClick={() => {
                  const isCurrentlyOpen = openChapterId === node.chapter.id
                  onChapterOpen(isCurrentlyOpen ? null : node.chapter.id)
                  onChapterSelect(node.chapter.id)
                }}
                onMapSelect={() => onChapterSelect(node.chapter.id)}
                onLessonClick={onLessonClick}
              />
            ))}
          </div>
        ))}
      </div>
    </aside>
  )
}

// ─── Act grouping helpers ─────────────────────────────────────────────────────
const ACT_ROMAN: Record<number, string> = {
  1: 'Act I', 2: 'Act II', 3: 'Act III', 4: 'Act IV', 5: 'Act V', 6: 'Final Arc',
}

interface ActGroup {
  act: number
  actTitle: string
  actLevel: string
  nodes: ChapterNode[]
}

function groupByAct(nodes: ChapterNode[]): ActGroup[] {
  const map = new Map<number, ActGroup>()
  for (const node of nodes) {
    const { act, actTitle, actLevel } = node.chapter
    if (!map.has(act)) map.set(act, { act, actTitle, actLevel, nodes: [] })
    map.get(act)!.nodes.push(node)
  }
  return Array.from(map.values()).sort((a, b) => a.act - b.act)
}
