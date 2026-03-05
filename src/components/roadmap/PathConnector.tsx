interface Point {
  x: number
  y: number
}

interface PathConnectorProps {
  from: Point
  to: Point
  completed: boolean
}

export function PathConnector({ from, to, completed }: PathConnectorProps) {
  // Smooth cubic bezier between nodes
  const dx = to.x - from.x
  const cp1x = from.x + dx * 0.4
  const cp1y = from.y + (to.y - from.y) * 0.2
  const cp2x = to.x - dx * 0.4
  const cp2y = from.y + (to.y - from.y) * 0.8
  const d = `M ${from.x} ${from.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${to.x} ${to.y}`

  return (
    <g>
      {/* Base track */}
      <path d={d} fill="none" stroke="#e5e7eb" strokeWidth={7} strokeLinecap="round" />
      {/* Completed fill */}
      {completed && (
        <path d={d} fill="none" stroke="#22c55e" strokeWidth={7} strokeLinecap="round" />
      )}
      {/* Dashes on incomplete */}
      {!completed && (
        <path
          d={d}
          fill="none"
          stroke="#d1d5db"
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray="12 9"
        />
      )}
    </g>
  )
}
