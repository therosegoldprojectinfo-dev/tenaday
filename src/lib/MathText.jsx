// MathText.jsx — shows fractions and exponents as REAL math inside any text.
//
//   "Simplifie 12/30 = ___ /5"   ->  12 over 30  =  [blank] over 5   (stacked)
//   "Quel est le résultat de 3^4 ?" ->  3 with a small raised 4
//
// Works on the plain text the AI already writes (no change needed on the AI side).
// If the AI ever writes LaTeX between $...$, that is rendered too.
// Text with no fraction / exponent is shown exactly as before.
import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import './mathtext.css' // same font as the surrounding text (must come after katex css)

// a fraction part = a number (1-4 digits) or a blank "___"
const PART = '(\\d{1,4}|_{3})'
// "12/30", "3/___", "___ /5". Not dates (1/2/2025) and not inside longer numbers.
const PLAIN_FRACTION = new RegExp(`(?<![\\d/.\\\\_])${PART} ?/ ?${PART}(?![\\d/_])`, 'g')
// "3^4", "x^2", "10^{3}"
const PLAIN_POWER = /(?<![\w^])([A-Za-z0-9]{1,3})\^(\d{1,3}|\{[^}]{1,10}\})/g

// the blank inside a fraction: a clean empty square (a bordered box collides with the fraction bar)
const BLANK_LATEX = '\\square'
const part = (s) => (s === '___' ? BLANK_LATEX : s)

function renderMath(latex) {
  try {
    return katex.renderToString(latex.replace(/\\frac/g, '\\dfrac'), {
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    })
  } catch {
    return null
  }
}

// Split a string into [{ type: 'text' | 'math', value }]
export function toSegments(input, { auto = true } = {}) {
  const text = String(input ?? '')
  const out = []
  const parts = text.split(/\$([^$\n]+)\$/g) // odd indexes = math written between $...$

  parts.forEach((chunk, i) => {
    if (i % 2 === 1) { out.push({ type: 'math', value: chunk }); return }
    if (!chunk) return
    if (!auto) { out.push({ type: 'text', value: chunk }); return }

    const found = []
    for (const m of chunk.matchAll(PLAIN_FRACTION)) {
      found.push({ index: m.index, end: m.index + m[0].length, latex: `\\dfrac{${part(m[1])}}{${part(m[2])}}` })
    }
    for (const m of chunk.matchAll(PLAIN_POWER)) {
      const exp = m[2].startsWith('{') ? m[2] : `{${m[2]}}`
      found.push({ index: m.index, end: m.index + m[0].length, latex: `${m[1]}^${exp}` })
    }
    found.sort((a, b) => a.index - b.index)

    let cursor = 0
    for (const f of found) {
      if (f.index < cursor) continue // overlapping match, skip
      if (f.index > cursor) out.push({ type: 'text', value: chunk.slice(cursor, f.index) })
      out.push({ type: 'math', value: f.latex })
      cursor = f.end
    }
    if (cursor < chunk.length) out.push({ type: 'text', value: chunk.slice(cursor) })
  })
  return out
}

// true if the text contains at least one fraction / exponent (used to give lines more room)
export function hasMath(text) {
  return toSegments(text).some((s) => s.type === 'math')
}

// French typography: a space before ? ! : ; (and inside « ») becomes a NON-BREAKING space,
// so a lone "?" can never be pushed onto its own line. Only touches existing spaces.
const NBSP = '\u00A0'
const glueSpaces = (str) =>
  str.replace(/ +([?!:;»])/g, `${NBSP}$1`).replace(/(«) +/g, `$1${NBSP}`)

// punctuation that must stay glued to the fraction / exponent right before it ("¼ ?")
const TAIL = /^\u00A0?[?!:;»]+/

export default function MathText({ text, auto = true, className, style }) {
  const segments = useMemo(() => {
    const segs = toSegments(text, { auto }).map((s) =>
      s.type === 'text' ? { ...s, value: glueSpaces(s.value) } : { ...s }
    )
    segs.forEach((s, i) => {
      const next = segs[i + 1]
      if (s.type !== 'math' || !next || next.type !== 'text') return
      const m = next.value.match(TAIL)
      if (m) { s.tail = m[0]; next.value = next.value.slice(m[0].length) }
    })
    return segs
  }, [text, auto])

  return (
    <span className={className} style={style}>
      {segments.map((seg, i) => {
        if (seg.type === 'text') return seg.value ? <span key={i}>{seg.value}</span> : null
        const html = renderMath(seg.value)
        if (html == null) return <span key={i}>{seg.value}{seg.tail || ''}</span>
        return (
          <span key={i} style={{ whiteSpace: 'nowrap' }}>
            <span
              dir="ltr"
              style={{ display: 'inline-block', fontSize: '1.1em', verticalAlign: 'middle', margin: '0.3em 0.12em' }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
            {seg.tail}
          </span>
        )
      })}
    </span>
  )
}
