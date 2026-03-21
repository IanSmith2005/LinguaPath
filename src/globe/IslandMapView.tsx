import React, { useState, useEffect, useRef } from 'react'
import type { GlobeViewProps } from './IGlobeView'
import type { ChapterNode } from '../types/chapter'
import type { Exercise } from '../types/exercise'
import type { FlashcardCard } from '../types/flashcard'
import { extractVocabCards } from '../utils/vocabExtractor'
import { recordFlashcardReview } from '../services/progressService'
import { getExercisesForLevel as getPtExercises } from '../languages/pt/exercises'
import { FlashcardTrainer } from '../components/flashcard/FlashcardTrainer'

// ── Island definitions — overview map positions ───────────────────────────────
interface IslandDef {
  chapterId:   string
  name:        string
  mapX:        number   // % left in overview
  mapY:        number   // % top in overview
  size:        number   // thumbnail width/height px
  tilt:        number   // CSS rotation deg
  image:       string   // filename inside public/islands/
  detailScale?: number  // multiplier for detail view (default 1)
}

// Book 1 — 5 active chapters, left 65% of map with safe margins
const ISLAND_DEFS: IslandDef[] = [
  { chapterId: 'pt-ch-001', name: 'The Gateway Isle',   mapX: 14, mapY: 55, size: 170, tilt: -3, image: 'PolyIsland_Chapter1.png', detailScale: 1.2  },
  { chapterId: 'pt-ch-002', name: 'Corsair Cove',       mapX: 27, mapY: 32, size: 120, tilt:  4, image: 'PolyIsland_Chapter2.png', detailScale: 0.82 },
  { chapterId: 'pt-ch-003', name: 'Temple of Tongues',  mapX: 40, mapY: 62, size: 162, tilt: -2, image: 'PolyIsland_Chapter3.png', detailScale: 1.0  },
  { chapterId: 'pt-ch-004', name: 'The Taste Isle',     mapX: 53, mapY: 33, size: 150, tilt:  5, image: 'PolyIsland_Chapter4.png', detailScale: 1.0  },
  { chapterId: 'pt-ch-005', name: 'The Coffee Factory', mapX: 65, mapY: 60, size: 158, tilt: -4, image: 'PolyIsland_Chapter5.png', detailScale: 1.0  },
]

// Sea route connections within Book 1
const SEA_ROUTES: [number, number][] = [[0,1],[1,2],[2,3],[3,4]]

// Locked books — rendered as low-poly cloud clusters on the right
interface LockedBookDef {
  bookId:   string
  title:    string
  subtitle: string
  mapX:     number
  mapY:     number
  scale:    number
}

const LOCKED_BOOKS: LockedBookDef[] = [
  { bookId: 'book-2', title: 'Book II',  subtitle: 'Chapters 6–10',  mapX: 74, mapY: 42, scale: 1.0 },
  { bookId: 'book-3', title: 'Book III', subtitle: 'Chapters 11–15', mapX: 86, mapY: 58, scale: 0.85 },
  { bookId: 'book-4', title: 'Book IV',  subtitle: 'Chapters 16–20', mapX: 94, mapY: 38, scale: 0.72 },
]

// ── Chapter opening stories ────────────────────────────────────────────────────
const CHAPTER_STORIES: Record<string, string> = {
  'pt-ch-001': `The landing gear scrapes the cliff. Outside the oval window: jungle, a waterfall, and a runway that ends thirty metres from the sea. A customs officer leans through the door and says something you don't catch. The woman behind you whispers "Ela quer o seu passaporte." You don't know what that means yet. But you will.`,
  'pt-ch-002': `You left the Gateway Isle with a stamped passport and one useful word. The ferry drops you at a cobblestone dock beneath a lighthouse so tall it cuts the clouds. Behind it: a hill of crooked rooftops, a ship's hull turned into a bar, a hot air balloon going nowhere. The innkeeper behind the counter says something and holds out a key. You recognise exactly none of it. You take the key anyway. That's a start.`,
  'pt-ch-003': `You left Corsair Cove knowing how to order, pay, and apologise. The jungle path gives you nothing until it gives you everything: a pyramid through the trees, five carved terraces, a golden summit that catches the morning like a torch. At the base, a fire pit, a dozen languages, travellers from places you've never been. A woman finds your name on a scroll and hands you a wooden key. She says three words. You catch one. Noite. Night. You have until morning to figure out the rest.`,
  'pt-ch-004': `You left the temple knowing how to ask and how to listen. They told you about the Taste Isle on the boat and you didn't believe them. Then the headland clears: a great stone cup rising from the sea, its rim pouring gold into the lagoon below, the whole island smelling of something warm and impossible. A waiter is already on the dock. He hands you a menu the size of a door. "O que deseja?" What do you want. You look at the menu. You look at him. Good question.`,
  'pt-ch-005': `You left the Taste Isle still tasting it. Two islands out, the smoke is already visible. By the time you dock, it's in your coat, your hair, your lungs. The factory runs the entire northern ridge, grinding towers and copper pipes and sacks moving on belts you can hear from the water. The market fills the rest. A merchant reaches you before you reach the dock. She holds up two sacks and says a number for each. You're going to need to know which one she means before you reach into your pocket.`,
}

// Story dot position — placed just before node 0 on each island
const STORY_DOT_POS: Record<string, { px: number; py: number }> = {
  'pt-ch-001': { px: 19, py: 66 },
  'pt-ch-002': { px: 82, py: 88 },
  'pt-ch-003': { px: 74, py: 78 },
  'pt-ch-004': { px: 20, py: 70 },
  'pt-ch-005': { px: 19, py: 66 },
}

// ── Node path layout (16 nodes) ───────────────────────────────────────────────
// TypeWorld-style: winding left↔right from entry (bottom) to summit (top)
// px/py are percentages of the island image container
interface NodePos { px: number; py: number; type: 'normal' | 'exam'; curveDir?: 1 | -1; curveStrength?: number }

