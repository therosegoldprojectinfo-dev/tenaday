// answerModel.js — the brain of the kid keyboard (no React here, easy to test).
//
// The answer is ONE string + a cursor position. Fractions and exponents are stored
// with invisible marker characters:
//     FO  numerator  FS  denominator  FC        = a fraction  (3 over 7)
//     PO  exponent  PC                          = a raised exponent
// No nesting: you cannot put a fraction inside a fraction.
//
// serialize() turns it into the plain text the AI also uses: "3/7", "x^2", "x^{10}".
// That plain text is what the quiz grades and saves.

export const FO = '\uE000'
export const FS = '\uE001'
export const FC = '\uE002'
export const PO = '\uE003'
export const PC = '\uE004'

export const EMPTY = { text: '', cur: 0 }
export const MAX_LEN = 80

const isMarker = (c) => c >= '\uE000' && c <= '\uE004'

// where is the cursor? inside a fraction / exponent?
export function context(text, cur) {
  let inFrac = false, inDen = false, inPow = false
  for (let i = 0; i < cur; i++) {
    const c = text[i]
    if (c === FO) { inFrac = true; inDen = false }
    else if (c === FS) { inDen = true }
    else if (c === FC) { inFrac = false; inDen = false }
    else if (c === PO) { inPow = true }
    else if (c === PC) { inPow = false }
  }
  return { inFrac, inDen, inPow, inside: inFrac || inPow }
}

export function insertChar(state, ch) {
  const { text, cur } = state
  if (text.length >= MAX_LEN) return state
  return { text: text.slice(0, cur) + ch + text.slice(cur), cur: cur + ch.length }
}

// Fraction key. If the child just typed digits ("3"), they become the numerator
// and the cursor jumps to the denominator.
export function insertFraction(state) {
  const { text, cur } = state
  if (context(text, cur).inside || text.length + 3 > MAX_LEN) return state
  let j = cur
  while (j > 0 && /\d/.test(text[j - 1])) j--
  if (j < cur) {
    const num = text.slice(j, cur)
    return { text: text.slice(0, j) + FO + num + FS + FC + text.slice(cur), cur: j + 1 + num.length + 1 }
  }
  return { text: text.slice(0, cur) + FO + FS + FC + text.slice(cur), cur: cur + 1 }
}

// Exponent key: a small raised box, cursor goes inside it.
export function insertPower(state) {
  const { text, cur } = state
  if (context(text, cur).inside || text.length + 2 > MAX_LEN) return state
  return { text: text.slice(0, cur) + PO + PC + text.slice(cur), cur: cur + 1 }
}

export const moveLeft = (s) => (s.cur > 0 ? { ...s, cur: s.cur - 1 } : s)
export const moveRight = (s) => (s.cur < s.text.length ? { ...s, cur: s.cur + 1 } : s)
export const setCursor = (s, cur) => ({ ...s, cur: Math.max(0, Math.min(s.text.length, cur)) })

export function backspace(state) {
  const { text, cur } = state
  if (cur === 0) return state
  const prev = text[cur - 1]

  if (prev === FO) {                       // cursor at the start of the numerator
    const end = text.indexOf(FC, cur - 1)
    const empty = end >= 0 && text.slice(cur, end) === FS
    return empty ? { text: text.slice(0, cur - 1) + text.slice(end + 1), cur: cur - 1 } : { ...state, cur: cur - 1 }
  }
  if (prev === FS) {                       // cursor at the start of the denominator
    const open = text.lastIndexOf(FO, cur - 1)
    const end = text.indexOf(FC, cur)
    const empty = open >= 0 && end >= 0 && text.slice(open + 1, end) === FS
    return empty ? { text: text.slice(0, open) + text.slice(end + 1), cur: open } : { ...state, cur: cur - 1 }
  }
  if (prev === FC || prev === PC) return { ...state, cur: cur - 1 }   // step back inside first
  if (prev === PO) {
    const empty = text[cur] === PC
    return empty ? { text: text.slice(0, cur - 1) + text.slice(cur + 1), cur: cur - 1 } : { ...state, cur: cur - 1 }
  }
  return { text: text.slice(0, cur - 1) + text.slice(cur), cur: cur - 1 }
}

// plain text used for grading / saving:  "3/7", "x^2", "x^{10}"
export function serialize(text) {
  let out = String(text ?? '')
  out = out.replace(new RegExp(`${FO}([^${FS}]*)${FS}([^${FC}]*)${FC}`, 'g'), (_, n, d) => (n || d ? `${n}/${d}` : ''))
  out = out.replace(new RegExp(`${PO}([^${PC}]*)${PC}`, 'g'), (_, e) => (e ? (e.length === 1 ? `^${e}` : `^{${e}}`) : ''))
  return out.replace(/[\uE000-\uE004]/g, '').trim()
}

// for display: a list of nodes with the position of every character
export function parseNodes(text) {
  const chars = (a, b) => {
    const list = []
    for (let i = a; i < b; i++) list.push({ ch: text[i], i })
    return list
  }
  const nodes = []
  let i = 0
  while (i < text.length) {
    const c = text[i]
    if (c === FO) {
      const s = text.indexOf(FS, i), e = text.indexOf(FC, i)
      if (s < 0 || e < 0) { i++; continue }
      nodes.push({ kind: 'frac', open: i, sep: s, close: e, num: chars(i + 1, s), den: chars(s + 1, e) })
      i = e + 1
    } else if (c === PO) {
      const e = text.indexOf(PC, i)
      if (e < 0) { i++; continue }
      nodes.push({ kind: 'pow', open: i, close: e, exp: chars(i + 1, e) })
      i = e + 1
    } else if (isMarker(c)) {
      i++
    } else {
      nodes.push({ kind: 'ch', ch: c, i })
      i++
    }
  }
  return nodes
}
