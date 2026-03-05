import type { LanguageConfig, LanguageCode } from '../types/language'

const registry = new Map<LanguageCode, LanguageConfig>()

export function registerLanguage(config: LanguageConfig): void {
  registry.set(config.meta.code, config)
}

export function getLanguage(code: LanguageCode): LanguageConfig | undefined {
  return registry.get(code)
}

export function getAllLanguages(): LanguageConfig[] {
  return Array.from(registry.values())
}

export function isLanguageSupported(code: LanguageCode): boolean {
  return registry.has(code)
}
