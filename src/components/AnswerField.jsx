// AnswerField.jsx — the answer box for typed questions.
// It is NOT a real <input>, so the phone's own keyboard never opens.
// The child types with <KidKeyboard />; on a computer the physical keyboard works too
// ("/" makes a fraction, "^" makes an exponent).
// What is typed is shown as real math: stacked fractions, raised exponents.
import { useEffect, useRef } from 'react'
import { parseNodes, setCursor, insertChar, insertFraction, insertPower, backspace, moveLeft, moveRight } from '../lib/answerModel'

const PURPLE = '#7c3aed'

function Caret() {
  return (
    <span
      className="kk-caret"
      style={{ display: 'inline-block', width: 2, height: '1.15em', background: PURPLE, verticalAlign: 'middle', margin: '0 1px', borderRadius: 1 }}
    />
  )
}

const emptyBox = {
  display: 'inline-block', minWidth: '0.9em', height: '1em', verticalAlign: 'middle',
  border: '1.5px dashed #c4b5fd', borderRadius: 4,
}

export default function AnswerField({
  state, onChange, disabled = false, multiline = false, placeholder = '',
  borderColor = '#e5e7eb', background = '#fafafa', shake = false, onEnter,
}) {
  const ref = useRef(null)
  const { text, cur } = state

  useEffect(() => { if (!disabled) ref.current?.focus({ preventScroll: true }) }, [disabled])

  const caretIf = (i) => (!disabled && cur === i ? <Caret key={`c${i}`} /> : null)
  const at = (i) => (e) => { e.stopPropagation(); if (!disabled) onChange((s) => setCursor(s, i)) }

  function onKeyDown(e) {
    if (disabled || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key
    if (k === 'Enter') { e.preventDefault(); onEnter?.(); return }
    if (k === 'Backspace') { e.preventDefault(); onChange(backspace); return }
    if (k === 'ArrowLeft') { e.preventDefault(); onChange(moveLeft); return }
    if (k === 'ArrowRight') { e.preventDefault(); onChange(moveRight); return }
    if (k === '/') { e.preventDefault(); onChange(insertFraction); return }
    if (k === '^') { e.preventDefault(); onChange(insertPower); return }
    if (k === '*') { e.preventDefault(); onChange((s) => insertChar(s, '×')); return }
    if (k.length === 1) { e.preventDefault(); onChange((s) => insertChar(s, k)) }
  }

  const nodes = parseNodes(text)
  const charSpan = (c) => (
    <span key={c.i}>
      {caretIf(c.i)}
      <span onClick={at(c.i)}>{c.ch}</span>
    </span>
  )

  const content = []
  nodes.forEach((n) => {
    if (n.kind === 'ch') {
      content.push(charSpan(n))
    } else if (n.kind === 'frac') {
      content.push(
        <span key={`f${n.open}`}>
          {caretIf(n.open)}
          <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'stretch', verticalAlign: 'middle', textAlign: 'center', margin: '0 0.15em', lineHeight: 1.25 }}>
            <span onClick={at(n.sep)} style={{ borderBottom: '2.5px solid currentColor', padding: '0 0.25em', minWidth: '1.1em' }}>
              {n.num.length ? n.num.map(charSpan) : <span style={emptyBox} />}
              {caretIf(n.sep)}
            </span>
            <span onClick={at(n.close)} style={{ padding: '0 0.25em', minWidth: '1.1em' }}>
              {n.den.length ? n.den.map(charSpan) : <span style={emptyBox} />}
              {caretIf(n.close)}
            </span>
          </span>
        </span>
      )
    } else {
      content.push(
        <span key={`p${n.open}`}>
          {caretIf(n.open)}
          <span onClick={at(n.close)} style={{ fontSize: '0.68em', verticalAlign: 'super', lineHeight: 1 }}>
            {n.exp.length ? n.exp.map(charSpan) : <span style={emptyBox} />}
            {caretIf(n.close)}
          </span>
        </span>
      )
    }
  })

  return (
    <div
      ref={ref}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={onKeyDown}
      onClick={() => { if (!disabled) onChange((s) => setCursor(s, s.text.length)) }}
      dir="ltr"
      className="w-full rounded-2xl px-4 py-3 font-display font-bold text-lg text-ink outline-none transition-colors"
      style={{
        position: 'relative',
        minHeight: multiline ? 96 : 60,
        lineHeight: 2.2,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        border: `2px solid ${borderColor}`,
        background,
        animation: shake ? 'shake 0.4s ease-in-out' : undefined,
      }}
    >
      <style>{`@keyframes kkblink{0%,49%{opacity:1}50%,100%{opacity:0}} .kk-caret{animation:kkblink 1s steps(1) infinite}`}</style>
      {text === '' && placeholder && (
        <span style={{ position: 'absolute', left: 16, top: multiline ? 12 : 0, lineHeight: multiline ? 2.2 : '56px', color: '#9ca3af', fontWeight: 600, pointerEvents: 'none' }}>
          {placeholder}
        </span>
      )}
      {text === '' && caretIf(0)}
      {content}
      {text !== '' && caretIf(text.length)}
    </div>
  )
}
