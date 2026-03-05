import type { Exercise } from '../../types/exercise'

// Vite requires statically-analyzable import paths.
// We import all exercise files here and map them by level ID.
import level001 from '../../data/pt/exercises/level-001.json'
import level002 from '../../data/pt/exercises/level-002.json'
import level003 from '../../data/pt/exercises/level-003.json'
import level004 from '../../data/pt/exercises/level-004.json'
import level005 from '../../data/pt/exercises/level-005.json'
import level006 from '../../data/pt/exercises/level-006.json'
import level007 from '../../data/pt/exercises/level-007.json'
import level008 from '../../data/pt/exercises/level-008.json'
import level009 from '../../data/pt/exercises/level-009.json'
import level010 from '../../data/pt/exercises/level-010.json'
import level011 from '../../data/pt/exercises/level-011.json'
import level012 from '../../data/pt/exercises/level-012.json'
import level013 from '../../data/pt/exercises/level-013.json'
import level014 from '../../data/pt/exercises/level-014.json'
import level015 from '../../data/pt/exercises/level-015.json'
import level016 from '../../data/pt/exercises/level-016.json'

const exerciseMap: Record<string, Exercise[]> = {
  'pt-001': level001 as Exercise[],
  'pt-002': level002 as Exercise[],
  'pt-003': level003 as Exercise[],
  'pt-004': level004 as Exercise[],
  'pt-005': level005 as Exercise[],
  'pt-006': level006 as Exercise[],
  'pt-007': level007 as Exercise[],
  'pt-008': level008 as Exercise[],
  'pt-009': level009 as Exercise[],
  'pt-010': level010 as Exercise[],
  'pt-011': level011 as Exercise[],
  'pt-012': level012 as Exercise[],
  'pt-013': level013 as Exercise[],
  'pt-014': level014 as Exercise[],
  'pt-015': level015 as Exercise[],
  'pt-016': level016 as Exercise[],
}

export function getExercisesForLevel(levelId: string): Exercise[] {
  return exerciseMap[levelId] ?? []
}