// Coordinates placed manually via debug tool on each island PNG
const NODE_PATH_CH1: NodePos[] = [
  { px: 28, py: 55, type: 'normal' },  // 0  Dock entry
  { px: 30, py: 48, type: 'normal' },  // 1
  { px: 39, py: 53, type: 'normal' },  // 2
  { px: 46, py: 59, type: 'normal' },  // 3
  { px: 60, py: 67, type: 'normal' },  // 4
  { px: 55, py: 56, type: 'normal' },  // 5
  { px: 60, py: 46, type: 'normal' },  // 6
  { px: 72, py: 48, type: 'exam'   },  // 7  ★ Checkpoint
  { px: 77, py: 43, type: 'normal' },  // 8
  { px: 69, py: 41, type: 'normal' },  // 9
  { px: 42, py: 34, type: 'normal' },  // 10
  { px: 27, py: 36, type: 'normal' },  // 11
  { px: 33, py: 28, type: 'normal' },  // 12
  { px: 42, py: 23, type: 'normal' },  // 13
  { px: 49, py: 35, type: 'normal' },  // 14
  { px: 59, py: 18, type: 'exam'   },  // 15 ★★ Summit
]

// Chapter 2 — placed via debug tool on PolyIsland_Chapter2.png
const NODE_PATH_CH2: NodePos[] = [
  { px: 72, py: 78, type: 'normal' },  // 0  Entry dock
  { px: 60, py: 73, type: 'normal', curveDir: 1 },  // 1
  { px: 52, py: 81, type: 'normal' },  // 2
  { px: 34, py: 74, type: 'normal' },  // 3
  { px: 36, py: 66, type: 'normal', curveDir: -1, curveStrength: 0.7 },  // 4
  { px: 74, py: 66, type: 'normal', curveDir: -1, curveStrength: 0.7 },  // 5
  { px: 83, py: 54, type: 'normal' },  // 6
  { px: 69, py: 48, type: 'exam'   },  // 7  ★ Checkpoint
  { px: 59, py: 56, type: 'normal' },  // 8
  { px: 38, py: 59, type: 'normal' },  // 9
  { px: 26, py: 54, type: 'normal' },  // 10
  { px: 26, py: 15, type: 'normal' },  // 11
  { px: 38, py: 51, type: 'normal' },  // 12
  { px: 50, py: 49, type: 'normal' },  // 13
  { px: 53, py: 39, type: 'normal' },  // 14
  { px: 57, py: 26, type: 'exam'   },  // 15 ★★ Summit
]

// Chapter 3 — placed via debug tool on PolyIsland_Chapter3.png
const NODE_PATH_CH3: NodePos[] = [
  { px: 66, py: 70, type: 'normal' },  // 0  Entry
  { px: 60, py: 64, type: 'normal' },  // 1
  { px: 61, py: 58, type: 'normal' },  // 2
  { px: 71, py: 59, type: 'normal' },  // 3
  { px: 68, py: 48, type: 'normal' },  // 4
  { px: 65, py: 36, type: 'normal' },  // 5
  { px: 57, py: 25, type: 'normal' },  // 6
  { px: 58, py: 39, type: 'exam'   },  // 7  ★ Checkpoint
  { px: 48, py: 29, type: 'normal' },  // 8
  { px: 51, py: 40, type: 'normal' },  // 9
  { px: 36, py: 37, type: 'normal' },  // 10
  { px: 36, py: 51, type: 'normal' },  // 11
  { px: 43, py: 53, type: 'normal' },  // 12
  { px: 54, py: 58, type: 'normal' },  // 13
  { px: 42, py: 67, type: 'normal' },  // 14
  { px: 38, py: 75, type: 'exam'   },  // 15 ★★ Summit
]

// Chapter 4 — placed via debug tool on PolyIsland_Chapter4.png
const NODE_PATH_CH4: NodePos[] = [
  { px: 28, py: 61, type: 'normal' },  // 0  Entry
  { px: 35, py: 37, type: 'normal' },  // 1
  { px: 42, py: 29, type: 'normal' },  // 2
  { px: 54, py: 35, type: 'normal' },  // 3
  { px: 59, py:  8, type: 'normal' },  // 4
  { px: 63, py: 30, type: 'normal' },  // 5
  { px: 67, py: 38, type: 'normal' },  // 6
  { px: 55, py: 42, type: 'exam'   },  // 7  ★ Checkpoint
  { px: 57, py: 64, type: 'normal' },  // 8
  { px: 68, py: 57, type: 'normal' },  // 9
  { px: 73, py: 63, type: 'normal' },  // 10
  { px: 64, py: 72, type: 'normal' },  // 11
  { px: 58, py: 69, type: 'normal' },  // 12
  { px: 49, py: 55, type: 'normal' },  // 13
  { px: 44, py: 64, type: 'normal' },  // 14
  { px: 39, py: 70, type: 'exam'   },  // 15 ★★ Summit
]

const CHAPTER_NODE_PATHS: Record<string, NodePos[]> = {
  'pt-ch-001': NODE_PATH_CH1,
  'pt-ch-002': NODE_PATH_CH2,
  'pt-ch-003': NODE_PATH_CH3,
  'pt-ch-004': NODE_PATH_CH4,
}

function getNodePath(chapterId: string): NodePos[] {
  return CHAPTER_NODE_PATHS[chapterId] ?? NODE_PATH_CH1
}

// ── SVG cubic bezier — perpendicular bulge alternates L/R for winding feel ────
function curvePath(
  x1: number, y1: number,
  x2: number, y2: number,
  idx: number,
  curveDir?: 1 | -1,
  curveStrength?: number,
): string {
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.sqrt(dx * dx + dy * dy) || 1
  const nx = -dy / len, ny = dx / len          // perpendicular unit
  const dir = curveDir ?? (idx % 2 === 0 ? 1 : -1)
  const bulge = len * 0.28 * dir * (curveStrength ?? 1)
  const cx1 = x1 + dx * 0.35 + nx * bulge
  const cy1 = y1 + dy * 0.35 + ny * bulge
  const cx2 = x1 + dx * 0.65 + nx * bulge
  const cy2 = y1 + dy * 0.65 + ny * bulge
  return `M ${x1} ${y1} C ${cx1} ${cy1} ${cx2} ${cy2} ${x2} ${y2}`
}

