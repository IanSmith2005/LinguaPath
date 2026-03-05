import type { StreakRecord } from '../types/progress'
import { toDateString, isToday, isYesterday } from '../utils/dateUtils'

export function recordLevelCompletion(
  record: StreakRecord,
  completedAt: string
): StreakRecord {
  const completedDate = toDateString(new Date(completedAt))

  // Already counted today
  if (record.lastCompletedDate && isToday(record.lastCompletedDate)) {
    return record
  }

  let newStreak: number
  if (record.lastCompletedDate === null) {
    newStreak = 1
  } else if (isToday(completedDate) && isYesterday(record.lastCompletedDate)) {
    newStreak = record.currentStreak + 1
  } else if (isToday(completedDate)) {
    // Gap greater than 1 day
    newStreak = 1
  } else {
    newStreak = record.currentStreak
  }

  return {
    lastCompletedDate: completedDate,
    currentStreak: newStreak,
    longestStreak: Math.max(record.longestStreak, newStreak),
  }
}

export function isStreakActive(record: StreakRecord): boolean {
  if (!record.lastCompletedDate) return false
  return isToday(record.lastCompletedDate) || isYesterday(record.lastCompletedDate)
}
