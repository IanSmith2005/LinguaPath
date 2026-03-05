import type { Chapter } from '../../types/chapter'

interface PassportStampProps {
  chapter: Chapter
  completed: boolean
  /** Outer diameter in px */
  size?: number
  style?: React.CSSProperties
  className?: string
}

const STAMP_COLORS: Record<string, string> = {
  'bg-green-500':  '#2d6a4f',
  'bg-blue-500':   '#1a5c8a',
  'bg-teal-500':   '#0f766e',
  'bg-orange-500': '#b84d10',
  'bg-purple-500': '#6b21a8',
}

function getStampColor(colorClass: string) {
  return STAMP_COLORS[colorClass] ?? '#b83232'
}

export function PassportStamp({ chapter, completed, size = 96, style, className }: PassportStampProps) {
  const cx = size / 2
  const cy = size / 2
  const outerR = size * 0.46
  const innerR = size * 0.38
  const textR   = size * 0.33
  const color = completed ? getStampColor(chapter.colorClass) : '#9ca3af'
  const opacity = completed ? 1 : 0.35
  const topArcId = `top-arc-${chapter.id}-${size}`

  // Top arc: from left midpoint to right midpoint, sweeping clockwise (through the top)
  const topArcD = `M ${cx - textR},${cy} A ${textR},${textR} 0 0,1 ${cx + textR},${cy}`

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      style={style}
      className={className}
      aria-hidden="true"
    >
      {/* Perforated outer ring */}
      <circle
        cx={cx} cy={cy} r={outerR}
        fill="none"
        stroke={color}
        strokeWidth={size * 0.028}
        strokeDasharray={`${size * 0.04} ${size * 0.03}`}
        opacity={opacity}
      />

      {/* Solid inner ring */}
      <circle
        cx={cx} cy={cy} r={innerR}
        fill={`${color}14`}
        stroke={color}
        strokeWidth={size * 0.012}
        opacity={opacity}
      />

      {/* Top arc text */}
      <defs>
        <path id={topArcId} d={topArcD} />
      </defs>
      <text
        fontSize={size * 0.1}
        fill={color}
        fontWeight="800"
        letterSpacing={size * 0.015}
        fontFamily="Georgia, serif"
        opacity={opacity}
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          {chapter.title.toUpperCase().slice(0, 12)}
        </textPath>
      </text>

      {/* Center icon */}
      <text
        x={cx}
        y={cy + size * 0.04}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size * 0.28}
        opacity={completed ? 1 : 0.2}
      >
        {completed ? chapter.icon : '?'}
      </text>

      {/* Bottom location text */}
      <text
        x={cx}
        y={cy + innerR * 0.72}
        textAnchor="middle"
        fontSize={size * 0.09}
        fill={color}
        fontWeight="700"
        letterSpacing={size * 0.01}
        fontFamily="Georgia, serif"
        opacity={opacity}
      >
        {chapter.location.label.split(',')[0].toUpperCase()}
      </text>
    </svg>
  )
}