// ── Glyph per node state ──────────────────────────────────────────────────────
function NodeDot({
  pos, level, idx, onClick, isUnlocking,
}: {
  pos:         NodePos
  level:       ChapterNode['levels'][number] | undefined
  idx:         number
  onClick:     () => void
  isUnlocking?: boolean
}) {
  const state    = level?.state ?? 'locked'
  const isDone   = state === 'completed'
  const isNext   = state === 'available'
  const isLocked = state === 'locked'
  const isExam   = pos.type === 'exam'

  const r = isNext ? 3.8 : isExam ? 3.2 : 2.6

  return (
    <g
      transform={`translate(${pos.px} ${pos.py})`}
      onClick={(e) => { e.stopPropagation(); if (!isLocked) onClick() }}
      style={{ cursor: isLocked ? 'default' : 'pointer' }}
    >
      {/* Inner g handles pop-in animation at local origin so translate is unaffected */}
      <g style={{ animation: isUnlocking ? 'nodePopIn 0.5s cubic-bezier(0.2,0,0.2,1) 0.75s both' : undefined }}>
      {/* ── NEXT node: full pulsing orange circle ── */}
      {isNext && (
        <>
          <circle r={r + 3} fill="rgba(249,115,22,0.15)" stroke="rgba(249,115,22,0.35)" strokeWidth="0.5">
            <animate attributeName="r"       values={`${r+2};${r+7};${r+2}`} dur="2.2s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.7;0.1;0.7"             dur="2.2s" repeatCount="indefinite"/>
          </circle>
          <circle r={r} fill="#f97316" stroke="#fcd34d" strokeWidth="0.9"/>
          <text textAnchor="middle" dominantBaseline="middle" fontSize={r * 1.1}
            fill="white" style={{ userSelect:'none', pointerEvents:'none', fontWeight:'bold' }}>
            {isExam ? '★' : idx + 1}
          </text>
        </>
      )}

      {/* ── DONE nodes: muted green with tick ── */}
      {isDone && (
        <>
          <circle r={r} fill="rgba(34,197,94,0.55)" stroke="rgba(134,239,172,0.5)" strokeWidth="0.7"/>
          <text textAnchor="middle" dominantBaseline="middle" fontSize={r * 1.0}
            fill="rgba(255,255,255,0.85)" style={{ userSelect:'none', pointerEvents:'none', fontWeight:'bold' }}>
            {isExam ? '★' : '✓'}
          </text>
        </>
      )}

      {/* ── LOCKED nodes: neutral stone fill ── */}
      {isLocked && (
        <circle r={r} fill="rgba(140,120,90,0.3)" stroke="rgba(180,155,110,0.35)" strokeWidth="0.7"/>
      )}
      </g>{/* end animation inner g */}
    </g>
  )
}

// ── Bottled letter story dot ───────────────────────────────────────────────────
function StoryDot({ pos, onClick }: { pos: { px: number; py: number }; onClick: () => void }) {
  return (
    <g transform={`translate(${pos.px} ${pos.py})`} onClick={(e) => { e.stopPropagation(); onClick() }} style={{ cursor: 'pointer' }}>
      <circle r={5.5} fill="rgba(251,191,36,0.15)" stroke="rgba(251,191,36,0.3)" strokeWidth="0.5">
        <animate attributeName="r"       values="4.5;7;4.5"     dur="3s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.8;0.2;0.8"   dur="3s" repeatCount="indefinite"/>
      </circle>
      <circle r={4.2} fill="rgba(180,130,40,0.85)" stroke="rgba(251,211,77,0.9)" strokeWidth="0.8"/>
      <text textAnchor="middle" dominantBaseline="middle" fontSize="4.5" style={{ userSelect: 'none', pointerEvents: 'none' }}>📜</text>
    </g>
  )
}

// ── Bottled letter modal ───────────────────────────────────────────────────────
function StoryModal({ story, chapterTitle, onClose, onBegin }: { story: string; chapterTitle: string; onClose: () => void; onBegin?: () => void }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
    return () => cancelAnimationFrame(id)
  }, [])

  function close() {
    setVisible(false)
    setTimeout(onClose, 300)
  }

  return (
    <div
      onClick={close}
      className="absolute inset-0 z-40 flex items-center justify-center"
      style={{
        background: 'rgba(4,12,24,0.82)',
        backdropFilter: 'blur(4px)',
        transition: 'opacity 0.3s ease',
        opacity: visible ? 1 : 0,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'linear-gradient(160deg, #2a1f0e 0%, #1c1408 60%, #120d05 100%)',
          border: '1px solid rgba(200,160,70,0.35)',
          borderRadius: '6px',
          maxWidth: '480px',
          width: '90%',
          padding: '36px 40px',
          boxShadow: '0 0 60px rgba(180,130,40,0.12), 0 20px 60px rgba(0,0,0,0.6)',
          transform: visible ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.97)',
          transition: 'transform 0.35s cubic-bezier(0.2,0,0.2,1)',
          position: 'relative',
        }}
      >
        {/* Decorative top rule */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <span style={{ color: 'rgba(200,160,70,0.5)', fontSize: '11px', letterSpacing: '3px', textTransform: 'uppercase', fontFamily: 'Georgia, serif' }}>
            ✦ &nbsp; A letter from the sea &nbsp; ✦
          </span>
        </div>

        <h2 style={{
          fontFamily: 'Georgia, serif',
          fontSize: '18px',
          color: 'rgba(251,211,77,0.9)',
          textAlign: 'center',
          marginBottom: '20px',
          fontWeight: 'normal',
          letterSpacing: '0.5px',
        }}>
          {chapterTitle}
        </h2>

        <div style={{
          width: '40px',
          height: '1px',
          background: 'rgba(200,160,70,0.3)',
          margin: '0 auto 24px',
        }}/>

        <p style={{
          fontFamily: 'Georgia, serif',
          fontSize: '15px',
          lineHeight: '1.85',
          color: 'rgba(230,200,150,0.88)',
          textAlign: 'left',
          whiteSpace: 'pre-line',
        }}>
          {story}
        </p>

        <button
          onClick={() => { close(); onBegin?.() }}
          style={{
            display: 'block',
            margin: '28px auto 0',
            padding: '9px 28px',
            background: 'rgba(180,130,40,0.2)',
            border: '1px solid rgba(200,160,70,0.4)',
            borderRadius: '4px',
            color: 'rgba(251,211,77,0.85)',
            fontFamily: 'Georgia, serif',
            fontSize: '13px',
            letterSpacing: '1.5px',
            cursor: 'pointer',
            textTransform: 'uppercase',
          }}
        >
          Begin
        </button>
      </div>
    </div>
  )
}

