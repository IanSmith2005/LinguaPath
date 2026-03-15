// patch_tatoeba.mjs — applies manual quality fixes to tatoeba_review.json
import { readFileSync, writeFileSync } from 'fs'

const review = JSON.parse(readFileSync('tatoeba_review.json', 'utf8'))

// ── 1. PT text fixes (wrong words / EP forms) ─────────────────────────────────
const PT_FIXES = {
  'Quanto custa isto?':                    'Quanto custa isso?',
  'O leite está estragado.':              'O leite está azedo.',
  'Você tem de escolher uma.':            'Você tem que escolher um.',
  'O que é que você tem na bolsa?':       'O que você tem na bolsa?',
  'Bilhete, por favor.':                  'A passagem, por favor.',
}

// ── 2. Sentences to drop entirely (PT text) ───────────────────────────────────
const DROP_PT = new Set([
  // Near-duplicates (keep the better twin)
  'Boa noite.',                            // duplicate of Boa noite!
  'Prazer te conhecer.',                   // duplicate of Prazer em te conhecer.
  'Eu tenho que ir agora.',               // duplicate of Tenho que ir agora.
  '"Eu gosto de viajar." "Eu também."',   // contains duplicate sentence
  'Sem problema.',                         // duplicate of Sem problema!
  // Bad translations / wrong context
  'Vá devagar.',                           // "Pace yourself" ≠ "Vá devagar"
  'O produto é bom.',                      // doesn't fit fresco level
  'Qual é o seu serviço?',               // serviço ≠ job in BP
  // Questionable sentences
  'Qual era o seu nome?',                  // past tense is odd for "what's your name"
  'Grande quanto?',                        // unnatural word order
  'Eu fiquei muito bom em fazer isso.',   // oddly specific
  'A loja não era grande, não é?',        // mismatched tense (era / não é)
])

let fixed = 0
let dropped = 0

for (const candidates of Object.values(review)) {
  for (const entry of candidates) {
    // Apply text fixes
    if (PT_FIXES[entry.pt]) {
      entry.pt = PT_FIXES[entry.pt]
      if (entry.approved) fixed++
    }
    // Drop unwanted sentences
    if (DROP_PT.has(entry.pt) && entry.approved) {
      entry.approved = false
      dropped++
    }
  }
}

writeFileSync('tatoeba_review.json', JSON.stringify(review, null, 2))
console.log(`Patched: ${fixed} translations fixed, ${dropped} sentences dropped`)
console.log(`Now run: node fetch_tatoeba.mjs --generate`)
