import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { ComposableMap, Geographies, Geography, Marker, Graticule, Line } from 'react-simple-maps'
import type { GlobeViewProps } from './IGlobeView'
import type { ChapterNode } from '../types/chapter'

// Natural Earth 110m TopoJSON — proper country-level paths
const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'

// ISO 3166-1 numeric → chapter IDs  (used for per-country fill colouring)
const STORY_ISO: Record<string, string[]> = {
  '620': ['pt-ch-001', 'pt-ch-002'],   // Portugal
  '724': ['pt-ch-003'],                 // Spain
  '380': ['pt-ch-004'],                 // Italy
  '528': ['pt-ch-005'],                 // Netherlands
  '056': ['pt-ch-006'],                 // Belgium
  '076': ['pt-ch-007', 'pt-ch-008'],   // Brazil
  '840': ['pt-ch-009'],                 // USA
  '250': ['pt-ch-010'],                 // France
  '484': ['pt-ch-011'],                 // Mexico
  '032': ['pt-ch-012'],                 // Argentina
  '504': ['pt-ch-013'],                 // Morocco
  '792': ['pt-ch-014'],                 // Turkey
  '392': ['pt-ch-015'],                 // Japan
  '124': ['pt-ch-016'],                 // Canada
  '036': ['pt-ch-017'],                 // Australia
  '404': ['pt-ch-018'],                 // Kenya
  '276': ['pt-ch-019'],                 // Germany
  '752': ['pt-ch-020'],                 // Sweden
  '784': ['pt-ch-021'],                 // UAE
  '356': ['pt-ch-022'],                 // India
  '710': ['pt-ch-023'],                 // South Africa
  '156': ['pt-ch-024'],                 // China
  '826': ['pt-ch-025'],                 // United Kingdom
  '702': ['pt-ch-026'],                 // Singapore
  '756': ['pt-ch-027'],                 // Switzerland
  '410': ['pt-ch-028'],                 // South Korea
}

const CHAPTER_COLORS: Record<string, string> = {
  'bg-green-500':  '#2d6a4f',
  'bg-blue-500':   '#1a5c8a',
  'bg-teal-500':   '#0f766e',
  'bg-orange-500': '#c47a1e',
  'bg-purple-500': '#7e22ce',
  'bg-yellow-500': '#a07800',
}
function getChapterColor(colorClass: string) {
  return CHAPTER_COLORS[colorClass] ?? '#6b4c2a'
}

// ─── Country fill colours ────────────────────────────────────────────────────
type CountryFillState = 'active' | 'completed' | 'future' | 'context'

function useCountryFills(chapterNodes: ChapterNode[], activeChapterId: string | null) {
  return useMemo(() => {
    const map: Record<string, CountryFillState> = {}
    for (const [iso, ids] of Object.entries(STORY_ISO)) {
      const nodes = ids.map((id) => chapterNodes.find((n) => n.chapter.id === id)).filter(Boolean)
      const hasActive    = nodes.some((n) => n!.chapter.id === activeChapterId)
      const hasCompleted = nodes.some((n) => n!.state === 'completed')
      map[iso] = hasActive ? 'active' : hasCompleted ? 'completed' : 'future'
    }
    return map
  }, [chapterNodes, activeChapterId])
}

const COUNTRY_FILLS: Record<CountryFillState, string> = {
  active:    '#fef0a0',   // warm gold — current location
  completed: '#c4ddb4',   // soft green — visited
  future:    '#d8c898',   // sepia — not yet reached
  context:   '#ddd3b0',   // neutral — non-story country
}
const COUNTRY_STROKE = '#c4a84c'
const COUNTRY_STROKE_WIDTH = 0.3

// ─── Zoom levels ─────────────────────────────────────────────────────────────
type ZoomLevel = 'world' | 'region' | 'country'

const ZOOM_SCALES: Record<ZoomLevel, number> = {
  world:   150,   // 1000/(2π) ≈ 159 fits exactly; 150 gives a safe margin on a 1000×500 SVG
  region:  700,
  country: 3000,
}

// Center to use when snapping to world view — equator, prime meridian
const WORLD_CENTER: [number, number] = [0, 15]

function lerp(a: number, b: number, t: number) { return a + (b - a) * t }
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

// ─── Pin tooltip (HTML overlay, follows cursor) ───────────────────────────────
interface TooltipState { node: ChapterNode; x: number; y: number }

