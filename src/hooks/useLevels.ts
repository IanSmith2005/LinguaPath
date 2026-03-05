import { useState, useEffect } from 'react'
import type { Level } from '../types/level'
import { getLanguage } from '../languages/registry'

interface UseLevelsReturn {
  levels: Level[]
  isLoading: boolean
  error: string | null
}

export function useLevels(languageCode: string): UseLevelsReturn {
  const [levels, setLevels] = useState<Level[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsLoading(true)
    setError(null)

    const config = getLanguage(languageCode)
    if (!config) {
      setError(`Language '${languageCode}' is not registered.`)
      setIsLoading(false)
      return
    }

    config
      .loadLevels()
      .then((loaded) => {
        setLevels(loaded)
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        setError(String(err))
        setIsLoading(false)
      })
  }, [languageCode])

  return { levels, isLoading, error }
}
