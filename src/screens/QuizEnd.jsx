import { useState } from 'react'
import { RotateCcw, RefreshCw } from 'lucide-react'
import { practiceMore } from '../lib/generatePractice'

// same pill buttons as the Profile screen
const pill = 'w-full flex items-center justify-center gap-2.5 rounded-full py-4 font-display font-bold text-base text-ink transition-all active:scale-95 disabled:opacity-50'
const PILL = { background: 'white', border: '1.5px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }

// shown instead of the coins screen when no coins are given (replay or redo)
export function Congrats({ name, onContinue }) {
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm flex flex-col items-center text-center gap-8">
        <h2 className="font-display font-extrabold text-3xl text-ink">Félicitations{name ? `, ${name}` : ''} !</h2>
        <button onClick={onContinue} className={pill} style={PILL}>Continuer</button>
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
          <button onClick={onRedo} disabled={loading} className={pill} style={PILL}>
            <RotateCcw size={20} />
            {missedCount === 1 ? 'Refaire mon erreur' : `Refaire mes ${missedCount} erreurs`}
          </button>
        )}
        {exam.page_text && chapterId && (
          <button onClick={regenerate} disabled={loading} className={pill} style={PILL}>
            <RefreshCw size={20} />
            {loading ? 'Chargement…' : 'Nouvelles questions'}
          </button>
        )}
        <button onClick={onDone} disabled={loading} className="font-body text-sm underline py-2" style={{ color: '#9ca3af' }}>
          Continuer
        </button>
      </div>
    </div>
  )
}
