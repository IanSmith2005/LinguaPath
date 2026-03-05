export function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function todayString(): string {
  return toDateString(new Date())
}

export function isToday(dateStr: string): boolean {
  return dateStr === todayString()
}

export function isYesterday(dateStr: string): boolean {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return dateStr === toDateString(yesterday)
}
