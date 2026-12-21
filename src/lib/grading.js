// grading.js — correction for Quiz.jsx
//
// Tapped answers (mcq, true_false): only the exact right option counts.
// Typed answers have two modes, set per question by q.grading:
//   'strict'  (default, grammar / spelling): accents and endings must be exact, no typos.
//   'relaxed' (history / science): accents, plural s/x, small words and one typo are forgiven.
// Both modes forgive capitals, extra spaces, a final period and apostrophe style.
// A hyphen counts as a space, because the hyphen is hidden on the kid keyboard's 123 layer.
// q.accepted_answers (optional) lists other answers that are also right.

const STOP = new Set([
  'the', 'a', 'an', 'of', 'to', 'is', 'are',
  'le', 'la', 'les', 'l', 'un', 'une', 'des', 'de', 'du', 'd',
  'el', 'los', 'las', 'una', 'der', 'die', 'das', 'il', 'lo',
])

export function norm(s) {
  return String(s ?? '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064a')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[-–—_'’`]/g, ' ')                 // hyphen / apostrophe = space
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim()
}

// exact comparison: keeps accents and every letter
export function exact(s) {
  return String(s ?? '').normalize('NFC').toLowerCase()
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/œ/g, 'oe')
    .replace(/[-‐‑–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*'\s*/g, "'")
    .trim()
    .replace(/(?<=[\p{L}\p{N}])\s*\.$/u, '')
}

// plural -> singular (eaux, animaux, chats, flowers...), Arabic "ال" removed
const stem = (w) => {
  w = w.replace(/^\u0627\u0644(?=.{2,})/, '')
  return w.length > 3 ? w.replace(/[sx]$/, '') : w
}

// The small words to ignore come from the AI for THIS quiz's language (q.forgiven).
// Old quizzes without that list fall back to the built-in STOP list.
function stopSet(list) {
  if (Array.isArray(list) && list.length) return new Set(list.map((w) => norm(w)).filter(Boolean))
  return STOP
}

const tokens = (s, stop = STOP) =>
  norm(s).split(' ').filter((w) => w && !stop.has(w)).map(stem)

function lev(a, b) {
  const m = a.length, n = b.length
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 0; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1, d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
  }
  return d[m][n]
}

// same word, with mercy for typos (never for numbers)
function sameWord(a, b) {
  if (a === b) return true
  if (/\d/.test(a) || /\d/.test(b)) return false
  const n = Math.max(a.length, b.length)
  if (n < 5) return false
  return lev(a, b) <= 1
}

// ---- math answers: fractions, exponents, equations ("3/7", "2^5", "6 × 7") ----
// norm() above removes / ^ × + = so "3/7" and "37" would look the same. For answers that
// contain a math sign we compare the math itself instead (spaces and decimal comma forgiven).
const MATH_SIGNS = /[\/^×÷+=*<>]/

function mathCanon(s) {
  return String(s ?? '').toLowerCase()
    .replace(/[−–—]/g, '-')
    .replace(/\*/g, '×')
    .replace(/(\d),(\d)/g, '$1.$2')          // 3,5 = 3.5
    .replace(/\^\{([^}]*)\}/g, '^$1')       // x^{2} = x^2
    .replace(/\s+/g, '')
}

function gradeMath(input, correct) {
  const a = mathCanon(input), b = mathCanon(correct)
  if (!a || !b) return false
  if (a === b) return true
  // same number written differently: 0.50 = 0.5
  if (/^-?\d+(\.\d+)?$/.test(a) && /^-?\d+(\.\d+)?$/.test(b)) return Number(a) === Number(b)
  return false
}

// an answer made only of digits and number punctuation: "12", "-5", "3,5", "1 000"
const NUMERIC = /^[\s\d.,\-−]*\d[\s\d.,\-−]*$/

function relaxedMatch(input, correct, forgiven) {
  const stop = stopSet(forgiven)
  let a = tokens(input, stop), b = tokens(correct, stop)
  if (!b.length) { a = tokens(input, new Set()); b = tokens(correct, new Set()) }  // lesson is ABOUT the small words (le/la...): compare them
  if (!a.length || !b.length) return false
  if (a.length === b.length && a.every((w, i) => sameWord(w, b[i]))) return true
  return sameWord(a.join(''), b.join(''))      // "attaquesurprise" = "attaque surprise"
}

export function gradeFill(input, correct, forgiven, mode = 'strict') {
  const c = String(correct ?? ''), i = String(input ?? '')
  if (MATH_SIGNS.test(c) || MATH_SIGNS.test(i) || NUMERIC.test(c)) return gradeMath(i, c)
  if (mode === 'relaxed') return relaxedMatch(i, c, forgiven)
  const a = exact(i)
  return !!a && a === exact(c)
}

// tapped answer: the option itself
export function gradeTap(choice, correct) {
  if (choice == null) return false
  return exact(choice) === exact(correct)
}

// short_answer + reason part of choice_reason
// keywords = [["water","watering"],["sun","light"]], need = min_groups
export function gradeKeywords(input, keywords, need = 1, forgiven) {
  const stop = stopSet(forgiven)
  const inTok = tokens(input, stop)
  const inJoined = inTok.join('')
  let hits = 0
  for (const group of keywords || []) {
    const found = group.some((syn) => {
      const st = tokens(syn, stop)
      if (!st.length) return false
      for (let i = 0; i + st.length <= inTok.length; i++) {
        if (st.every((w, k) => sameWord(inTok[i + k], w))) return true
      }
      const sj = st.join('')
      return sj.length >= 4 && inJoined.includes(sj)
    })
    if (found) hits++
  }
  return { hits, ok: hits >= need, score: Math.min(1, hits / Math.max(1, need)) }
}

// Main entry. Returns { score: 0..1, correct: boolean, ... }
//   answer = string, or { choice, reason } for choice_reason
export function gradeAnswer(q, answer) {
  switch (q.type) {
    case 'fill_blank': {
      const accepted = [q.correct_answer, ...(Array.isArray(q.accepted_answers) ? q.accepted_answers : [])]
      const ok = accepted.some((c) => gradeFill(answer, c, q.forgiven, q.grading))
      return { score: ok ? 1 : 0, correct: ok }
    }
    case 'short_answer': {
      const g = gradeKeywords(answer, q.keywords, q.min_groups || 1, q.forgiven)
      return { score: g.score, correct: g.ok, partial: !g.ok && g.hits > 0 }
    }
    case 'choice_reason': {
      const choiceOk = gradeTap(answer?.choice, q.correct_answer)
      const g = gradeKeywords(answer?.reason, q.keywords, q.min_groups || 1, q.forgiven)
      const score = (choiceOk ? 0.5 : 0) + (g.ok ? 0.5 : 0)
      return { score, correct: score === 1, partial: score > 0 && score < 1, choiceOk, reasonOk: g.ok }
    }
    default: {   // mcq, true_false
      const ok = gradeTap(answer, q.correct_answer)
      return { score: ok ? 1 : 0, correct: ok }
    }
  }
}
