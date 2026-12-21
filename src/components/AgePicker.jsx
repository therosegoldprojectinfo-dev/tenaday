// AgePicker.jsx — "How old is your child?" buttons (5 to 12)
import { useState } from 'react'
import { AGES } from '../lib/kids'
import { useLang } from '../lib/LangContext'

export function AgePicker({ value, onPick, disabled = false }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, width: '100%' }}>
      {AGES.map((age) => {
        const on = value === age
        return (
          <button key={age} type="button" disabled={disabled} onClick={() => onPick(age)} aria-pressed={on}
            className="font-display font-extrabold text-xl rounded-2xl py-3 transition-all active:scale-95"
            style={{ border: on ? '2px solid #7c3aed' : '2px solid #e5e7eb', background: on ? '#f5f3ff' : 'white', color: on ? '#7c3aed' : '#3c3c3c' }}>
            {age}
          </button>
        )
      })}
    </div>
  )
}

// Full screen shown once for a child who has no age yet. Cannot be skipped.
export default function AgeGate({ kid, onSave }) {
  const lang = useLang()
  const [picked, setPicked] = useState(null)
  const [failed, setFailed] = useState(false)

  async function pick(age) {
    setPicked(age); setFailed(false)
    try { await onSave(age) }
    catch (e) { console.error(e); setPicked(null); setFailed(true) }
  }

  return (
    <div className="bg-white flex flex-col items-center justify-center px-6 gap-6 text-center" style={{ minHeight: '100dvh' }}>
      <h1 className="font-display font-extrabold text-2xl text-ink">
        {lang === 'en' ? `How old is ${kid.name}?` : `Quel âge a ${kid.name} ?`}
      </h1>
      <div className="w-full max-w-sm"><AgePicker value={picked} onPick={pick} disabled={picked !== null} /></div>
      {failed && (
        <p className="font-body text-sm font-bold text-muted">
          {lang === 'en' ? 'Something went wrong. Tap again.' : 'Une erreur est survenue. Touchez à nouveau.'}
        </p>
      )}
    </div>
  )
}
