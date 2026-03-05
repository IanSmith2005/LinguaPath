import type { LevelNode } from './level'

export interface ChapterLocation {
  lat: number
  lng: number
  label: string
}

export interface Chapter {
  id: string
  order: number
  act: number
  actTitle: string
  actLevel: string   // "A1 Beginner" | "A2 Elementary" | "B1 Intermediate" | "B2 Upper-Intermediate" | "C1" | "C1+ Mastery"
  flag: string       // country flag emoji
  title: string
  description: string
  icon: string
  colorClass: string
  location: ChapterLocation
  levelIds: string[]
}

export type ChapterState = 'locked' | 'available' | 'completed'

export interface ChapterNode {
  chapter: Chapter
  state: ChapterState
  completedLevels: number
  totalLevels: number
  levels: LevelNode[]
}
