import { useParams } from 'react-router-dom'
import type { LanguageConfig } from '../types/language'
import { getLanguage, isLanguageSupported } from '../languages/registry'

interface UseLanguageReturn {
  langCode: string
  languageConfig: LanguageConfig | null
  isValid: boolean
}

export function useLanguage(): UseLanguageReturn {
  const { lang = 'pt' } = useParams<{ lang: string }>()
  const valid = isLanguageSupported(lang)
  const config = valid ? (getLanguage(lang) ?? null) : null

  return { langCode: lang, languageConfig: config, isValid: valid }
}
