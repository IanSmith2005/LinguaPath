#!/usr/bin/env node
/**
 * fetch_tatoeba.mjs
 *
 * Two-phase Tatoeba → LinguaPath exercise builder.
 *
 * Phase 1 — fetch & score:
 *   node fetch_tatoeba.mjs --fetch
 *   Downloads Tatoeba data, scores sentences by cumulative vocab overlap,
 *   writes tatoeba_review.json for manual curation.
 *
 * Phase 2 — generate:
 *   node fetch_tatoeba.mjs --generate
 *   Reads tatoeba_review.json, takes only approved:true entries,
 *   writes level-NNN.json exercise files.
 *
 * Requires: Python 3 (for bz2 decompression)
 */

import {
  readFileSync, writeFileSync, mkdirSync, existsSync,
  createWriteStream, createReadStream, readdirSync,
} from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { execSync } from 'child_process'
import https from 'https'
import { createInterface } from 'readline'

const __dirname    = dirname(fileURLToPath(import.meta.url))
const CACHE_DIR    = join(__dirname, '.tatoeba_cache')
const EXERCISE_DIR = join(__dirname, 'src/data/pt/exercises')
const REVIEW_FILE  = join(__dirname, 'tatoeba_review.json')

// ─── Portuguese stopwords ─────────────────────────────────────────────────────
const STOPWORDS = new Set([
  'a','ao','aos','as','com','da','das','de','do','dos','e','em','eu',
  'lhe','lhes','me','meu','minha','na','nas','no','nos','num','numa',
  'o','os','para','pela','pelas','pelo','pelos','por','que','se','seu',
  'sua','suas','seus','te','tu','um','uma','umas','uns','voce','voces',
  'nao','mas','ou','ja','bem','mais','muito','ainda','so','ate','isso',
  'ele','ela','eles','elas','este','esta','esse','essa','aquele','aquela',
  'isto','aqui','ali','la','quando','como','onde','porque','pois','entao',
  'tambem','nem','sim','foi','era','sao','sou','somos','serei','sera',
  'haver','ter','ser','estar','ir','ver','dar','fazer','nos','vos',
])

function tokenize(text) {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOPWORDS.has(w))
}

// ─── Download with redirect + cache + progress ────────────────────────────────
function download(url, dest) {
  return new Promise((resolve, reject) => {
    if (existsSync(dest)) { console.log(`  ✓ cached  ${dest}`); resolve(); return }
    console.log(`  ↓ ${url}`)
    const file = createWriteStream(dest)
    const req  = https.get(url, res => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.destroy()
        download(res.headers.location, dest).then(resolve).catch(reject)
        return
      }
      if (res.statusCode !== 200) {
        file.destroy()
        reject(new Error(`HTTP ${res.statusCode} for ${url}`))
        return
      }
      let bytes = 0
      res.on('data', chunk => {
        bytes += chunk.length
        process.stdout.write(`\r    ${(bytes / 1024 / 1024).toFixed(1)} MB`)
      })
      res.pipe(file)
      file.on('finish', () => { file.close(); process.stdout.write('\n'); resolve() })
    })
    req.on('error', err => { file.destroy(); reject(err) })
  })
}

// ─── bz2 decompression via Python ────────────────────────────────────────────
function decompressBz2(src, dst) {
  if (existsSync(dst)) { console.log(`  ✓ cached  ${dst}`); return }
  console.log(`  Decompressing ${src} ...`)
  const pyPath = join(CACHE_DIR, '_bz2decompress.py')
  writeFileSync(pyPath, [
    'import bz2, sys',
    'src, dst = sys.argv[1], sys.argv[2]',
    'with bz2.open(src, "rb") as fin, open(dst, "wb") as fout:',
    '    while True:',
    '        chunk = fin.read(1 << 16)',
    '        if not chunk: break',
    '        fout.write(chunk)',
  ].join('\n'))
  execSync(`python "${pyPath}" "${src}" "${dst}"`, { stdio: 'inherit' })
}

