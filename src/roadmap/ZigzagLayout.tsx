import type { RoadmapLayoutProps } from './IRoadmapLayout'
import { LevelNode } from '../components/roadmap/LevelNode'
import { PathConnector } from '../components/roadmap/PathConnector'

// Zigzag column positions as fractions of container width
// Pattern: center → right → center → left (repeating)
const COLUMNS = [0.5, 0.78, 0.5, 0.22]
const NODE_RADIUS = 36        // half of the 72px node
const ROW_HEIGHT = 160        // vertical distance between node centers
const PADDING_TOP = 80
const PADDING_BOTTOM = 80
const CONTAINER_WIDTH = 380   // logical SVG width

function getColumnX(index: number): number {
  return CONTAINER_WIDTH * COLUMNS[index % COLUMNS.length]
}

interface NodePosition { x: number; y: number }

export function ZigzagLayout({ nodes, onNodeClick }: RoadmapLayoutProps) {
  const totalHeight = PADDING_TOP + (nodes.length - 1) * ROW_HEIGHT + PADDING_BOTTOM

  const positions: NodePosition[] = nodes.map((_, i) => ({
    x: getColumnX(i),
    y: PADDING_TOP + i * ROW_HEIGHT,
  }))

  return (
    <div
      className="relative w-full select-none"
      style={{ height: totalHeight, maxWidth: CONTAINER_WIDTH, margin: '0 auto' }}
    >
      {/* SVG connector layer — rendered behind nodes */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox={`0 0 ${CONTAINER_WIDTH} ${totalHeight}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {positions.slice(0, -1).map((pos, i) => {
          const next = positions[i + 1]
          const isCompleted = nodes[i].state === 'completed'
          return (
            <PathConnector
              key={`connector-${i}`}
              from={{ x: pos.x, y: pos.y + NODE_RADIUS + 2 }}
              to={{ x: next.x, y: next.y - NODE_RADIUS - 2 }}
              completed={isCompleted}
            />
          )
        })}
      </svg>

      {/* Node layer */}
      {nodes.map((node, i) => {
        const pos = positions[i]
        return (
          <div
            key={node.level.id}
            className="absolute flex justify-center"
            style={{
              left: pos.x,
              top: pos.y,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <LevelNode node={node} onClick={() => onNodeClick(node)} />
          </div>
        )
      })}
    </div>
  )
}
