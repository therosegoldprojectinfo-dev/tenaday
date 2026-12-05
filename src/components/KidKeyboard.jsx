// KidKeyboard.jsx — Numio's own keyboard (the phone keyboard stays closed).
//   Layer ABC : French AZERTY letters. Long-press e a u i o c to get accents (é è ê ë, à â...).
//   Layer 123 : numbers, + − × ÷ = ( ) . , % < > :  and the two math keys:
//               [fraction] (two stacked boxes)   [exponent] (small raised box)
// Works with <AnswerField />. Both share one state { text, cur } (see lib/answerModel.js).
import { useEffect, useRef, useState } from 'react'
import { insertChar, insertFraction, insertPower, backspace, moveLeft, moveRight } from '../lib/answerModel'

const PURPLE = '#7c3aed'

const VARIANTS = {
  e: ['é', 'è', 'ê', 'ë'],
  a: ['à', 'â', 'ä'],
  u: ['ù', 'û', 'ü'],
  i: ['î', 'ï'],
  o: ['ô', 'œ'],
  c: ['ç'],
}

const ROWS_ABC = [
  ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
  ['w', 'x', 'c', 'v', 'b', 'n', "'"],
]
const ROW_NUM = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const ROW_SIGNS = [
  ['+', '+'], ['−', '-'], ['×', '×'], ['÷', '÷'], ['=', '='], ['(', '('], [')', ')'], ['.', '.'], [',', ','],
]
const ROW_MORE = [['<', '<'], ['>', '>'], ['%', '%'], [':', ':']]

function keyStyle(tone, pressed) {
  const accent = tone === 'accent'
  return {
    background: pressed ? (accent ? '#ddd6fe' : '#e5e7eb') : accent ? '#eee9fc' : '#ffffff',
    color: accent ? PURPLE : '#1f1f1f',
    border: 'none',
    boxShadow: '0 1px 0 rgba(0,0,0,0.12)',
    borderRadius: 6,
    height: 42,
    fontSize: 19,
    fontWeight: 400,
    touchAction: 'manipulation',
    WebkitTouchCallout: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    cursor: 'pointer',
    padding: 0,
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1,
  }
}

