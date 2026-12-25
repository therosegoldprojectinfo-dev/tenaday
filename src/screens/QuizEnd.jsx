import MathText, { hasMath } from '../lib/MathText'

// End-of-quiz screens, in the order the child sees them:
//   1. MistakesIntro  : "Félicitations ... tu as x erreurs" (only when there are mistakes)
//   2. MistakeReview  : one card per mistake (only the ones that got an explanation)
//   3. QuizReward     : streak + coins, then back to the chapter
// All text is French, like the rest of the end screens.

const PURPLE = '#7c3aed'
const LIGHT_PURPLE = '#a78bfa'     // "Explique-moi !" button
const LIGHT_PURPLE_SHADOW = '#8b5cf6'
const NAVY = '#0f172a'             // review "Continuer" button
const GREY = '#9ca3af'

// same pill button as the Profile screen
const pill = 'w-full flex items-center justify-center rounded-full py-4 font-display font-bold text-base text-ink transition-all active:scale-95'
const PILL = { background: 'white', border: '1.5px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }

const TOP = { paddingTop: 'env(safe-area-inset-top)' }
const BOTTOM = { paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }

// ── 1. before the review ─────────────────────────────────────────
// `ready` is false while the explanations are still being written (about 6 seconds at most).
export function MistakesIntro({ name, count, ready, onStart }) {
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col" style={TOP}>
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm flex flex-col items-center text-center">
          <h2 className="font-display font-extrabold text-3xl text-ink">
            Félicitations{name ? `, ${name}` : ''} !
          </h2>
          <p className="mt-2 font-body text-base" style={{ color: GREY }}>Tu as complété le quiz</p>

          <img src="/Checkmark.gif" alt="" className="my-6" style={{ width: 'min(260px, 62vw)', height: 'auto' }} />

          <p className="font-body text-sm" style={{ color: GREY }}>Mais…</p>
          <p className="font-display font-extrabold text-2xl text-ink">
            tu as {count} {count === 1 ? 'erreur' : 'erreurs'}
          </p>

          <p className="mt-5 font-display font-bold text-base" style={{ color: PURPLE }}>Je vais tout t’expliquer</p>
        </div>
      </div>

      <div className="px-6" style={BOTTOM}>
        <div className="w-full max-w-sm mx-auto">
          <button
            onClick={onStart}
            disabled={!ready}
            className="w-full flex items-center justify-center gap-3 rounded-full py-4 font-display font-bold text-lg text-white transition-all active:scale-95"
            style={{ background: LIGHT_PURPLE, boxShadow: `0 4px 0 ${LIGHT_PURPLE_SHADOW}`, opacity: ready ? 1 : 0.6 }}
          >
            {ready ? 'Explique-moi !' : (
              <>
                <span className="w-5 h-5 rounded-full border-2 animate-spin" style={{ borderColor: 'rgba(255,255,255,0.45)', borderTopColor: 'white' }} />
                Numio prépare tes explications…
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── 2. one card per mistake ──────────────────────────────────────
// card = { q, answer, explanation }
export function MistakeReview({ card, index, total, onNext }) {
  const { q, answer, explanation } = card
  const given = String(answer ?? '')
  const correct = String(q.correct_answer ?? '')

  return (
    <div key={index} className="fixed inset-0 z-50 bg-white flex flex-col" style={TOP}>
      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-sm mx-auto px-6 pt-8 pb-6">
          <p className="font-display font-bold text-base" style={{ color: PURPLE }}>Erreur {index + 1} sur {total}</p>

          <h2
            className="mt-2 font-display font-extrabold text-ink"
            style={{ fontSize: '1.7rem', lineHeight: hasMath(q.question) ? 2 : 1.2, textWrap: 'balance' }}
            dir="auto"
          >
            <MathText text={q.question} />
          </h2>

          <div className="mt-5 flex flex-col gap-2 font-body text-lg text-ink">
            <p dir="auto">
              <span className="font-bold">Ta réponse : </span>
              <span className="font-bold" style={{ color: '#ef4444' }}><MathText text={given} /></span>
            </p>
            <p dir="auto">
              <span className="font-bold">La bonne réponse : </span>
              <span className="font-bold" style={{ color: '#16a34a' }}><MathText text={correct} /></span>
            </p>
          </div>

          {/* explanation card: white, soft shadow, a bit more room on top than on the sides */}
          <div
            className="mt-7 bg-white"
            style={{
              borderRadius: 24,
              padding: '28px 20px 24px',
              border: '1px solid rgba(15,23,42,0.05)',
              boxShadow: '0 10px 40px rgba(15,23,42,0.10), 0 2px 8px rgba(15,23,42,0.05)',
            }}
          >
            <p className="font-display font-extrabold text-xl text-ink" dir="auto">💡 Pourquoi ?</p>
            <p className="mt-3 font-body text-lg leading-relaxed text-ink" dir="auto">
              <MathText text={explanation} />
            </p>
          </div>
        </div>
      </div>

      <div className="px-6" style={BOTTOM}>
        <div className="w-full max-w-sm mx-auto">
          <button
            onClick={onNext}
            className="w-full rounded-full py-4 font-display font-bold text-lg text-white transition-all active:scale-95"
            style={{ background: NAVY }}
          >
            Continuer
          </button>
        </div>
      </div>
    </div>
  )
}

// ── 3. streak + coins ────────────────────────────────────────────
export function QuizReward({ name, streak, coins, onContinue }) {
  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center px-6" style={TOP}>
      <div className="w-full max-w-sm flex flex-col items-center text-center gap-5">
        <h2 className="font-display font-extrabold text-3xl text-ink">Bravo{name ? `, ${name}` : ''} !</h2>

        <div className="w-full flex flex-col gap-3">
          {streak > 0 && (
            <div className="w-full flex items-center justify-center gap-3 rounded-full py-4 font-display font-extrabold text-xl text-ink"
              style={{ ...PILL, animation: 'reward-in 0.45s ease-out both' }}>
              <img src="/streak-fire.png" alt="" style={{ width: 34, height: 34, objectFit: 'contain' }} />
              <span><span style={{ color: '#ff2d78' }}>{streak}</span> {streak === 1 ? 'jour de série' : 'jours de série'}</span>
            </div>
          )}
          {coins > 0 && (
            <div className="w-full flex items-center justify-center gap-3 rounded-full py-4 font-display font-extrabold text-xl text-ink"
              style={{ ...PILL, animation: 'reward-in 0.45s 0.15s ease-out both' }}>
              <img src="/coin-flower.png" alt="" style={{ width: 34, height: 34, objectFit: 'contain' }} />
              <span><span style={{ color: '#f59e0b' }}>+{coins}</span> {coins === 1 ? 'pièce' : 'pièces'}</span>
            </div>
          )}
        </div>

        <button onClick={onContinue} className={`${pill} mt-3`} style={PILL}>Continuer</button>
      </div>
      <style>{`@keyframes reward-in{0%{opacity:0;transform:translateY(14px) scale(0.96)}100%{opacity:1;transform:translateY(0) scale(1)}}`}</style>
    </div>
  )
}
