import { cn } from '../../utils/cn'

interface ProgressBarProps {
  value: number // 0–100
  label?: string
  className?: string
  color?: string
}

export function ProgressBar({ value, label, className, color = 'bg-green-500' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="flex justify-between text-xs font-medium text-gray-600 mb-1">
          <span>{label}</span>
          <span>{clamped}%</span>
        </div>
      )}
      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', color)}
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  )
}