// ─── Load Tatoeba TSV into Map<id, text> ─────────────────────────────────────
async function loadTsv(filepath, label) {
  process.stdout.write(`  Loading ${label} ... `)
  const map = new Map()
  const rl  = createInterface({ input: createReadStream(filepath), crlfDelay: Infinity })
  for await (const line of rl) {
    const t1 = line.indexOf('\t')
    const t2 = line.indexOf('\t', t1 + 1)
    if (t1 < 0 || t2 < 0) continue
    const id   = line.substring(0, t1)
    const text = line.substring(t2 + 1).trim()
    if (id && text) map.set(id, text)
  }
  console.log(`${map.size.toLocaleString()} sentences`)
  return map
}

// ─── Stream links.csv → enId -> Set<ptId> ────────────────────────────────────
async function loadLinks(filepath, ptIds) {
  process.stdout.write('  Loading links ... ')
  const enToPt = new Map()
  const rl     = createInterface({ input: createReadStream(filepath), crlfDelay: Infinity })
  for await (const line of rl) {
    const tab = line.indexOf('\t')
    if (tab < 0) continue
    const a = line.substring(0, tab)
    const b = line.substring(tab + 1).trim()
    const ptId    = ptIds.has(a) && !ptIds.has(b) ? a : ptIds.has(b) && !ptIds.has(a) ? b : null
    const otherId = ptId === a ? b : ptId === b ? a : null
    if (!ptId) continue
    if (!enToPt.has(otherId)) enToPt.set(otherId, new Set())
    enToPt.get(otherId).add(ptId)
  }
  console.log(`${enToPt.size.toLocaleString()} foreign IDs linked to PT`)
  return enToPt
}

// ─── Extract per-level vocab and build cumulative sets ───────────────────────
function extractVocabByLevel() {
  console.log('\n── Step 1: Extract per-level vocabulary ──────────────────────────')
  const files = readdirSync(EXERCISE_DIR)
    .filter(f => /^level-\d+\.json$/.test(f))
    .sort()

  // perLevel: levelId -> Set of content words introduced at that level
  const perLevel = new Map()

  for (const file of files) {
    const exercises = JSON.parse(readFileSync(join(EXERCISE_DIR, file), 'utf-8'))
    if (!exercises.length) continue
    const levelId = exercises[0].levelId
    const words   = new Set()

    for (const ex of exercises) {
      const texts = []
      if (ex.type === 'flashcard' && ex.word)        texts.push(ex.word)
      if (ex.acceptedAnswers?.length)                 texts.push(ex.acceptedAnswers[0])
      if (ex.type === 'multiple-choice' && ex.prompt) {
        const m = ex.prompt.match(/'([^']+)'/)
        if (m) texts.push(m[1])
      }
      for (const t of texts) tokenize(t).forEach(w => words.add(w))
    }
    perLevel.set(levelId, words)
  }

  // cumulative: levelId -> Set of all words known up to and including that level
  const levelIds   = [...perLevel.keys()]
  const cumulative = new Map()
  let running      = new Set()

  for (const id of levelIds) {
    perLevel.get(id).forEach(w => running.add(w))
    cumulative.set(id, new Set(running))
  }

  console.log(`  ${levelIds.length} levels, ${running.size} total unique content words`)
  return { levelIds, cumulative }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1 — FETCH & SCORE