// ── SVG path + node overlay — sits on top of the island image ─────────────────
function PathOverlay({
  levels, onLessonClick, onChapterSelect, chapterId, nodePath, onStoryClick, newlyAvailableIdx,
}: {
  levels:             ChapterNode['levels']
  onLessonClick?:     (id: string) => void
  onChapterSelect:    (id: string) => void
  chapterId:          string
  nodePath:           NodePos[]
  onStoryClick:       () => void
  newlyAvailableIdx:  number | null
}) {
  const count = Math.min(levels.length, nodePath.length)
  const nodes = nodePath.slice(0, count)
  const storyPos = STORY_DOT_POS[chapterId]

  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 w-full h-full"
      style={{ overflow: 'visible', pointerEvents: 'none' }}
    >
      <defs>
        <style>{`
          @keyframes drawPath {
            from { stroke-dashoffset: 1000; opacity: 0.3; }
            to   { stroke-dashoffset: 0;    opacity: 1;   }
          }
          @keyframes nodePopIn {
            0%   { transform: scale(0);   opacity: 0; }
            60%  { transform: scale(1.5); opacity: 1; }
            80%  { transform: scale(0.85); }
            100% { transform: scale(1);   opacity: 1; }
          }
        `}</style>
      </defs>
      <g style={{ pointerEvents: 'all' }}>
        {/* Path segments */}
        {nodes.slice(0, -1).map((pos, i) => {
          const next       = nodes[i + 1]
          const state      = levels[i]?.state ?? 'locked'
          const isLit      = state === 'completed'
          // segment i connects node i → node i+1, so it "unlocks" when node i+1 becomes available
          const isUnlocking = newlyAvailableIdx === i + 1
          const d = curvePath(pos.px, pos.py, next.px, next.py, i, pos.curveDir, pos.curveStrength)
          return (
            <g key={i} style={{ pointerEvents: 'none' }}>
              <path d={d} fill="none" stroke="rgba(80,50,12,0.18)" strokeWidth="1.4" strokeLinecap="round"/>
              <path
                d={d} fill="none"
                stroke={isLit || isUnlocking ? 'rgba(252,211,77,0.45)' : 'rgba(200,165,100,0.2)'}
                strokeWidth="0.8"
                strokeLinecap="round"
                strokeDasharray={isUnlocking ? '1000' : isLit ? undefined : '2.5 2'}
                style={isUnlocking ? {
                  animation: 'drawPath 0.9s cubic-bezier(0.4,0,0.2,1) forwards',
                } : undefined}
              />
              {(isLit || isUnlocking) && (
                <path d={d} fill="none" stroke="rgba(255,240,120,0.08)" strokeWidth="2.0" strokeLinecap="round"
                  strokeDasharray={isUnlocking ? '1000' : undefined}
                  style={isUnlocking ? { animation: 'drawPath 0.9s cubic-bezier(0.4,0,0.2,1) forwards' } : undefined}
                />
              )}
            </g>
          )
        })}

        {/* Story dot — bottled letter before level 1 */}
        {storyPos && <StoryDot pos={storyPos} onClick={onStoryClick} />}

        {/* Node dots */}
        {nodes.map((pos, i) => (
          <NodeDot
            key={i}
            pos={pos}
            level={levels[i]}
            idx={i}
            isUnlocking={newlyAvailableIdx === i}
            onClick={() => {
              const l = levels[i]
              if (!l) return
              if (onLessonClick) onLessonClick(l.level.id)
              else onChapterSelect(chapterId)
            }}
          />
        ))}
      </g>
    </svg>
  )
}

