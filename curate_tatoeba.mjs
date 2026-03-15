// curate_tatoeba.mjs
import { readFileSync, writeFileSync } from 'fs'

const review = JSON.parse(readFileSync('tatoeba_review.json', 'utf8'))

// ── Reject rules ──────────────────────────────────────────────────────────────

// EP clitic placement: verb-pronoun with hyphen (includes object clitics -la/-lo)
const EP_CLITIC = /-(?:me|te|se|lhe|nos|vos|la|lo|las|los)\b/

const EP_PATTERNS = [
  /\bTenho de\b/i,
  /\bchamo-me\b/i,
  /\bconhecer-te\b/i,
  /\blhe\b/,
  /\bLhe\b/,
  /\barranjar-me\b/i,
  /\blevantou-se\b/i,
  /\bé que\b/,
]

// Specific bad pairs (wrong translation or nonsense)
const BLOCKLIST_EN = new Set([
  'Have a nice day.',           // "Um bom dia!" is wrong
  'Go for it.',                 // "Vá em frente" — keep only "Go ahead"
  'Good evening.',              // "Boa noite" = good night, not good evening
  'Speak in my behalf.',
  'A day will be and food will be.',
  'Hold your horses!',          // "Vá devagar" is a stretch
  'Beat it.',                   // "Sai daqui" is fine but this is slang
  'Get away!',
  'Go away.',
  'Get outta here!',
  'I must go right away.',      // "Agora tenho de ir" is EP
  'Got to go now.',             // "Tenho de ir agora" is EP
  'A compromise was reached.',  // "Chegou-se a um acordo" is EP clitic
  'I can but wait.',
  'Night came on.',
  'I wonder if we could have the table over there.', // awkward
  'Not choosing is choosing already.',  // too abstract for early levels
])

const FOREIGN_NAMES = /\b(Pekka|Taro|Cyril|Mike)\b/

const MAX_WORDS = 12

// ── Deduplication ─────────────────────────────────────────────────────────────
// Dedupe by PT text (exact) AND by normalised EN text (keep shortest PT)
const seenPT  = new Set()
const seenEN  = new Map()   // normalised EN → shortest PT so far

function normaliseEN(en) {
  return en.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
}

function isRejected(entry) {
  const { en, pt } = entry

  if (BLOCKLIST_EN.has(en))                             return 'blocklist'
  if (seenPT.has(pt))                                   return 'dup_pt'
  if (pt.split(' ').length > MAX_WORDS)                 return 'too_long'
  if (EP_CLITIC.test(pt))                               return 'ep_clitic'
  for (const p of EP_PATTERNS) {
    if (p.test(pt))                                     return 'ep_pattern'
  }
  if (FOREIGN_NAMES.test(en) || FOREIGN_NAMES.test(pt)) return 'foreign_name'

  // Dedupe by EN meaning: if we've seen this EN before, only keep if PT is shorter
  const key = normaliseEN(en)
  if (seenEN.has(key)) {
    const existing = seenEN.get(key)
    if (pt.length >= existing.length)                   return 'dup_en'
    // new PT is shorter — replace the old approval and accept this one
    existing._replaced = true
  }

  return null
}

// ── Curate each level ─────────────────────────────────────────────────────────
const MAX_PER_LEVEL = 5
let totalApproved = 0
let totalRejected = 0

// Reset all approvals first
for (const candidates of Object.values(review)) {
  for (const e of candidates) e.approved = null
}

for (const candidates of Object.values(review)) {
  let approved = 0

  for (const entry of candidates) {
    if (approved >= MAX_PER_LEVEL) {
      entry.approved = false
      totalRejected++
      continue
    }

    const reason = isRejected(entry)
    if (reason) {
      entry.approved = false
      totalRejected++
    } else {
      entry.approved = true
      seenPT.add(entry.pt)
      const key = normaliseEN(entry.en)
      entry._key = key
      seenEN.set(key, entry)
      approved++
      totalApproved++
    }
  }
}

// Apply replacements (shorter PT found later for same EN)
for (const candidates of Object.values(review)) {
  for (const entry of candidates) {
    if (entry._replaced) {
      entry.approved = false
      totalApproved--
      totalRejected++
    }
    delete entry._replaced
    delete entry._key
  }
}

writeFileSync('tatoeba_review.json', JSON.stringify(review, null, 2))
console.log(`\nCuration complete: ${totalApproved} approved, ${totalRejected} rejected`)
console.log(`Now run: node fetch_tatoeba.mjs --generate`)
