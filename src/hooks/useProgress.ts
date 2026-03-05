import { useState, useEffect, useCallback } from 'react'
import type { UserProgress, LanguageProgress } from '../types/progress'
import { loadUserProgress, saveUserProgress } from '../services/progressService'

interface UseProgressReturn {
  progress: UserProgress | null
  isLoading: boolean
  languageProgress: (langCode: string) => LanguageProgress | null
  currentLevel: (langCode: string) => number
  refresh: () => Promise<void>
  updateProgress: (updated: UserProgress) => Promise<void>
}

export function useProgress(): UseProgressReturn {
  const [progress, setProgress] = useState<UserProgress | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    setIsLoading(true)
    const p = await loadUserProgress()
    setProgress(p)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const languageProgress = useCallback(
    (langCode: string): LanguageProgress | null => {
      return progress?.languages[langCode] ?? null
    },
    [progress]
  )

  const currentLevel = useCallback(
    (langCode: string): number => {
      const lang = progress?.languages[langCode]
      if (!lang) return 1
      const completedOrders = Object.values(lang.levels)
        .filter((l) => l.isComplete)
        .length
      return completedOrders + 1
    },
    [progress]
  )

  const updateProgress = useCallback(async (updated: UserProgress) => {
    await saveUserProgress(updated)
    setProgress(updated)
  }, [])

  return {
    progress,
    isLoading,
    languageProgress,
    currentLevel,
    refresh: load,
    updateProgress,
  }
}
