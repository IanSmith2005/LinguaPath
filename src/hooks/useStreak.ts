import { useMemo } from 'react'
import type { UserProgress } from '../types/progress'
import { isStreakActive } from '../services/streakService'

interface UseStreakReturn {
  currentStreak: number
  longestStreak: number
  streakActive: boolean
}

export function useStreak(progress: UserProgress | null): UseStreakReturn {
  return useMemo(() => {
    if (!progress) {
      return { currentStreak: 0, longestStreak: 0, streakActive: false }
    }
    const { streak } = progress
    return {
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      streakActive: isStreakActive(streak),
    }
  }, [progress])
}