// ── Island detail view — full-screen floating island with path overlay ─────────
function IslandDetail({
  def, chapterNode, onLessonClick, onChapterSelect, onBack, devMode = false, onToggleDevMode,
  justCompletedLevelId, getExercisesForLevel, onXpEarned,
}: {
  def:                      IslandDef
  chapterNode:              ChapterNode | undefined
  onLessonClick?:           (id: string) => void
  onChapterSelect:          (id: string) => void
  onBack:                   () => void
  devMode?:                 boolean
  onToggleDevMode?:         () => void
  justCompletedLevelId?:    string | null
  getExercisesForLevel?:    (levelId: string) => Promise<Exercise[]>
  onXpEarned?:              () => void
}) {
  const [visible, setVisible]           = useState(false)
  const [storyOpen, setStoryOpen]       = useState(false)
  const [storyRead, setStoryRead]       = useState(() => localStorage.getItem(`lpa:story-read:${def.chapterId}`) === 'true')
  const [newlyAvailableIdx, setNewlyAvailableIdx] = useState<number | null>(null)
  const [debugMode, setDebugMode]       = useState(false)
  const [debugPts, setDebugPts]         = useState<{px:number;py:number}[]>([])
  const [trainerCards, setTrainerCards] = useState<FlashcardCard[] | null>(null)
  const [trainerLoading, setTrainerLoading] = useState(false)
  const containerRef                    = useRef<HTMLDivElement>(null)
  const rawLevels = chapterNode?.levels ?? []

  // Compute the index that needs to animate exactly ONCE on mount.
  // sessionStorage prevents re-firing if the user closes and reopens the island.
  const [pendingUnlockIdx] = useState<number | null>(() => {
    if (!justCompletedLevelId || !chapterNode) return null
    if (sessionStorage.getItem(`lpa:anim-played:${justCompletedLevelId}`)) return null
    const lvls = chapterNode.levels
    const completedIdx = lvls.findIndex(l => l.level.id === justCompletedLevelId)
    const nextIdx = completedIdx + 1
    return (nextIdx > 0 && nextIdx < lvls.length) ? nextIdx : null
  })

  // Track whether the animation has started so we can unhide the node
  const [animationStarted, setAnimationStarted] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
    return () => cancelAnimationFrame(id)
  }, [])

  // Fire the unlock animation once after the island fades in
  useEffect(() => {
    if (pendingUnlockIdx === null) return
    const t = setTimeout(() => {
      sessionStorage.setItem(`lpa:anim-played:${justCompletedLevelId}`, 'true')
      setAnimationStarted(true)
      setNewlyAvailableIdx(pendingUnlockIdx)
      setTimeout(() => setNewlyAvailableIdx(null), 1500)
    }, 700)
    return () => clearTimeout(t)
  }, [pendingUnlockIdx]) // eslint-disable-line react-hooks/exhaustive-deps

  // Build display levels:
  // - story gate on level 0
  // - keep pending-unlock node hidden as 'locked' until animation fires
  const levels = rawLevels.map((l, i) => {
    if (i === 0) {
      if (l.state === 'completed') return l
      if (!storyRead) return { ...l, state: 'locked' as const }
      return { ...l, state: 'available' as const }
    }
    if (!animationStarted && pendingUnlockIdx !== null && i === pendingUnlockIdx) {
      return { ...l, state: 'locked' as const }
    }
    return l
  })
  const done     = levels.filter(l => l.state === 'completed').length
  const nodePath = getNodePath(def.chapterId)

  function handleDebugClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!debugMode || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const px = Math.round((e.clientX - rect.left) / rect.width  * 100)
    const py = Math.round((e.clientY - rect.top)  / rect.height * 100)
    setDebugPts(prev => [...prev, { px, py }])
  }

  async function openTrainer() {
    if (!chapterNode) return
    setTrainerLoading(true)
    const allExercises = (await Promise.all(
      chapterNode.chapter.levelIds.map(id => getPtExercises(id))
    )).flat()
    const cards = extractVocabCards(allExercises)
    setTrainerCards(cards.length > 0 ? cards : null)
    setTrainerLoading(false)
  }

  async function handleTrainerClose(reviewedCount: number) {
    setTrainerCards(null)
    if (reviewedCount > 0) {
      await recordFlashcardReview(reviewedCount)
      onXpEarned?.()
    }
  }

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden select-none"
      style={{ background: 'radial-gradient(ellipse at 50% 65%, #1a3a5c 0%, #091828 55%, #050e18 100%)' }}
    >
      {/* Subtle star-field dots */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.35) 0%, transparent 100%), radial-gradient(1px 1px at 65% 18%, rgba(255,255,255,0.28) 0%, transparent 100%), radial-gradient(1px 1px at 80% 55%, rgba(255,255,255,0.22) 0%, transparent 100%), radial-gradient(1px 1px at 40% 75%, rgba(255,255,255,0.18) 0%, transparent 100%)',
      }}/>

      {/* Back button */}
      <button
        onClick={onBack}
        className="absolute top-4 left-4 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-amber-200/70 hover:text-amber-100 hover:bg-white/5 transition-all text-sm"
        style={{ fontFamily: 'Georgia, serif' }}
      >
        ← Map
      </button>

      {/* Top-right buttons */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
        {/* User / Editor toggle */}
        <button
          onClick={onToggleDevMode}
          title={devMode ? 'Switch to User mode' : 'Switch to Editor mode'}
          className="px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition-colors"
          style={devMode
            ? { background: '#e8823a', color: '#fff' }
            : { background: 'rgba(0,0,0,0.25)', color: 'rgba(255,255,255,0.5)' }}
        >
          {devMode ? '🔓 Editor' : '🔒 User'}
        </button>

        {/* Debug toggle */}
        <button
          onClick={() => { setDebugMode(d => !d); setDebugPts([]) }}
          className="px-3 py-1.5 rounded-full text-xs transition-all"
          style={{
            background: debugMode ? 'rgba(249,115,22,0.3)' : 'rgba(255,255,255,0.07)',
            color: debugMode ? '#fcd34d' : 'rgba(255,255,255,0.4)',
            border: `1px solid ${debugMode ? 'rgba(249,115,22,0.5)' : 'rgba(255,255,255,0.1)'}`,
            fontFamily: 'monospace',
          }}
        >
          {debugMode ? '● DEBUG ON' : 'DEBUG'}
        </button>
      </div>

      {/* Chapter title */}
      <div
        className="absolute top-5 left-1/2 -translate-x-1/2 text-center z-20 pointer-events-none"
        style={{
          transition: 'opacity 0.7s 0.2s, transform 0.7s 0.2s',
          opacity:   visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(-10px)',
        }}
      >
        <div
          className="text-amber-100 font-bold tracking-widest text-base"
          style={{ fontFamily: 'Georgia, serif', textShadow: '0 2px 12px rgba(0,0,0,0.8)' }}
        >
          {(chapterNode?.chapter.title ?? def.name).toUpperCase()}
        </div>
        {chapterNode?.chapter.location.label && (
          <div className="text-amber-300/50 text-xs tracking-widest mt-0.5"
            style={{ fontFamily: 'Georgia, serif' }}>
            {chapterNode.chapter.location.label}
          </div>
        )}
      </div>

      {/* Island container */}
      <div
        ref={containerRef}
        onClick={handleDebugClick}
        style={{
          position:   'relative',
          width:      `calc(min(88vw, 82vh) * ${def.detailScale ?? 1})`,
          height:     `calc(min(88vw, 82vh) * ${def.detailScale ?? 1})`,
          transition: 'opacity 0.5s ease 0.1s, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
          opacity:    visible ? 1 : 0,
          transform:  visible ? 'scale(1)' : 'scale(1.25)',
          animation:  visible ? 'islandFloat 5.5s ease-in-out infinite' : 'none',
          cursor:     debugMode ? 'crosshair' : 'default',
        }}
      >

        {/* Island image */}
        <img
          src={def.image ? `${import.meta.env.BASE_URL}islands/${def.image}` : ''}
          alt={def.name}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain"
          style={{
            filter: 'drop-shadow(0 24px 48px rgba(180,110,20,0.42)) drop-shadow(0 6px 16px rgba(0,0,0,0.65))',
            animation: 'none',
            display: def.image ? undefined : 'none',
          }}
          onError={(e) => {
            (e.target as HTMLImageElement).style.opacity = '0'
          }}
        />

        {/* Path + node overlay (hidden in debug mode) */}
        {!debugMode && (
          <PathOverlay
            levels={levels}
            onLessonClick={onLessonClick}
            onChapterSelect={onChapterSelect}
            chapterId={def.chapterId}
            nodePath={nodePath}
            onStoryClick={() => setStoryOpen(true)}
            newlyAvailableIdx={newlyAvailableIdx}
          />
        )}

        {/* Debug dots overlay */}
        {debugMode && (
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" style={{ overflow:'visible', pointerEvents:'none' }}>
            {debugPts.map((pt, i) => (
              <g key={i} transform={`translate(${pt.px} ${pt.py})`}>
                <circle r={2.2} fill="rgba(249,115,22,0.85)" stroke="white" strokeWidth="0.5"/>
                <text x={3} y={-2} fontSize="4" fill="white" style={{ userSelect:'none' }}>{i}</text>
              </g>
            ))}
          </svg>
        )}
      </div>

      {/* Debug coordinate readout */}
      {debugMode && (
        <div
          className="absolute top-16 left-4 bottom-4 z-30 rounded-lg p-2 font-mono overflow-auto"
          style={{ background: 'rgba(0,0,0,0.75)', color: '#fcd34d', width: '200px', border: '1px solid rgba(249,115,22,0.3)', fontSize: '9px', lineHeight: '1.4' }}
        >
          <div className="mb-1 text-orange-400">Click island to place nodes ({debugPts.length}/16)</div>
          {debugPts.length === 0
            ? <span className="text-white/30">No points yet…</span>
            : debugPts.map((p, i) => (
                <div key={i}>{'  { px: ' + p.px + ', py: ' + p.py + ", type: 'normal' },  // " + i}</div>
              ))
          }
          {debugPts.length > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); setDebugPts([]) }}
              className="mt-2 px-2 py-0.5 rounded text-xs"
              style={{ background: 'rgba(249,115,22,0.2)', color: '#f97316', border: '1px solid rgba(249,115,22,0.4)' }}
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Progress dots row */}
      {!debugMode && levels.length > 0 && (
        <div
          className="absolute bottom-6 flex items-center gap-4 z-20"
          style={{ transition: 'opacity 0.6s 0.45s', opacity: visible ? 1 : 0 }}
        >
          {/* Progress dots */}
          <div className="flex items-center gap-1.5">
            {levels.map((l, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-300"
                style={{
                  width:  l.state === 'available' ? 10 : 7,
                  height: l.state === 'available' ? 10 : 7,
                  background: l.state === 'completed' ? '#34d471'
                    : l.state === 'available' ? '#f97316'
                    : 'rgba(255,255,255,0.15)',
                  boxShadow: l.state === 'available' ? '0 0 6px rgba(249,115,22,0.7)' : undefined,
                }}
              />
            ))}
            <span className="ml-2 text-amber-200/50 text-xs" style={{ fontFamily: 'Georgia, serif' }}>
              {done}/{levels.length}
            </span>
          </div>

          {/* Train flashcards button */}
          {done > 0 && (
            <button
              onClick={openTrainer}
              disabled={trainerLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
              style={{ background: 'rgba(251,191,36,0.15)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.3)' }}
              title="Train vocabulary flashcards for this island"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              {trainerLoading ? 'Loading...' : 'Train'}
            </button>
          )}
        </div>
      )}

      {/* Flashcard trainer overlay */}
      {trainerCards && (
        <FlashcardTrainer
          cards={trainerCards}
          chapterTitle={def.name}
          onClose={handleTrainerClose}
        />
      )}

      {/* Bottled letter modal */}
      {storyOpen && (
        <StoryModal
          story={CHAPTER_STORIES[def.chapterId] ?? ''}
          chapterTitle={def.name}
          onClose={() => setStoryOpen(false)}
          onBegin={() => {
            setStoryOpen(false)
            localStorage.setItem(`lpa:story-read:${def.chapterId}`, 'true')
            setStoryRead(true)
          }}
        />
      )}

      <style>{`
        @keyframes islandFloat {
          0%,100% { transform: translateY(0px) rotate(0deg); }
          30%     { transform: translateY(-9px) rotate(0.3deg); }
          70%     { transform: translateY(-6px) rotate(-0.2deg); }
        }
        @keyframes nodePopIn {
          0%   { transform: scale(0);    opacity: 0; }
          60%  { transform: scale(1.5);  opacity: 1; }
          80%  { transform: scale(0.85); opacity: 1; }
          100% { transform: scale(1);    opacity: 1; }
        }
        @keyframes drawPath {
          from { stroke-dashoffset: 1000; opacity: 0.3; }
          to   { stroke-dashoffset: 0;    opacity: 1;   }
        }
      `}</style>
    </div>
  )
}

