import { useEffect, useState } from 'react'
import { ensureAuth } from './lib/auth'
import Login from './screens/Login'
import { getStreak } from './lib/economy'
import { getKids, createKid, saveKidAge } from './lib/kids'
import AgeGate from './components/AgePicker'
import Nav from './components/Nav'
import Chapters from './screens/Chapters'
import CurrentChapter from './screens/CurrentChapter'
import Home from './screens/Home'
import Revision from './screens/Revision'
import Quiz from './screens/Quiz'
import Rewards from './screens/Rewards'
import ParentZone from './screens/ParentZone'
import PinGate from './screens/PinGate'
import QuizIntro from './screens/QuizIntro'
import Profile from './screens/Profile'
import Heroes from './screens/Heroes'
import { useSubscription } from './lib/useSubscription'
import PostPaymentSetup from './screens/PostPaymentSetup'
import Paywall from './screens/Paywall'
import { LangContext } from './lib/LangContext'
import { KidContext } from './lib/KidContext'
import { getExamsForChapter } from './lib/chapters'

const HIDE_NAV = ['quiz', 'scan', 'quiz_intro']

export default function App() {
  const [authReady, setAuthReady]     = useState(false)
  const [streak, setStreak]           = useState(0)
  const [lang, setLang]               = useState('en')

  // Detect post-payment redirect from Stripe
  const [sessionId] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('session_id') || null
  })
  // Grace period: skip Paywall for 30s after payment while webhook lands
  const [justPaid, setJustPaid] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return !!(params.get('session_id') || params.get('subscribed'))
  })
  useEffect(() => {
    if (justPaid) {
      const params = new URLSearchParams(window.location.search)
      if (params.get('subscribed')) {
        window.history.replaceState({}, '', window.location.pathname)
      }
      const t = setTimeout(() => setJustPaid(false), 30000)
      return () => clearTimeout(t)
    }
  }, [])

  // Sync html element lang + dir for screen readers and SEO
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const [onboarded, setOnboarded]     = useState(null)
  const { isInactive, checked } = useSubscription(onboarded === true)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [tab, setTab]                 = useState('chapters')
  const [pinUnlocked, setPinUnlocked] = useState(false)
  const [parentZoneDefaultTab, setParentZoneDefaultTab] = useState('rewards')
  const [kids, setKids]               = useState([])
  const [activeKid, setActiveKid]     = useState(null)

  const [nav, setNav] = useState({
    screen: 'chapters', chapter: null, exam: null, revisionExams: [],
  })

  useEffect(() => {
    ensureAuth().then(async () => {
      try {
        const { supabase } = await import('./lib/supabaseClient')
        const { data: { user } } = await supabase.auth.getUser()
        if (!user || user.is_anonymous) { setOnboarded(false); return }

        const { data } = await supabase.from('profiles').select('display_name, language').eq('id', user.id).single()
        setOnboarded(!!data?.display_name)
        if (data?.language) setLang(data.language)

        if (data?.display_name) {
          const kidList = await getKids()
          if (kidList.length === 0) {
            const firstKid = await createKid(data.display_name)
            setKids([firstKid])
            setActiveKid(firstKid)
            getStreak(firstKid.id).then(s => setStreak(s.count)).catch(() => {})
          } else {
            setKids(kidList)
            setActiveKid(kidList[0])
            getStreak(kidList[0].id).then(s => setStreak(s.count)).catch(() => {})
          }
        }
      } catch { setOnboarded(false) }
    }).finally(() => setAuthReady(true))
  }, [])

  // When active kid changes, reload streak
  useEffect(() => {
    if (!activeKid) return
    getStreak(activeKid.id).then(s => setStreak(s.count)).catch(() => {})
  }, [activeKid?.id])

  // Post-payment flow
  if (sessionId) {
    return (
      <LangContext.Provider value={lang}>
        <PostPaymentSetup
          sessionId={sessionId}
          onComplete={async ({ kid }) => {
            window.history.replaceState({}, '', window.location.pathname)
            setJustPaid(true)
            if (kid) {
              setKids([kid])
              setActiveKid(kid)
              getStreak(kid.id).then(s => setStreak(s.count)).catch(() => {})
            }
            setAuthReady(true)
            setOnboarded(true)
          }}
        />
      </LangContext.Provider>
    )
  }

  if (!authReady || onboarded === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-gray-100 border-t-duo animate-spin" />
      </div>
    )
  }

  if (!onboarded) {
    return (
      <LangContext.Provider value={lang}>
        <Login
          lang={lang}
          onLanguageChange={setLang}
          onTryFree={() => setShowOnboarding(false)}
          onSuccess={async (setLoginError) => {
            try {
              const { supabase } = await import('./lib/supabaseClient')
              const { data: { user } } = await supabase.auth.getUser()
              if (user) {
                const { data: prof } = await supabase.from('profiles').select('language').eq('id', user.id).single()
                if (prof?.language) setLang(prof.language)
              }
            } catch (e) { console.error(e) }
            try {
              const kidList = await getKids()
              let kid
              if (kidList.length === 0) { kid = await createKid('Kid 1'); setKids([kid]) }
              else { setKids(kidList); kid = kidList[0] }
              setActiveKid(kid)
              getStreak(kid.id).then(s => setStreak(s.count)).catch(() => {})
              setOnboarded(true)
            } catch (e) {
              console.error('Failed to load kids after login:', e)
              setLoginError?.(lang === 'ar' ? 'حدث خطأ ما. حاول مرة أخرى.' : 'Something went wrong. Please try again.')
            }
          }}
        />
      </LangContext.Provider>
    )
  }

  // A child with no age yet: ask once. (undefined = column not there yet, so don't block)
  if (activeKid && activeKid.age === null) {
    return (
      <LangContext.Provider value={lang}>
        <AgeGate
          key={activeKid.id}
          kid={activeKid}
          onSave={async (age) => {
            const updated = await saveKidAge(activeKid.id, age)
            setKids(prev => prev.map(k => k.id === updated.id ? updated : k))
            setActiveKid(updated)
          }}
        />
      </LangContext.Provider>
    )
  }

  const { screen, chapter, exam, revisionExams } = nav

  function go(updates) { setNav(prev => ({ ...prev, ...updates })) }

  function handleTabChange(newTab) {
    setTab(newTab)
    if (newTab !== 'parent_zone') { setPinUnlocked(false); setParentZoneDefaultTab('rewards') }
    go({ screen: newTab, chapter: null, exam: null, revisionExams: [] })
  }

  // After a regeneration, the new exam is ready — navigate into it directly
  // and refresh the revision exam list in the background
  async function handleNewExamReady(newExam) {
    go({ screen: 'quiz_intro', exam: newExam })
    // Refresh revision exams in background so if they go back to Revision list it's up to date
    if (chapter?.id) {
      try {
        const updatedExams = await getExamsForChapter(chapter.id)
        setNav(prev => ({ ...prev, revisionExams: updatedExams }))
      } catch { /* non-fatal */ }
    }
  }

  // refresh streak and coins after a quiz
  function refreshKid() {
    if (!activeKid) return
    getStreak(activeKid.id).then(s => setStreak(s.count)).catch(() => {})
    getKids().then(list => {
      const updated = list.find(k => k.id === activeKid.id)
      if (updated) setActiveKid(updated)
    }).catch(() => {})
  }

  const showNav = !HIDE_NAV.includes(screen)

  const kidContextValue = {
    activeKid,
    kids,
    setActiveKid: (kid) => {
      setActiveKid(kid)
      go({ screen: 'chapters', chapter: null, exam: null, revisionExams: [] })
      setTab('chapters')
    },
    setKids,
  }

  return (
    <LangContext.Provider value={lang}>
      <KidContext.Provider value={kidContextValue}>
        <div className="flex" dir={lang === 'ar' ? 'rtl' : 'ltr'}
          style={{ height: '100dvh', maxWidth: '100vw', width: '100%' }}>

          {showNav && <Nav active={tab} onChange={handleTabChange} streak={streak} />}

          <main
            className={`flex-1 ${showNav ? 'md:ms-56' : ''}`}
            style={{
              height: '100dvh',
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: showNav ? 'calc(64px + env(safe-area-inset-bottom))' : 0,
              minWidth: 0,
              width: '100%',
              overflow: 'hidden',
            }}
          >
            {checked && isInactive && !sessionId && !justPaid ? (
              <Paywall />
            ) : !activeKid && screen !== 'parent_zone' && screen !== 'profile' ? (
              <div className="flex flex-col items-center justify-center gap-6 text-center" style={{ height: '100%' }}>
                <div className="w-12 h-12 rounded-full border-4 border-gray-100 border-t-duo animate-spin" />
                <p className="font-body text-sm text-muted">Loading...</p>
              </div>
            ) : (<>
            {screen === 'chapters' && (
              <Chapters
                kidId={activeKid?.id}
                streak={streak}
                activeKid={activeKid}
                onLeaderboard={() => go({ screen: 'heroes' })}
                onSelectChapter={c => go({ screen: 'current_chapter', chapter: c })}
              />
            )}

            {screen === 'current_chapter' && chapter && (
              <CurrentChapter
                chapter={chapter}
                kidId={activeKid?.id}
                onNew={(c, files) => go({ screen: 'scan', chapter: c, exam: null, scanFiles: files })}
                onSelectExam={e => go({ screen: 'quiz_intro', exam: e })}
                onRevision={(c, exams) => go({ screen: 'revision', chapter: c, revisionExams: exams })}
                onBack={() => go({ screen: 'chapters' })}
              />
            )}

            {screen === 'scan' && (
              <Home
                chapter={chapter}
                initialFiles={nav.scanFiles}
                kidId={activeKid?.id}
                onExamReady={freshExam => go({ screen: 'quiz_intro', exam: freshExam })}
                onBack={() => go({ screen: 'current_chapter' })}
              />
            )}

            {screen === 'revision' && (
              <Revision
                chapter={chapter}
                exams={revisionExams}
                onSelectExam={e => go({ screen: 'quiz_intro', exam: e })}
                onBack={() => go({ screen: 'current_chapter' })}
              />
            )}

            {screen === 'quiz_intro' && exam && (
              <QuizIntro
                exam={exam}
                kidName={activeKid?.name}
                chapterId={chapter?.id}
                kidId={activeKid?.id}
                onStart={() => go({ screen: 'quiz' })}
                onNewExamReady={handleNewExamReady}
                onBack={() => go({ screen: 'current_chapter' })}
              />
            )}

            {screen === 'quiz' && exam && activeKid && (
              <Quiz
                exam={exam}
                kidId={activeKid?.id}
                kidName={activeKid.name}
                chapterId={chapter?.id}
                onDone={() => { go({ screen: 'current_chapter' }); refreshKid() }}
                onNewExam={newExam => { handleNewExamReady(newExam); refreshKid() }}
              />
            )}

            {screen === 'rewards'     && <Rewards kidId={activeKid?.id} onNavigateToParentZone={() => { setParentZoneDefaultTab('claims'); setTab('parent_zone'); go({ screen: 'parent_zone' }) }} />}

            {screen === 'parent_zone' && !pinUnlocked && (
              <PinGate onSuccess={() => setPinUnlocked(true)} onBack={() => go({ screen: 'chapters' })} />
            )}
            {screen === 'parent_zone' && pinUnlocked && <ParentZone defaultTab={parentZoneDefaultTab} />}

            {screen === 'profile' && (
              <Profile
                onLogout={() => {
                  setOnboarded(false)
                  setKids([])
                  setActiveKid(null)
                }}
                onLanguageChange={setLang}
              />
            )}

            {screen === 'heroes' && (
              <Heroes
                totalDays={streak}
                onBack={() => go({ screen: 'chapters' })}
              />
            )}
          </>
          )}

          </main>

        </div>
      </KidContext.Provider>
    </LangContext.Provider>
  )
}
