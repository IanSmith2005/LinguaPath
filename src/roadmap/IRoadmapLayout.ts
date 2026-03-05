import type { ComponentType } from 'react'
import type { LevelNode } from '../types/level'

export interface RoadmapLayoutProps {
  nodes: LevelNode[]
  onNodeClick: (node: LevelNode) => void
}

export type RoadmapLayoutComponent = ComponentType<RoadmapLayoutProps>