function PinTooltip({ node, x, y }: TooltipState) {
  const isLocked    = node.state === 'locked'
  const isCompleted = node.state === 'completed'
  const stateLabel  = isCompleted ? 'Visited' : isLocked ? 'Locked' : 'Current'
  const stateColor  = isCompleted ? '#2d6a4f' : isLocked ? '#a0a09a' : '#c47a1e'
  const bg          = isLocked ? '#f5f5f2' : '#fef9f0'
  const border      = isLocked ? '#d4d4ce' : '#e8d5a3'
  const titleColor  = isLocked ? '#777770' : '#2d1b0e'
  const locColor    = isLocked ? '#9a9a94' : '#9c7a55'

  return (
    <div
      style={{
        position: 'fixed',
        left: x + 14,
        top: y - 18,
        background: bg,
        border: `1.5px solid ${border}`,
        borderRadius: 7,
        boxShadow: isLocked ? '0 2px 10px rgba(0,0,0,0.12)' : '0 3px 14px rgba(80,50,10,0.28)',
        padding: '6px 10px',
        fontFamily: 'Georgia, serif',
        width: 140,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
        <span style={{ fontSize: 14, lineHeight: 1, opacity: isLocked ? 0.5 : 1 }}>
          {node.chapter.icon}
        </span>
        <span style={{ fontSize: 10, fontWeight: 'bold', color: titleColor, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {node.chapter.title}
        </span>
      </div>
      <div style={{ fontSize: 9, color: locColor, marginBottom: 3 }}>
        📍 {node.chapter.location.label}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 9, fontWeight: 'bold', color: stateColor, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {stateLabel}
        </span>
        <span style={{ fontSize: 9, color: locColor }}>
          {node.totalLevels > 0 ? `${node.completedLevels}/${node.totalLevels}` : '—'}
        </span>
      </div>
    </div>
  )
}

// ─── Compass rose (fixed SVG position) ───────────────────────────────────────
function CompassRose() {
  return (
    <g transform="translate(968, 472)" opacity={0.5}>
      <polygon points="0,-12 2.5,-5 -2.5,-5" fill="#4a3728" />
      <polygon points="0,12 2.5,5 -2.5,5"   fill="#c4a878" />
      <polygon points="12,0 5,2.5 5,-2.5"   fill="#c4a878" />
      <polygon points="-12,0 -5,2.5 -5,-2.5" fill="#c4a878" />
      <circle r="2" fill="#4a3728" />
      <text x="0" y="-14" textAnchor="middle" fontSize="5" fill="#4a3728" fontWeight="bold" fontFamily="Georgia, serif">N</text>
    </g>
  )
}

// ─── Postcard overlay (active chapter) ───────────────────────────────────────
function PostcardCard({ node }: { node: ChapterNode }) {
  const color = node.state === 'completed' ? '#2d6a4f' : getChapterColor(node.chapter.colorClass)
  return (
    <div
      className="absolute bottom-5 left-1/2"
      style={{
        background: '#fef9f0',
        border: '1px solid #e8d5a3',
        borderRadius: 12,
        boxShadow: '0 6px 24px rgba(100, 70, 20, 0.22)',
        minWidth: 240,
        maxWidth: 300,
        transform: 'translateX(-50%) rotate(-1deg)',
        overflow: 'hidden',
        zIndex: 10,
      }}
    >
      <div style={{ height: 6, background: `repeating-linear-gradient(90deg, ${color} 0px, ${color} 10px, #fff 10px, #fff 16px, #c4342a 16px, #c4342a 26px, #fff 26px, #fff 32px)` }} />
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="text-2xl shrink-0">{node.chapter.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-widest truncate" style={{ color: '#9c7a55', fontFamily: 'Georgia, serif' }}>
            📍 {node.chapter.location.label}
          </p>
          <p className="text-sm font-bold leading-tight truncate" style={{ color: '#2d1b0e', fontFamily: 'Georgia, serif' }}>
            {node.chapter.title}
          </p>
        </div>
        <div className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white" style={{ background: color }}>
          {node.state === 'completed' ? 'Visited' : node.state === 'available' ? 'Active' : 'Locked'}
        </div>
      </div>
    </div>
  )
}

// ─── Zoom toggle ─────────────────────────────────────────────────────────────
const ZOOM_BUTTONS: { level: ZoomLevel; label: string }[] = [
  { level: 'world',   label: '🌍  World'  },
  { level: 'region',  label: '🗺️  Region' },
  { level: 'country', label: '🔍  Local'  },
]

function ZoomToggle({ current, onChange }: { current: ZoomLevel; onChange: (l: ZoomLevel) => void }) {
  return (
    <div
      className="absolute top-1/2 -translate-y-1/2 right-4 flex flex-col gap-1 rounded-full px-1 py-1"
      style={{
        background: 'rgba(254,249,240,0.90)',
        border: '1px solid #e8d5a3',
        boxShadow: '0 2px 12px rgba(74,55,40,0.18)',
        backdropFilter: 'blur(4px)',
      }}
    >
      {ZOOM_BUTTONS.map(({ level, label }) => (
        <button
          key={level}
          onClick={() => onChange(level)}
          style={{
            background: current === level ? '#4a3728' : 'transparent',
            color: current === level ? '#fef9f0' : '#6b4c2a',
            border: 'none',
            borderRadius: 20,
            padding: '4px 14px',
            fontFamily: 'Georgia, serif',
            fontSize: 11,
            fontWeight: current === level ? 'bold' : 'normal',
            cursor: 'pointer',
            transition: 'all 0.2s',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// ─── Main map component ───────────────────────────────────────────────────────
export function FlatMapView({ chapterNodes, activeChapterId, onChapterSelect }: GlobeViewProps) {
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('world')
  const [tooltip, setTooltip]     = useState<TooltipState | null>(null)

  const activeNode   = chapterNodes.find((n) => n.chapter.id === activeChapterId) ?? null
  const countryFills = useCountryFills(chapterNodes, activeChapterId)

  const activeLat = activeNode?.chapter.location.lat ?? 20
  const activeLng = activeNode?.chapter.location.lng ?? 0

  // ── Animated projection config ──────────────────────────────────────────────
  const [projCfg, setProjCfg] = useState<{ scale: number; center: [number, number] }>({
    scale: ZOOM_SCALES.world,
    center: [0, 20],
  })
  const projCfgRef = useRef(projCfg)
  const rafRef     = useRef<number | null>(null)

  function cancelAnim() {
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null }
  }

  // Tween from projCfgRef's current state to (toScale, toLng, toLat) over `duration` ms
  function animateTo(toScale: number, toLng: number, toLat: number, duration: number, onDone?: () => void) {
    cancelAnim()
    const { scale: fromScale, center: [fromLng, fromLat] } = projCfgRef.current
    const startTime = performance.now()
    function tick(now: number) {
      const raw = Math.min((now - startTime) / duration, 1)
      const t   = easeInOutCubic(raw)
      const next = {
        scale:  lerp(fromScale, toScale, t),
        center: [lerp(fromLng, toLng, t), lerp(fromLat, toLat, t)] as [number, number],
      }
      projCfgRef.current = next
      setProjCfg(next)
      if (raw < 1) { rafRef.current = requestAnimationFrame(tick) }
      else         { rafRef.current = null; onDone?.() }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  // Google Earth style: zoom out → pan → zoom in
  // How far to zoom out and how long to pan scales with the angular distance between locations.
  function transitionToLocation(toLat: number, toLng: number, finalScale: number) {
    const [fromLng, fromLat] = projCfgRef.current.center

    // Angular distance in degrees (handles longitude wrap-around)
    const dLng = Math.min(Math.abs(toLng - fromLng), 360 - Math.abs(toLng - fromLng))
    const dLat = Math.abs(toLat - fromLat)
    const dist = Math.sqrt(dLng * dLng + dLat * dLat)

    // If nearly in the same spot, just zoom straight in
    if (dist < 5) {
      animateTo(finalScale, toLng, toLat, 500)
      return
    }

    // Normalise 0–1 over a max of ~180°
    const t = Math.min(dist / 180, 1)

    // Mid-zoom scale: region (700) for close, world (160) for far
    const midScale = lerp(ZOOM_SCALES.region, ZOOM_SCALES.world, t)

    // Pan duration: 400ms for close neighbours, 900ms for opposite side of the globe
    const panDuration = Math.round(lerp(400, 900, t))

    animateTo(midScale, fromLng, fromLat, 450, () =>
      animateTo(midScale, toLng, toLat, panDuration, () =>
        animateTo(finalScale, toLng, toLat, 450),
      ),
    )
  }

  // Run transition when activeChapterId changes; snap silently on first render
  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      if (activeChapterId) {
        const snap = { scale: ZOOM_SCALES.world, center: [activeLng, activeLat] as [number, number] }
        projCfgRef.current = snap
        setProjCfg(snap)
      }
      return
    }
    if (activeChapterId) transitionToLocation(activeLat, activeLng, ZOOM_SCALES.country)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapterId])

  // Cancel any in-flight animation on unmount
  useEffect(() => () => cancelAnim(), [])

  // Next chapter in story order — used for the single progression arc
  const nextNode = useMemo(() => {
    if (!activeChapterId) return null
    const sorted = [...chapterNodes].sort((a, b) => a.chapter.order - b.chapter.order)
    const idx = sorted.findIndex((n) => n.chapter.id === activeChapterId)
    return idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null
  }, [chapterNodes, activeChapterId])

  // Clicking a pin notifies parent; transition is driven by the activeChapterId effect above
  const handlePinClick = useCallback((node: ChapterNode) => {
    onChapterSelect(node.chapter.id)
  }, [onChapterSelect])

  const handleMouseEnter = useCallback((node: ChapterNode, e: React.MouseEvent) => {
    setTooltip({ node, x: e.clientX, y: e.clientY })
  }, [])
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (tooltip) setTooltip((t) => t ? { ...t, x: e.clientX, y: e.clientY } : null)
  }, [tooltip])
  const handleMouseLeave = useCallback(() => setTooltip(null), [])

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ background: 'linear-gradient(to bottom, #b8d8e8 0%, #9ec8dc 100%)' }}
    >
      <ComposableMap
        projection="geoEquirectangular"
        projectionConfig={projCfg}
        width={1000}
        height={500}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          {/* Subtle paper grain on land */}
          <filter id="paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" result="noise" />
            <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
            <feBlend in="SourceGraphic" in2="gray" mode="multiply" />
          </filter>
        </defs>

        {/* Graticule grid lines */}
        <Graticule stroke="#8ab4cc" strokeWidth={0.25} />

        {/* Country paths — each individually addressable */}
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const iso    = String(geo.id ?? '')
              const state  = countryFills[iso] ?? 'context'
              const fill   = COUNTRY_FILLS[state]
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  data-country={iso}
                  fill={fill}
                  stroke={COUNTRY_STROKE}
                  strokeWidth={COUNTRY_STROKE_WIDTH}
                  style={{
                    default:  { outline: 'none' },
                    hover:    { outline: 'none', fill: state === 'active' ? '#fef8c0' : state === 'completed' ? '#d4e8c4' : '#e4d4a8' },
                    pressed:  { outline: 'none' },
                  }}
                />
              )
            })
          }
        </Geographies>

        {/* Single dotted progression arc — active chapter → next chapter only */}
        {activeNode && nextNode && (
          <Line
            from={[activeNode.chapter.location.lng, activeNode.chapter.location.lat]}
            to={[nextNode.chapter.location.lng,   nextNode.chapter.location.lat]}
            stroke="#8b6914"
            strokeWidth={1.8}
            strokeDasharray="5 8"
            strokeLinecap="round"
            strokeOpacity={0.7}
          />
        )}

        {/* Chapter pins — all clickable (locked pins focus map without navigating) */}
        {chapterNodes.map((node) => {
          const isActive    = node.chapter.id === activeChapterId
          const isLocked    = node.state === 'locked'
          const isCompleted = node.state === 'completed'
          const color       = isLocked ? '#b8b0a4' : isCompleted ? '#2d6a4f' : getChapterColor(node.chapter.colorClass)
          // Larger radii for visibility and easier clicking
          const r           = isActive ? 5 : 3.5

          return (
            <Marker
              key={node.chapter.id}
              coordinates={[node.chapter.location.lng, node.chapter.location.lat]}
            >
              <g
                onClick={() => handlePinClick(node)}
                onMouseEnter={(e) => handleMouseEnter(node, e)}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={{ cursor: 'pointer' }}
              >
                {/* Pulse ring for active chapter */}
                {isActive && (
                  <circle r={8} fill="none" stroke={color} strokeWidth={1}>
                    <animate attributeName="r"              values="7;14;7"    dur="2.4s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" values="0.7;0;0.7" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                )}
                {/* Transparent hit area — generous for touch/click */}
                <circle r={10} fill="transparent" />
                {/* Pin halo */}
                <circle r={r + 1.8} fill="white" opacity={isLocked ? 0.35 : 0.75} />
                {/* Pin dot */}
                <circle r={r} fill={color} fillOpacity={isLocked ? 0.5 : 1} />
                {/* Inner ring for completed */}
                {isCompleted && <circle r={r - 0.8} fill="none" stroke="white" strokeWidth={0.7} />}
              </g>
            </Marker>
          )
        })}

        {/* Compass rose — fixed in SVG space (not affected by projection changes) */}
        <CompassRose />

        {/* Map watermark */}
        <text
          x={500} y={14}
          textAnchor="middle" fontSize={7}
          fill="#4a3728" opacity={0.22}
          fontFamily="Georgia, serif" letterSpacing={4}
        >
          LINGUA PATH — WORLD JOURNEY
        </text>
      </ComposableMap>

      {/* Zoom toggle — anchored to bottom-centre of the panel */}
      <ZoomToggle current={zoomLevel} onChange={(level) => {
        setZoomLevel(level)
        const [lng, lat] = level === 'world' ? WORLD_CENTER : [activeLng, activeLat]
        animateTo(ZOOM_SCALES[level], lng, lat, 600)
      }} />

      {/* Postcard overlay for active chapter */}
      {activeNode && <PostcardCard node={activeNode} />}

      {/* Tooltip — follows cursor via fixed positioning */}
      {tooltip && <PinTooltip {...tooltip} />}
    </div>
  )
}