// ── Low-poly cloud cluster for a locked book ─────────────────────────────────
function CloudBook({ book }: { book: LockedBookDef }) {
  const w = 180 * book.scale
  const h = 130 * book.scale
  return (
    <div
      className="absolute flex flex-col items-center pointer-events-none select-none"
      style={{ left: `${book.mapX}%`, top: `${book.mapY}%`, transform: 'translate(-50%,-50%)', width: w, height: h }}
    >
      <svg viewBox="0 0 180 130" className="w-full h-full" style={{ overflow: 'visible' }}>
        {/* Shadow base */}
        <ellipse cx="90" cy="116" rx="58" ry="8" fill="rgba(0,0,0,0.18)"/>

        {/* Low-poly cloud — layered angular facets */}
        {/* Bottom layer */}
        <polygon points="18,95 42,68 82,60 120,65 158,78 148,100 32,102" fill="rgba(155,185,220,0.13)" stroke="rgba(200,225,255,0.22)" strokeWidth="0.7"/>
        {/* Mid layer */}
        <polygon points="30,78 52,50 88,38 124,46 150,66 138,84 45,86"   fill="rgba(170,200,232,0.11)" stroke="rgba(210,232,255,0.18)" strokeWidth="0.7"/>
        {/* Upper bumps */}
        <polygon points="48,58 66,30 92,22 115,34 130,54 112,66 62,68"   fill="rgba(182,210,238,0.10)" stroke="rgba(218,238,255,0.16)" strokeWidth="0.6"/>
        <polygon points="28,62 48,36 72,26 80,50 55,70"                   fill="rgba(178,208,235,0.09)" stroke="rgba(215,235,255,0.15)" strokeWidth="0.6"/>
        <polygon points="88,36 108,14 132,20 140,44 118,56 90,54"         fill="rgba(175,206,233,0.09)" stroke="rgba(213,233,253,0.15)" strokeWidth="0.6"/>
        {/* Bright highlight facets */}
        <polygon points="62,30 78,16 96,22 92,38 70,42"                   fill="rgba(230,242,255,0.07)" stroke="rgba(235,248,255,0.20)" strokeWidth="0.5"/>
        <polygon points="100,20 116,10 130,18 126,32 108,36"              fill="rgba(228,240,255,0.06)" stroke="rgba(232,246,255,0.18)" strokeWidth="0.5"/>

        {/* Book label */}
        <text x="90" y="72" textAnchor="middle" fontSize="11"
          fill="rgba(210,230,255,0.55)" style={{ fontFamily: 'Georgia, serif', fontWeight: 'bold' }}>
          {book.title}
        </text>
        <text x="90" y="84" textAnchor="middle" fontSize="7.5"
          fill="rgba(190,215,245,0.38)" style={{ fontFamily: 'Georgia, serif' }}>
          {book.subtitle}
        </text>
        <text x="90" y="97" textAnchor="middle" fontSize="9"
          fill="rgba(190,215,245,0.30)">🔒</text>
      </svg>
    </div>
  )
}

