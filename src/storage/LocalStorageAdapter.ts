import type { IStorageAdapter } from './IStorageAdapter'
import type { UserProgress, LanguageProgress, LevelProgress, StreakRecord } from '../types/progress'

const DEFAULT_STREAK: StreakRecord = {
  lastCompletedDate: null,
  currentStreak: 0,
  longestStreak: 0,
}

function defaultProgress(userId: string): UserProgress {
  return {
    userId,
    activeLanguage: 'pt',
    languages: {},
    streak: { ...DEFAULT_STREAK },
  }
}

function defaultLanguageProgress(languageCode: string): LanguageProgress {
  return { languageCode, levels: {}, reviewQueue: [] }
}

class LocalStorageAdapter implements IStorageAdapter {
  private key(userId: string): string {
    return `lpa:progress:${userId}`
  }

  async loadProgress(userId: string): Promise<UserProgress | null> {
    const raw = localStorage.getItem(this.key(userId))
    if (!raw) return null
    try {
      return JSON.parse(raw) as UserProgress
    } catch {
      return null
    }
  }

  async saveProgress(progress: UserProgress): Promise<void> {
    localStorage.setItem(this.key(progress.userId), JSON.stringify(progress))
  }

  async loadLevelProgress(
    userId: string,
    languageCode: string,
    levelId: string
  ): Promise<LevelProgress | null> {
    const progress = await this.loadProgress(userId)
    return progress?.languages[languageCode]?.levels[levelId] ?? null
  }

  async saveLevelProgress(
    userId: string,
    languageCode: string,
    levelProgress: LevelProgress
  ): Promise<void> {
    const progress = (await this.loadProgress(userId)) ?? defaultProgress(userId)
    if (!progress.languages[languageCode]) {
      progress.languages[languageCode] = defaultLanguageProgress(languageCode)
    }
    progress.languages[languageCode].levels[levelProgress.levelId] = levelProgress
    await this.saveProgress(progress)
  }

  async clearAll(): Promise<void> {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('lpa:'))
      .forEach((k) => localStorage.removeItem(k))
  }
}

export const localStorageAdapter = new LocalStorageAdapter()
