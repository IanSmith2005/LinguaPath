import type { ReactNode } from 'react'
import { TopNav } from './TopNav'
import { useProgress } from '../../hooks/useProgress'
import { useStreak } from '../../hooks/useStreak'

interface PageShellProps {
  children: ReactNode
  langCode: string
  wide?: boolean
}

export function PageShell({ children, langCode, wide = false }: PageShellProps) {
  const { progress, currentLevel } = useProgress()
  const { currentStreak, streakActive } = useStreak(progress)
  const level = currentLevel(langCode)

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav
        langCode={langCode}
        currentLevel={level}
        streak={currentStreak}
        streakActive={streakActive}
      />
      <main className={`flex-1 ${wide ? 'max-w-3xl' : 'max-w-lg'} w-full mx-auto px-4 py-6`}>
        {children}
      </main>
    </div>
  )
}