// ── Overview map — ocean with island thumbnails ───────────────────────────────
function IslandOverview({
  chapterNodes, activeChapterId, onIslandClick, zoomingId,
}: {
  chapterNodes:    ChapterNode[]
  activeChapterId: string | null
  onIslandClick:   (id: string) => void
  zoomingId:       string | null
}) {
  const nodeMap = new Map(chapterNodes.map(n => [n.chapter.id, n]))

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at 48% 55%, #12344e 0%, #0a2236 45%, #071520 100%)' }}
    >
      {/* Ocean grid shimmer */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}/>

      {/* SVG sea routes */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
        {SEA_ROUTES.map(([a, b], i) => {
          const da = ISLAND_DEFS[a], db = ISLAND_DEFS[b]
          const mx = (da.mapX + db.mapX) / 2
          const my = (da.mapY + db.mapY) / 2 + (i % 2 === 0 ? 9 : -9)
          const nodeA = nodeMap.get(da.chapterId)
          const isLit = nodeA?.state === 'completed'
          return (
            <path
              key={i}
              d={`M ${da.mapX} ${da.mapY} Q ${mx} ${my} ${db.mapX} ${db.mapY}`}
              fill="none"
              stroke={isLit ? 'rgba(252,211,77,0.38)' : 'rgba(255,255,255,0.08)'}
              strokeWidth="0.5"
              strokeDasharray={isLit ? undefined : '1.8 1.8'}
            />
          )
        })}
      </svg>

      {/* Locked book clouds */}
      {LOCKED_BOOKS.map(book => <CloudBook key={book.bookId} book={book}/>)}

      {/* Island thumbnails */}
      {ISLAND_DEFS.map((def) => {
        const node      = nodeMap.get(def.chapterId)
        const state     = node?.state ?? 'locked'
        const isLocked  = state === 'locked'
        const isActive  = activeChapterId === def.chapterId
        const isDone    = state === 'completed'

        return (
          <div
            key={def.chapterId}
            className={`absolute flex flex-col items-center${!isLocked ? ' island-hoverable' : ''}`}
            style={{
              left:      `${def.mapX}%`,
              top:       `${def.mapY}%`,
              transform: `translate(-50%, -50%) rotate(${def.tilt}deg)`,
              cursor:    isLocked ? 'default' : 'pointer',
              zIndex:    isActive ? 10 : 1,
            }}
            onClick={() => !isLocked && !zoomingId && onIslandClick(def.chapterId)}
          >
            {/* Island image wrapper */}
            <div
              style={{
                width:      def.size,
                height:     def.size,
                position:   'relative',
                transition: 'transform 0.3s cubic-bezier(0.34,1.5,0.64,1), filter 0.3s',
                transform:  isActive ? 'scale(1.1)' : 'scale(1)',
                filter: isLocked
                  ? 'grayscale(100%) brightness(0.04) opacity(0.45) blur(1.5px)'
                  : isActive
                    ? 'drop-shadow(0 0 22px rgba(252,211,77,0.75)) drop-shadow(0 6px 16px rgba(0,0,0,0.5))'
                    : isDone
                      ? 'drop-shadow(0 0 12px rgba(52,212,113,0.4)) drop-shadow(0 6px 16px rgba(0,0,0,0.5))'
                      : 'drop-shadow(0 8px 18px rgba(0,0,0,0.6))',
              }}
            >
              <img
                src={def.image ? `${import.meta.env.BASE_URL}islands/${def.image}` : ''}
                alt={def.name}
                draggable={false}
                className="w-full h-full object-contain"
                style={{ display: def.image ? undefined : 'none' }}
                onError={(e) => {
                  // Fallback SVG blob when image missing
                  const el = e.target as HTMLImageElement
                  el.style.display = 'none'
                  const parent = el.parentElement
                  if (parent && !parent.querySelector('svg.fallback-blob')) {
                    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
                    svg.setAttribute('viewBox', '-100 -100 200 200')
                    svg.setAttribute('class', 'fallback-blob w-full h-full')
                    svg.innerHTML = `
                      <path d="M 5,-75 C 28,-80 62,-62 78,-32 C 92,-5 88,35 65,62 C 42,85 5,90 -28,75 C -60,58 -78,22 -72,-18 C -65,-55 -38,-72 5,-75 Z"
                        fill="${isDone ? '#2d7a4f' : '#b08020'}" opacity="0.9"/>
                    `
                    parent.appendChild(svg)
                  }
                }}
              />
              {isDone && (
                <div
                  className="absolute -top-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ background: '#22c55e', border: '2px solid #86efac', color: 'white', boxShadow: '0 0 8px rgba(34,197,94,0.5)' }}
                >✓</div>
              )}
            </div>

            {/* Island label */}
            <div
              className="mt-2 text-center px-1 pointer-events-none"
              style={{
                color:      isLocked ? 'rgba(255,255,255,0.0)' : '#f5e8b0',
                fontSize:   '11px',
                fontFamily: 'Georgia, serif',
                fontWeight: 'bold',
                textShadow: '0 1px 6px rgba(0,0,0,0.9)',
                letterSpacing: '0.04em',
                transform: `rotate(${-def.tilt}deg)`,
              }}
            >
              {nodeMap.get(def.chapterId)?.chapter.title ?? def.name}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export function IslandMapView({
  chapterNodes,
  activeChapterId,
  onChapterSelect,
  onLessonClick,
  devMode: devModeProp = false,
  onToggleDevMode,
  justCompletedLevelId,
  getExercisesForLevel,
  onXpEarned,
}: GlobeViewProps) {
  const [detailId,   setDetailId]   = useState<string | null>(activeChapterId)
  const [zoomingId,  setZoomingId]  = useState<string | null>(null)
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null)
  const [speedLines, setSpeedLines] = useState(false)

  useEffect(() => {
    if (activeChapterId) setDetailId(activeChapterId)
  }, [activeChapterId])

  function openIsland(id: string) {
    const islandDef = ISLAND_DEFS.find(d => d.chapterId === id)
    if (!islandDef) return
    setZoomOrigin({ x: islandDef.mapX, y: islandDef.mapY })
    setZoomingId(id)
    setSpeedLines(true)
    setTimeout(() => setSpeedLines(false), 350)
    setTimeout(() => {
      setDetailId(id)
      setZoomingId(null)
      setZoomOrigin(null)
      onChapterSelect(id)
    }, 700)
  }

  function closeIsland() {
    setDetailId(null)
    setHidingOverview(false)
  }

  const nodeMap    = new Map(chapterNodes.map(n => [n.chapter.id, n]))
  const def        = detailId ? ISLAND_DEFS.find(d => d.chapterId === detailId) : null
  const activeNode = detailId ? nodeMap.get(detailId) : undefined
  const inDetail   = Boolean(detailId && def)
  const isZooming  = zoomingId !== null
  const isAnimating = isZooming
  // Hide overview when returning from exercise — cleared once the user goes back to the map
  const [hidingOverview, setHidingOverview] = useState(Boolean(justCompletedLevelId))

  const S = 9
  const overviewTransform = isZooming && zoomOrigin
    ? `translate(${S * (50 - zoomOrigin.x)}%, ${S * (50 - zoomOrigin.y)}%) scale(${S})`
    : 'none'

  const overviewTransition = isZooming
    ? 'transform 0.65s cubic-bezier(0.3, 0, 0.85, 1)'
    : 'opacity 0.4s ease'

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Overview */}
      <div
        style={{
          position:        'absolute',
          inset:           0,
          transformOrigin: '50% 50%',
          transform:       overviewTransform,
          transition:      overviewTransition,
          opacity:         inDetail || hidingOverview ? 0 : 1,
          pointerEvents:   inDetail || isZooming || hidingOverview ? 'none' : 'auto',
          willChange:      isAnimating ? 'transform' : 'auto',
        }}
      >
        <IslandOverview
          chapterNodes={chapterNodes}
          activeChapterId={activeChapterId}
          onIslandClick={openIsland}
          zoomingId={zoomingId}
        />
      </div>

      {/* Speed lines — radial burst on click */}
      {speedLines && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 23 }}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {Array.from({ length: 16 }, (_, i) => {
            const angle = (i / 16) * Math.PI * 2
            const x1 = 50 + Math.cos(angle) * 12
            const y1 = 50 + Math.sin(angle) * 12
            const x2 = 50 + Math.cos(angle) * 80
            const y2 = 50 + Math.sin(angle) * 80
            return (
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="rgba(255,255,255,0.12)" strokeWidth="0.6"
                style={{ animation: 'speedLine 0.35s ease-out forwards' }}
              />
            )
          })}
        </svg>
      )}

      {/* Radial tunnel vignette */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 21,
        background: 'radial-gradient(ellipse at center, transparent 15%, rgba(5,14,24,0.7) 55%, rgba(5,14,24,1) 100%)',
        transition: 'opacity 0.4s ease',
        opacity: isZooming ? 1 : 0,
      }}/>

      {/* Dark veil */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 22,
        background: '#091828',
        transition: isZooming ? 'opacity 0.4s ease 0.3s' : 'opacity 0.25s ease',
        opacity: isZooming || inDetail || hidingOverview ? 1 : 0,
      }}/>

      {/* Detail */}
      {def && (
        <div style={{
          position: 'absolute', inset: 0,
          transition: 'opacity 0.4s ease',
          opacity: inDetail ? 1 : 0,
          pointerEvents: inDetail ? 'auto' : 'none',
          zIndex: 30,
        }}>
          <IslandDetail
            key={detailId!}
            def={def}
            chapterNode={activeNode}
            onLessonClick={onLessonClick}
            onChapterSelect={onChapterSelect}
            onBack={closeIsland}
            devMode={devModeProp}
            onToggleDevMode={onToggleDevMode}
            justCompletedLevelId={justCompletedLevelId}
            getExercisesForLevel={getExercisesForLevel}
            onXpEarned={onXpEarned}
          />
        </div>
      )}

      <style>{`
        @keyframes speedLine {
          0%   { opacity: 0; stroke-width: 0.2; }
          30%  { opacity: 1; stroke-width: 0.8; }
          100% { opacity: 0; stroke-width: 0.1; }
        }
        .island-hoverable:hover > div {
          filter: drop-shadow(0 0 28px rgba(252,211,77,0.65)) drop-shadow(0 6px 16px rgba(0,0,0,0.5)) !important;
          transform: scale(1.08) !important;
          transition: transform 0.2s ease, filter 0.2s ease !important;
        }
      `}</style>
    </div>
  )
}
