import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ChevronDown, ArrowUp, X } from 'lucide-react'
import { API_BASE_URL } from './api'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { ResumeUpload } from './components/ResumeUpload'
import { SkillDashboard } from './components/SkillDashboard'
import { MockInterview } from './components/MockInterview'
import { HistoryPanel } from './components/HistoryPanel'
import { Footer } from './components/Footer'
import { AuthModal } from './components/AuthModal'

const faqs = [
  {
    q: 'How does job-description matching work?',
    a: 'When you enter a target role or paste a job description alongside your PDF resume, PrepAI benchmarks your skills against those requirements to surface missing competencies and tailor interview questions.',
  },
  {
    q: 'Is my resume PDF stored on the server?',
    a: 'Uploaded PDFs are parsed and immediately deleted from disk. If you sign in, only your structured analysis summary and practice scores are saved to your account.',
  },
  {
    q: 'How are mock interview answers evaluated?',
    a: 'Each response is graded for technical accuracy, relevance, and STAR structure. You can answer via text or browser speech dictation, then generate a full round summary.',
  },
]

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('prepai_theme') || 'light'
    }
    return 'light'
  })
  const [user, setUser] = useState(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [analysisId, setAnalysisId] = useState(null)
  const [questions, setQuestions] = useState([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)
  const [toast, setToast] = useState(null)
  const [openFaq, setOpenFaq] = useState(0)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const toastRef = useRef(null)
  const faqAnswerRefs = useRef({})
  const [cookieDismissed, setCookieDismissed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('prepai_cookie_ok') === '1'
    }
    return false
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('prepai_theme', theme)
  }, [theme])

  useEffect(() => {
    function onKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.key.toLowerCase() === 't') {
        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    function onScroll() {
      setShowBackToTop(window.scrollY > 360)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const savedUser = localStorage.getItem('prepai_user')
    const token = localStorage.getItem('prepai_token')
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser))
        fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.success && data.user) {
              setUser(data.user)
            } else {
              handleLogout()
            }
          })
          .catch((err) => console.error(err))
      } catch (e) {
        handleLogout()
      }
    }
  }, [])

  useEffect(() => {
    if (!toast || !toastRef.current) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    gsap.fromTo(
      toastRef.current,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [toast])

  useEffect(() => {
    if (openFaq < 0) return
    const el = faqAnswerRefs.current[openFaq]
    if (!el) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    gsap.fromTo(
      el,
      { height: 0, opacity: 0 },
      { height: 'auto', opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'height' }
    )
  }, [openFaq])

  function triggerToast(message) {
    setToast(message)
    setTimeout(() => {
      setToast((current) => (current === message ? null : current))
    }, 3400)
  }

  function handleLogout() {
    localStorage.removeItem('prepai_token')
    localStorage.removeItem('prepai_user')
    setUser(null)
    triggerToast('Signed out.')
  }

  function handleAnalysisComplete(data) {
    setAnalysis(data.analysis)
    if (data.analysisId) setAnalysisId(data.analysisId)
    if (data.questions && data.questions.length > 0) {
      setQuestions(data.questions)
    }
    setIsAnalyzing(false)
    setHistoryRefreshKey((k) => k + 1)

    setTimeout(() => {
      document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  function handleLoadSavedAnalysis(savedItem) {
    setAnalysis({
      skills: savedItem.skills || [],
      strengths: savedItem.strengths || [],
      weaknesses: savedItem.weaknesses || [],
      missingSkills: savedItem.missingSkills || [],
      recommendations: savedItem.recommendations || [],
      atsTips: savedItem.atsTips || [],
      bulletImprovements: savedItem.bulletImprovements || [],
    })
    setAnalysisId(savedItem._id)
    triggerToast(`Loaded saved analysis for "${savedItem.fileName || 'resume.pdf'}".`)
    document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main id="main-content">
        <Hero />

        <ResumeUpload
          onAnalysisStart={() => setIsAnalyzing(true)}
          onAnalysisComplete={handleAnalysisComplete}
          onError={() => setIsAnalyzing(false)}
          onNotify={triggerToast}
          isAnalyzing={isAnalyzing}
        />

        <SkillDashboard
          analysis={analysis}
          isAnalyzing={isAnalyzing}
          onNotify={triggerToast}
        />

        <MockInterview
          questions={questions}
          analysisId={analysisId}
          onNotify={triggerToast}
        />

        <HistoryPanel
          user={user}
          refreshKey={historyRefreshKey}
          onLoadAnalysis={handleLoadSavedAnalysis}
          onNotify={triggerToast}
        />

        {/* Expandable FAQs */}
        <section id="faq" className="mx-auto max-w-4xl px-6 pb-20 pt-8">
          <h2 className="mb-6 font-display text-2xl font-bold text-[var(--text)]">
            Questions &amp; Answers
          </h2>
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      ref={(el) => {
                        faqAnswerRefs.current[idx] = el
                      }}
                      className="overflow-hidden px-5 pb-4 text-xs leading-relaxed text-[var(--text-muted)]"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <Footer />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(u) => {
          setUser(u)
          triggerToast(`Signed in as ${u.name}.`)
        }}
      />

      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed right-6 bottom-6 z-40 flex h-10 w-10 items-center justify-center border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-sm transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {toast && (
        <div
          ref={toastRef}
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs font-medium text-[var(--text)] shadow-md"
        >
          <span className="h-2 w-2 bg-[var(--accent)]" />
          <span>{toast}</span>
        </div>
      )}

      {!cookieDismissed && (
        <div className="fixed bottom-4 left-4 z-40 flex max-w-sm items-center gap-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--text-muted)] shadow-sm">
          <span>PrepAI uses local storage only for your theme &amp; auth session.</span>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('prepai_cookie_ok', '1')
              setCookieDismissed(true)
            }}
            aria-label="Dismiss storage notice"
            className="shrink-0 border border-[var(--border)] p-1 text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
