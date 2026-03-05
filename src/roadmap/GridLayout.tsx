import type { RoadmapLayoutProps } from './IRoadmapLayout'
import { LevelNode } from '../components/roadmap/LevelNode'

// Stub layout: satisfies IRoadmapLayout, simple CSS grid.
// Swap ACTIVE_LAYOUT in RoadmapRenderer.tsx to use this.
export function GridLayout({ nodes, onNodeClick }: RoadmapLayoutProps) {
  return (
    <div className="grid grid-cols-3 gap-8 py-6 px-4 justify-items-center">
      {nodes.map((node) => (
        <LevelNode
          key={node.level.id}
          node={node}
          onClick={() => onNodeClick(node)}
        />
      ))}
    </div>
  )
}
