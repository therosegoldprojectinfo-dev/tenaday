import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const WHATSAPP = 'https://wa.me/14384102068'
const LANDING  = 'https://buy.stripe.com/3cI28r7Qlgbt8Qe4fn1ZS07'

const FONT = "'Plus Jakarta Sans',sans-serif"

const S = {
  wrap: {
    minHeight: '100dvh', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    padding: '32px 24px', background: '#fff', textAlign: 'center',
    boxSizing: 'border-box',
  },
  gif: { width: 200, maxWidth: '60%', height: 'auto', marginBottom: 20 },
  h2: {
    fontFamily: FONT, fontWeight: 800,
    fontSize: 26, color: '#1a1a2e', margin: '0 0 28px',
  },
  btns: {
    display: 'flex', flexDirection: 'column', gap: 12,
    width: '100%', maxWidth: 360,
  },
  pill: {
    width: '100%', boxSizing: 'border-box',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: 9999, padding: '16px 0', cursor: 'pointer',
    background: 'white', border: '1.5px solid #e5e7eb',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    fontFamily: FONT, fontWeight: 700, fontSize: 16, color: '#1a1a2e',
    textDecoration: 'none',
  },
  support: {
    display: 'block', marginTop: 20, textAlign: 'center',
    fontFamily: FONT, fontSize: 13, color: '#9ca3af', textDecoration: 'none',
  },
  supportLink: { color: '#7c3aed', fontWeight: 700 },
}

function Svg({ size = 20, color = '#1a1a2e', children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

export default function Paywall() {
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await supabase.auth.signOut()
      try { const { ensureAuth } = await import('../lib/auth'); await ensureAuth() } catch {}
    } finally {
      window.location.href = '/'
    }
  }

  return (
    <div style={S.wrap}>
      <img src="/Windblow.gif" alt="" style={S.gif} />

      <h2 style={S.h2}>Ton abonnement est terminé</h2>

      <div style={S.btns}>
        <a href={LANDING} style={S.pill} className="active:scale-95">
          <Svg size={20}>
            <path d="M21 12a9 9 0 1 1-3-6.7" />
            <path d="M21 4v5h-5" />
          </Svg>
          Renouveler
        </a>

        <button onClick={handleLogout} disabled={loggingOut} style={{ ...S.pill, opacity: loggingOut ? 0.6 : 1 }}
          className="active:scale-95">
          <Svg size={20}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
          </Svg>
          Déconnecter
        </button>
      </div>

      <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" style={S.support}>
        Un problème ? <span style={S.supportLink}>Contacter le support</span>
      </a>
    </div>
  )
}
