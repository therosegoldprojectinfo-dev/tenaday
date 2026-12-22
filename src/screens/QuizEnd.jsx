// same pill button as the Profile screen
const pill = 'w-full flex items-center justify-center rounded-full py-4 font-display font-bold text-base text-ink transition-all active:scale-95'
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

// first completion with mistakes: one job, correct them
export function FixMistakes({ name, count, onRedo, onSkip }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center px-9 bg-white">
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        <img src="/turtle.svg" alt="" style={{ height: 'min(300px, 42dvh)' }} />
        <p className="mt-8 font-display font-bold text-2xl leading-snug" style={{ color: '#111' }}>
          {name ? `${name}, tu` : 'Tu'} as {count} {count === 1 ? 'erreur' : 'erreurs'},<br />corrige-toi !
        </p>
        <button onClick={onRedo} className="w-full mt-10 py-4 rounded-full font-display font-bold text-lg text-white transition-all active:scale-95" style={{ background: '#000' }}>
          Re-pratiquer
        </button>
        <button onClick={onSkip} className="mt-4 py-2 px-4 font-display font-semibold text-base text-gray-500 underline underline-offset-4">
          Passer
        </button>
      </div>
    </div>
  )
}
