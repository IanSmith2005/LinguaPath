// This file is the single place to register a new language.
// Steps to add a language:
//   1. Create src/data/{code}/ with meta.json, levels.json, exercises/
//   2. Create src/languages/{code}/index.ts with a LanguageConfig
//   3. Import and call registerLanguage() below

import { registerLanguage } from './registry'
import { portugueseConfig } from './pt'

registerLanguage(portugueseConfig)

// Future:
// import { spanishConfig } from './es'
// registerLanguage(spanishConfig)
