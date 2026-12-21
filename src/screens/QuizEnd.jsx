import { useState } from 'react'
import { practiceMore } from '../lib/generatePractice'

const big = 'w-full font-display font-bold text-lg rounded-2xl py-4 transition-all active:scale-95 disabled:opacity-50'
const primary = { background: '#7c3aed', color: '#fff', boxShadow: '0 4px 0 #5b21b6' }
const secondary = { background: '#f5f3ff', color: '#7c3aed', border: '2px solid #ede9fe' }

// shown instead of the coins screen when no coins are given (replay or redo)
export function Congrats({ name, onContinue }) {
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm flex flex-col items-center text-center gap-8">
        <h2 className="font-display font-extrabold text-3xl text-ink">Félicitations{name ? `, ${name}` : ''} !</h2>
        <button onClick={onContinue} className={big} style={primary}>Continuer</button>
      </div>
    </div>
  )
}

export function EndChoices({ missedCount, onRedo, exam, kidId, chapterId, onNewExam, onDone }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function regenerate() {
    setError(null); setLoading(true)
    try {
      onNewExam(await practiceMore({ examId: exam.id, kidId, chapterId }))
    } catch (e) {
      setError(e.message === 'RATE_LIMIT' || e.message === 'DAILY_LIMIT'
        ? 'Tu as fait tous tes quiz pour aujourd’hui. Reviens demain !'
        : 'Oups, ça n’a pas marché. Réessaie.')
      setLoading(false)
    }
  }

  return (
    <div className="bg-white flex flex-col items-center justify-center px-6" style={{ height: '100%' }}>
      <div className="w-full max-w-sm flex flex-col items-center text-center gap-4">
        <img src="/nav-profile.png" alt="" className="w-28 h-auto mb-2" />
        {error && <p className="font-body text-sm" style={{ color: '#dc2626' }}>{error}</p>}
        {missedCount > 0 && (
          <button onClick={onRedo} disabled={loading} className={big} style={primary}>
            {missedCount === 1 ? 'Refaire mon erreur' : `Refaire mes ${missedCount} erreurs`}
          </button>
        )}
        {exam.page_text && chapterId && (
          <button onClick={regenerate} disabled={loading} className={big} style={missedCount > 0 ? secondary : primary}>
            {loading ? 'Chargement…' : 'Nouvelles questions'}
          </button>
        )}
        <button onClick={onDone} disabled={loading} className="font-body font-bold text-base text-muted underline py-2">
          Continuer
        </button>
      </div>
    </div>
  )
}
