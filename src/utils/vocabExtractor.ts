import type { Exercise } from '../types/exercise'
import type { FlashcardCard } from '../types/flashcard'

// "What does 'X' mean?" → front=X (Portuguese), back=correct option (English)
const WHAT_DOES_RE = /[Ww]hat does [''](.+?)['']\s*mean\??/

// "How do you say 'X' in Portuguese?" → front=correct answer (PT), back=X (EN)
const HOW_SAY_RE = /[Hh]ow do you say [''](.+?)[''] in Portuguese/

export function extractVocabCards(exercises: Exercise[]): FlashcardCard[] {
  const seen = new Set<string>()
  const cards: FlashcardCard[] = []

  function add(front: string, back: string, id: string) {
    const key = front.toLowerCase().trim()
    if (!key || seen.has(key)) return
    seen.add(key)
    cards.push({ front: front.trim(), back: back.trim(), sourceId: id })
  }

  for (const ex of exercises) {
    if (ex.type === 'multiple-choice' && ex.prompt && ex.options && ex.correctIndex != null) {
      // "What does 'X' mean?" — Portuguese word → English meaning
      const m1 = WHAT_DOES_RE.exec(ex.prompt)
      if (m1) {
        add(m1[1], ex.options[ex.correctIndex], ex.id)
        continue
      }
      // "How do you say 'X' in Portuguese?" — English phrase → Portuguese answer
      const m2 = HOW_SAY_RE.exec(ex.prompt)
      if (m2) {
        add(ex.options[ex.correctIndex], m2[1], ex.id)
        continue
      }
    }
  }

  return cards
}
