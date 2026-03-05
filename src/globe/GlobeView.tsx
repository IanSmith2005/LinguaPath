import type { GlobeViewProps } from './IGlobeView'

/**
 * Stub: 3D WebGL globe (future implementation).
 * Swap ACTIVE_GLOBE in GlobeRenderer.tsx to activate once implemented.
 * Suggested library: react-globe.gl (wraps Three.js + globe.gl)
 */
export function GlobeView({ chapterNodes, activeChapterId }: GlobeViewProps) {
  const activeNode = chapterNodes.find((n) => n.chapter.id === activeChapterId)
  return (
    <div className="w-full h-full bg-[#050d1a] flex flex-col items-center justify-center gap-4 text-white/40">
      <span className="text-5xl">🌍</span>
      <p className="text-sm font-bold uppercase tracking-widest">3D Globe — Coming Soon</p>
      {activeNode && (
        <p className="text-xs">{activeNode.chapter.location.label}</p>
      )}
    </div>
  )
}
