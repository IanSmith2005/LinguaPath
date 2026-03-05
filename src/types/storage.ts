import type { UserProgress, LevelProgress } from './progress'

export interface IStorageAdapter {
  loadProgress(userId: string): Promise<UserProgress | null>
  saveProgress(progress: UserProgress): Promise<void>
  loadLevelProgress(
    userId: string,
    languageCode: string,
    levelId: string
  ): Promise<LevelProgress | null>
  saveLevelProgress(
    userId: string,
    languageCode: string,
    levelProgress: LevelProgress
  ): Promise<void>
  clearAll(): Promise<void>
}
