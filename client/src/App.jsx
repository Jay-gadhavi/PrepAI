import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ChevronDown, ArrowUp, X, Upload, FileSearch, MessageSquare } from 'lucide-react'
import { API_BASE_URL } from './api'
import { Navbar } from './components/Navbar'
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
    a: 'Each response is graded for technical accuracy, relevance, and STAR structure, followed by an end-of-round summary.',
  },
]

const samplePayload = {
  fileName: 'Sample_Frontend_Intern_Resume.pdf',
  targetRole: 'Frontend Developer Intern',
  extractedText: `JAY GADHAVI
Frontend Developer · Vadodara, India

SUMMARY
Computer Science undergraduate focused on responsive web interfaces, component architecture, and RESTful integrations using React, JavaScript, and Node.js.

TECHNICAL SKILLS
HTML5, CSS3 (Flexbox & Grid), JavaScript (ES6+), React, Tailwind CSS, GSAP, Node.js, Express, MongoDB, Git

EXPERIENCE
Web Development Intern — Local Tech Studio (May 2025 – Aug 2025)
- Built responsive landing pages and interactive dashboards with CSS Grid and React.
- Connected frontend forms to Express REST APIs and improved Lighthouse performance scores.

PROJECTS
PrepAI — AI Resume Review & Mock Interview Studio
- Built a full-stack React + Node.js application with PDF parsing and real-time answer evaluation.
- Implemented GSAP transitions, accessible keyboard shortcuts, and dark/light theme support.`,
  analysis: {
    skills: [
      { name: 'React', score: 88 },
      { name: 'JavaScript', score: 86 },
      { name: 'CSS3 Grid & Flex', score: 84 },
      { name: 'GSAP Animations', score: 78 },
      { name: 'Node.js & Express', score: 74 },
      { name: 'Automated Testing', score: 45 },
    ],
    strengths: [
      'Solid foundation in React, modern JavaScript, and CSS Grid/Flexbox',
      'Hands-on experience integrating REST APIs and GSAP motion',
      'Clear project ownership with full-stack context',
    ],
    weaknesses: ['Automated frontend testing (Vitest / Playwright)'],
    missingSkills: ['TypeScript', 'Component Unit Testing'],
    recommendations: [
      'Quantify Lighthouse or load-time gains in your internship bullets',
      'Add TypeScript types or unit tests to one flagship React project',
      'Prepare a 60-second walkthrough of a tricky UI state or layout bug you solved',
    ],
    atsTips: [
      'Include exact role keywords such as "CSS3", "Responsive Design", and "REST APIs".',
      'Lead every experience bullet with an action verb and measurable outcome.',
      'Keep section headings standard (Summary, Skills, Experience, Projects).',
    ],
    bulletImprovements: [
      {
        original: 'Connected frontend forms to Express REST APIs and improved Lighthouse performance scores.',
        improved:
          'Integrated React form workflows with Express REST APIs and optimized asset loading, lifting Lighthouse performance from 72 to 94.',
        reason: 'Replaces vague phrasing with concrete before/after metrics.',
      },
    ],
  },
  questions: [
    'Walk me through how you structured CSS Grid and Flexbox layouts in your internship project to stay responsive across viewports.',
    'How do you avoid unnecessary React re-renders when managing form state and API responses?',
    'Explain a GSAP animation you implemented and how you handled cleanup or reduced-motion preferences.',
    'HR Question: Tell me about a piece of design feedback you disagreed with at first and how you collaborated to resolve it.',
  ],
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('prepai_theme') || 'light'
    }
    return 'light'
  })
  const [stage, setStage] = useState('upload') // 'upload' | 'review' | 'interview'
  const [user, setUser] = useState(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [historyCount, setHistoryCount] = useState(0)
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)

  const [fileName, setFileName] = useState(null)
  const [targetRole, setTargetRole] = useState('')
  const [extractedText, setExtractedText] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [analysisId, setAnalysisId] = useState(null)
  const [questions, setQuestions] = useState([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const [toast, setToast] = useState(null)
  const [openFaq, setOpenFaq] = useState(0)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [cookieDismissed, setCookieDismissed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('prepai_cookie_ok') === '1'
    }
    return false
  })

  const toastRef = useRef(null)
  const stageRef = useRef(null)
  const faqAnswerRefs = useRef({})

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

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
    if (prefersReducedMotion || !stageRef.current) return
    gsap.fromTo(
      stageRef.current,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [stage, prefersReducedMotion])

  useEffect(() => {
    if (!toast || !toastRef.current || prefersReducedMotion) return
    gsap.fromTo(
      toastRef.current,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [toast, prefersReducedMotion])

  useEffect(() => {
    if (openFaq < 0) return
    const el = faqAnswerRefs.current[openFaq]
    if (!el || prefersReducedMotion) return
    gsap.fromTo(
      el,
      { height: 0, opacity: 0 },
      { height: 'auto', opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'height' }
    )
  }, [openFaq, prefersReducedMotion])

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
    setHistoryCount(0)
    triggerToast('Signed out.')
  }

  function handleAnalysisComplete(data) {
    setFileName(data.fileName || 'resume.pdf')
    setTargetRole(data.targetRole || '')
    setExtractedText(data.extractedText || '')
    setAnalysis(data.analysis)
    if (data.analysisId) setAnalysisId(data.analysisId)
    if (data.questions && data.questions.length > 0) {
      setQuestions(data.questions)
    }
    setIsAnalyzing(false)
    setHistoryRefreshKey((k) => k + 1)
    setStage('review')
  }

  function handleTrySample() {
    setFileName(samplePayload.fileName)
    setTargetRole(samplePayload.targetRole)
    setExtractedText(samplePayload.extractedText)
    setAnalysis(samplePayload.analysis)
    setAnalysisId(null)
    setQuestions(samplePayload.questions)
    setStage('review')
    triggerToast('Loaded sample resume review.')
  }

  async function handleLoadSavedAnalysis(savedItem) {
    setFileName(savedItem.fileName || 'resume.pdf')
    setTargetRole(savedItem.targetRole || '')
    setExtractedText(savedItem.extractedText || '')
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
    const savedQuestions = Array.isArray(savedItem.questions) ? savedItem.questions : []
    setQuestions(savedQuestions)
    setStage('review')
    triggerToast(`Loaded "${savedItem.fileName || 'resume.pdf'}".`)

    if (savedQuestions.length === 0 && savedItem.extractedText && savedItem.extractedText.length >= 50) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText: savedItem.extractedText,
            targetRole: savedItem.targetRole || '',
          }),
        })
        const data = await res.json()
        if (res.ok && data.success && Array.isArray(data.questions)) {
          setQuestions(data.questions)
        }
      } catch (err) {
        console.error('Failed to load questions for saved analysis:', err)
      }
    }
  }

  const stages = [
    { id: 'upload', label: '1. Upload', icon: Upload },
    { id: 'review', label: '2. Resume Review', icon: FileSearch },
    { id: 'interview', label: '3. Mock Interview', icon: MessageSquare },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)] transition-colors">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={historyCount}
      />

      <main id="main-content" className="flex-1 px-5 py-8">
        {/* Centered 3-Stage Segmented Control */}
        <div className="mx-auto mb-8 flex max-w-md items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xs">
          {stages.map((s) => {
            const Icon = s.icon
            const active = stage === s.id
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStage(s.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            )
          })}
        </div>

        {/* Active Stage */}
        <div ref={stageRef}>
          {stage === 'upload' && (
            <div className="space-y-12">
              <ResumeUpload
                onAnalysisStart={() => setIsAnalyzing(true)}
                onAnalysisComplete={handleAnalysisComplete}
                onError={() => setIsAnalyzing(false)}
                onNotify={triggerToast}
                onTrySample={handleTrySample}
                isAnalyzing={isAnalyzing}
              />

              {/* Compact FAQ below upload */}
              <section className="mx-auto max-w-3xl pb-8">
                <h2 className="mb-4 font-display text-base font-bold text-[var(--text)]">
                  Frequently Asked Questions
                </h2>
                <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
                  {faqs.map((item, idx) => {
                    const isOpen = openFaq === idx
                    return (
                      <div key={item.q}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-xs font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]/60"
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
            </div>
          )}

          {stage === 'review' && (
            <SkillDashboard
              analysis={analysis}
              extractedText={extractedText}
              fileName={fileName}
              targetRole={targetRole}
              isAnalyzing={isAnalyzing}
              onNotify={triggerToast}
              onGoToInterview={() => setStage('interview')}
              onGoToUpload={() => setStage('upload')}
            />
          )}

          {stage === 'interview' && (
            <MockInterview
              questions={questions}
              analysisId={analysisId}
              onNotify={triggerToast}
              onGoToUpload={() => setStage('upload')}
            />
          )}
        </div>
      </main>

      <Footer />

      <HistoryPanel
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        user={user}
        refreshKey={historyRefreshKey}
        onLoadAnalysis={handleLoadSavedAnalysis}
        onCountChange={setHistoryCount}
        onNotify={triggerToast}
      />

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
          className="fixed right-6 bottom-6 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-md transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {toast && (
        <div
          ref={toastRef}
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs font-medium text-[var(--text)] shadow-lg"
        >
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          <span>{toast}</span>
        </div>
      )}

      {!cookieDismissed && (
        <div className="fixed bottom-4 left-4 z-40 flex max-w-sm items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--text-muted)] shadow-md">
          <span>PrepAI uses local storage only for your theme &amp; auth session.</span>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('prepai_cookie_ok', '1')
              setCookieDismissed(true)
            }}
            aria-label="Dismiss storage notice"
            className="shrink-0 rounded-lg border border-[var(--border)] p-1 text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