function Key({ label, flex = 1, tone, onPress, repeat = false, variants, onLongPress, popup, align = 'left', onPickVariant, aria }) {
  const timer = useRef(null)
  const rep = useRef(null)
  const fired = useRef(false)
  const [pressed, setPressed] = useState(false)

  const clear = () => { clearTimeout(timer.current); clearInterval(rep.current) }
  useEffect(() => clear, [])

  const down = (e) => {
    e.preventDefault()
    setPressed(true)
    fired.current = false
    if (variants) {
      timer.current = setTimeout(() => { fired.current = true; setPressed(false); onLongPress?.() }, 380)
    } else if (repeat) {
      onPress()
      timer.current = setTimeout(() => { rep.current = setInterval(onPress, 70) }, 400)
      fired.current = true // already pressed on down
    }
  }
  const up = (e) => {
    e.preventDefault()
    const handled = fired.current
    clear(); setPressed(false)
    if (!handled) onPress()
  }
  const cancel = () => { clear(); setPressed(false) }

  return (
    <div style={{ flex, position: 'relative', minWidth: 0 }}>
      <button
        type="button"
        tabIndex={-1}
        aria-label={aria}
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
        className="font-display"
        style={keyStyle(tone, pressed)}
      >
        {label}
      </button>
      {popup && (
        <div
          style={{
            position: 'absolute', bottom: 'calc(100% + 6px)', [align]: 0, zIndex: 60,
            display: 'flex', gap: 4, padding: 6, background: '#fff',
            border: '2px solid #ddd6fe', borderRadius: 14, boxShadow: '0 6px 20px rgba(0,0,0,0.18)',
          }}
        >
          {variants.map((v) => (
            <button
              key={v}
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => { e.preventDefault(); onPickVariant(v) }}
              className="font-display"
              style={{ width: 38, height: 42, fontSize: 20, fontWeight: 400, borderRadius: 6, border: 'none', boxShadow: '0 1px 0 rgba(0,0,0,0.12)', background: '#ffffff', color: '#1f1f1f', touchAction: 'manipulation', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}
            >
              {v}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const FractionLabel = () => (
  <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1, fontSize: 13, gap: 1 }}>
    <span style={{ borderBottom: '2px solid currentColor', padding: '0 4px 1px' }}>a</span>
    <span>b</span>
  </span>
)
const PowerLabel = () => (
  <span style={{ fontSize: 18 }}>x<sup style={{ fontSize: 11, marginLeft: 1 }}>n</sup></span>
)

export default function KidKeyboard({ onChange }) {
  const [layer, setLayer] = useState('abc')
  const [popup, setPopup] = useState(null)

  const type = (ch) => { setPopup(null); onChange((s) => insertChar(s, ch)) }
  const act = (fn) => () => { setPopup(null); onChange(fn) }

  const row = (children) => <div style={{ display: 'flex', gap: 6 }}>{children}</div>

  const letterKey = (ch, idx, len) => (
    <Key
      key={ch}
      label={ch}
      variants={VARIANTS[ch]}
      popup={popup === ch}
      align={idx >= len / 2 ? 'right' : 'left'}
      onLongPress={() => setPopup(ch)}
      onPickVariant={(v) => type(v)}
      onPress={() => type(ch)}
    />
  )

  return (
    <div
      className="flex-shrink-0 px-1 pt-2 pb-1"
      style={{ background: '#ffffff', borderTop: '1px solid #ececec', display: 'flex', flexDirection: 'column', gap: 8 }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {popup && <div onPointerDown={() => setPopup(null)} style={{ position: 'fixed', inset: 0, zIndex: 50 }} />}

      {layer === 'abc' ? (
        <>
          {row(ROWS_ABC[0].map((c, i) => letterKey(c, i, 10)))}
          {row(ROWS_ABC[1].map((c, i) => letterKey(c, i, 10)))}
          {row([
            <div key="pad-l" style={{ flex: 0.5 }} />,
            ...ROWS_ABC[2].map((c, i) => letterKey(c, i, 7)),
            <Key key="bs" label="⌫" flex={1.5} tone="accent" repeat onPress={act(backspace)} aria="Delete" />,
          ])}
          {row([
            <Key key="num" label="123" flex={1.6} tone="accent" onPress={() => { setPopup(null); setLayer('num') }} />,
            <Key key="l" label="←" tone="accent" onPress={act(moveLeft)} aria="Left" />,
            <Key key="sp" label="espace" flex={4} onPress={() => type(' ')} />,
            <Key key="r" label="→" tone="accent" onPress={act(moveRight)} aria="Right" />,
          ])}
        </>
      ) : (
        <>
          {row(ROW_NUM.map((c) => <Key key={c} label={c} onPress={() => type(c)} />))}
          {row([
            ...ROW_SIGNS.map(([label, ch]) => <Key key={label} label={label} onPress={() => type(ch)} />),
            <Key key="bs" label="⌫" tone="accent" repeat onPress={act(backspace)} aria="Delete" />,
          ])}
          {row([
            <Key key="fr" label={<FractionLabel />} flex={2} tone="accent" onPress={act(insertFraction)} aria="Fraction" />,
            <Key key="pw" label={<PowerLabel />} flex={2} tone="accent" onPress={act(insertPower)} aria="Exponent" />,
            ...ROW_MORE.map(([label, ch]) => <Key key={label} label={label} onPress={() => type(ch)} />),
          ])}
          {row([
            <Key key="abc" label="ABC" flex={1.6} tone="accent" onPress={() => { setPopup(null); setLayer('abc') }} />,
            <Key key="l" label="←" tone="accent" onPress={act(moveLeft)} aria="Left" />,
            <Key key="sp" label="espace" flex={4} onPress={() => type(' ')} />,
            <Key key="r" label="→" tone="accent" onPress={act(moveRight)} aria="Right" />,
          ])}
        </>
      )}
    </div>
  )
}
