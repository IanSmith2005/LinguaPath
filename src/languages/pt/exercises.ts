import type { Exercise } from '../../types/exercise'

const modules = import.meta.glob('../../data/pt/exercises/*.json')

export async function getExercisesForLevel(levelId: string): Promise<Exercise[]> {
  const num = levelId.replace('pt-', '')
  const key = `../../data/pt/exercises/level-${num}.json`
  const loader = modules[key]
  if (!loader) return []
  const mod = await loader() as { default: Exercise[] }
  return mod.default
}