// ═══════════════════════════════════════════════════════════════════════════════
async function phaseFetch() {
  console.log('\n════════════════════════════════════════')
  console.log('  Phase 1: Fetch & Score')
  console.log('════════════════════════════════════════')

  const { levelIds, cumulative } = extractVocabByLevel()

  // Download
  console.log('\n── Step 2: Download Tatoeba ──────────────────────────────────────')
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR)
  const BASE = 'https://downloads.tatoeba.org/exports/per_language'
  await download(`${BASE}/por/por_sentences.tsv.bz2`, join(CACHE_DIR, 'por.bz2'))
  await download(`${BASE}/eng/eng_sentences.tsv.bz2`, join(CACHE_DIR, 'eng.bz2'))
  await download('https://downloads.tatoeba.org/exports/links.tar.bz2', join(CACHE_DIR, 'links.tar.bz2'))

  // Decompress
  console.log('\n── Step 3: Decompress ────────────────────────────────────────────')
  decompressBz2(join(CACHE_DIR, 'por.bz2'), join(CACHE_DIR, 'por.tsv'))
  decompressBz2(join(CACHE_DIR, 'eng.bz2'), join(CACHE_DIR, 'eng.tsv'))
  if (!existsSync(join(CACHE_DIR, 'links.csv'))) {
    console.log('  Extracting links.tar.bz2 ...')
    const pyExtract = join(CACHE_DIR, '_tarextract.py')
    writeFileSync(pyExtract, [
      'import tarfile, sys',
      'src, dst = sys.argv[1], sys.argv[2]',
      'with tarfile.open(src, "r:bz2") as tar:',
      '    tar.extractall(dst)',
      'print("Extracted.")',
    ].join('\n'))
    execSync(`python "${pyExtract}" "${join(CACHE_DIR, 'links.tar.bz2')}" "${CACHE_DIR}"`, { stdio: 'inherit' })
  } else {
    console.log(`  ✓ cached  ${join(CACHE_DIR, 'links.csv')}`)
  }

  // Load sentences
  console.log('\n── Step 4: Load sentences ────────────────────────────────────────')
  const ptSents = await loadTsv(join(CACHE_DIR, 'por.tsv'), 'PT')
  const ptIds   = new Set(ptSents.keys())
  const enToPt  = await loadLinks(join(CACHE_DIR, 'links.csv'), ptIds)
  const enNeeded = new Set(enToPt.keys())
  const allEn    = await loadTsv(join(CACHE_DIR, 'eng.tsv'), 'EN (all)')
  const enSents  = new Map([...allEn].filter(([id]) => enNeeded.has(id)))
  console.log(`  Kept ${enSents.size.toLocaleString()} EN sentences linked to PT`)

  // Build pairs
  console.log('\n── Step 5: Build pairs ───────────────────────────────────────────')
  const seen  = new Set()
  const pairs = []
  for (const [enId, ptIdSet] of enToPt) {
    const en = enSents.get(enId)
    if (!en) continue
    for (const ptId of ptIdSet) {
      const pt = ptSents.get(ptId)
      if (!pt) continue
      const key = `${en}|||${pt}`
      if (seen.has(key)) continue
      seen.add(key)
      pairs.push({ en, pt })
    }
  }
  console.log(`  ${pairs.length.toLocaleString()} unique EN-PT pairs`)

  // Score: find the earliest level where ALL content words are known
  console.log('\n── Step 6: Score by cumulative vocab ─────────────────────────────')

  // Group candidates by the level they first become fully learnable
  const byLevel = new Map() // levelId -> [{en, pt, score, words}]
  for (const id of levelIds) byLevel.set(id, [])

  let matched = 0
  for (const { en, pt } of pairs) {
    if (pt.length > 80) continue
    const words = tokenize(pt)
    if (words.length < 2 || words.length > 10) continue

    // Find earliest level where all words in this sentence are known
    let assignedLevel = null
    for (const id of levelIds) {
      const cum = cumulative.get(id)
      const unknownCount = words.filter(w => !cum.has(w)).length
      const overlapScore = (words.length - unknownCount) / words.length
      // Require ≥70% overlap (allow 1 unknown word in short sentences)
      if (overlapScore >= 0.70) {
        assignedLevel = id
        break
      }
    }
    if (!assignedLevel) continue

    const cum   = cumulative.get(assignedLevel)
    const score = words.filter(w => cum.has(w)).length / words.length
    byLevel.get(assignedLevel).push({ en, pt, score, len: words.length })
    matched++
  }
  console.log(`  ${matched.toLocaleString()} sentences assigned to a level`)

  // Sort each level's candidates: best overlap first, shorter sentences preferred
  for (const [, candidates] of byLevel) {
    candidates.sort((a, b) => b.score - a.score || a.len - b.len)
  }

  // Build review structure: keep top 30 candidates per level (I'll review these)
  const CANDIDATES_PER_LEVEL = 30
  const review = {}

  for (const id of levelIds) {
    const candidates = byLevel.get(id)
    if (!candidates.length) continue
    review[id] = candidates.slice(0, CANDIDATES_PER_LEVEL).map(({ en, pt, score }) => ({
      en,
      pt,
      score:    Math.round(score * 100),   // e.g. 85 means 85% of words are known
      approved: null,                       // null = unreviewed, true = keep, false = reject
    }))
  }

  writeFileSync(REVIEW_FILE, JSON.stringify(review, null, 2), 'utf-8')

  const totalCandidates = Object.values(review).reduce((s, arr) => s + arr.length, 0)
  console.log(`\n✓ Wrote ${REVIEW_FILE}`)
  console.log(`  ${Object.keys(review).length} levels with candidates`)
  console.log(`  ${totalCandidates} total sentences to review`)
  console.log('\n  Next: share tatoeba_review.json for manual curation,')
  console.log('  then run:  node fetch_tatoeba.mjs --generate')
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 2 — GENERATE EXERCISES FROM APPROVED SENTENCES
// ═══════════════════════════════════════════════════════════════════════════════
function phaseGenerate() {
  console.log('\n════════════════════════════════════════')
  console.log('  Phase 2: Generate Exercise Files')
  console.log('════════════════════════════════════════')

  if (!existsSync(REVIEW_FILE)) {
    console.error(`✗ ${REVIEW_FILE} not found — run --fetch first`)
    process.exit(1)
  }

  const review = JSON.parse(readFileSync(REVIEW_FILE, 'utf-8'))

  // Find highest existing level number
  const existingNums = readdirSync(EXERCISE_DIR)
    .filter(f => /^level-\d+\.json$/.test(f))
    .map(f => parseInt(f.match(/\d+/)[0]))
  let nextLevel = Math.max(...existingNums) + 1

  let filesWritten = 0

  for (const [levelId, candidates] of Object.entries(review)) {
    const approved = candidates.filter(c => c.approved === true)
    if (!approved.length) continue

    // Each approved batch becomes its own level file (10 per file max)
    const chunks = []
    for (let i = 0; i < approved.length; i += 10) chunks.push(approved.slice(i, i + 10))

    for (const chunk of chunks) {
      const n       = nextLevel++
      const newId   = `pt-${String(n).padStart(3, '0')}`
      const exercises = chunk.map(({ en, pt }, i) => {
        const exId  = `${newId}-ex-${String(i + 1).padStart(3, '0')}`
        const base  = pt.replace(/[?!.]+$/, '').trim()
        const answers = [...new Set([pt, pt.toLowerCase(), base, base.toLowerCase()])].filter(Boolean)
        return {
          id:              exId,
          type:            'typing',
          levelId:         newId,
          order:           i + 1,
          points:          15,
          prompt:          `Translate to Portuguese: "${en}"`,
          acceptedAnswers: answers,
          hint:            '',
        }
      })

      const outFile = join(EXERCISE_DIR, `level-${String(n).padStart(3, '0')}.json`)
      writeFileSync(outFile, JSON.stringify(exercises, null, 2), 'utf-8')
      console.log(`  → level-${String(n).padStart(3, '0')}.json  (${exercises.length} exercises, based on ${levelId} vocab)`)
      filesWritten++
    }
  }

  if (!filesWritten) {
    console.log('\n  No approved sentences found.')
    console.log('  Open tatoeba_review.json and set "approved": true on sentences you want to keep.')
  } else {
    console.log(`\n✓ ${filesWritten} level files written`)
  }
}

// ─── Entry point ──────────────────────────────────────────────────────────────
const arg = process.argv[2]
if (arg === '--fetch') {
  phaseFetch().catch(e => { console.error('\n✗', e.message); process.exit(1) })
} else if (arg === '--generate') {
  phaseGenerate()
} else {
  console.log('Usage:')
  console.log('  node fetch_tatoeba.mjs --fetch      Download data + write tatoeba_review.json')
  console.log('  node fetch_tatoeba.mjs --generate   Generate exercises from approved sentences')
}
