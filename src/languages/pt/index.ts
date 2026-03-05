import type { LanguageConfig } from '../../types/language'
import type { Level } from '../../types/level'
import metaJson from '../../data/pt/meta.json'
import { getExercisesForLevel } from './exercises'

export const portugueseConfig: LanguageConfig = {
  meta: {
    code: 'pt',
    name: metaJson.name,
    nativeName: metaJson.nativeName,
    flagEmoji: metaJson.flagEmoji,
    speechLang: metaJson.speechLang,
    totalLevels: metaJson.totalLevels,
  },
  loadLevels: async (): Promise<Level[]> => {
    const { default: levels } = await import('../../data/pt/levels.json')
    return levels as Level[]
  },
  getExercisesForLevel,
}
