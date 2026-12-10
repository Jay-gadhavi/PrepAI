import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import {
  Terminal,
  Mic,
  Send,
  Check,
  ChevronRight,
  Loader2,
  MicOff,
  Upload,
  AlertCircle,
  Copy,
} from 'lucide-react'
import { API_BASE_URL } from '../api'

export function MockInterview({ questions, analysisId, onNotify }) {
  const activeQuestions = Array.isArray(questions) ? questions : []
  const hasQuestions = activeQuestions.length > 0
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evalError, setEvalError] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(null)
  const [verdict, setVerdict] = useState(null)
  const [feedback, setFeedback] = useState([])
  const [copiedFeedback, setCopiedFeedback] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [recognition, setRecognition] = useState(null)
  const [roundResults, setRoundResults] = useState([])
  const [roundSummary, setRoundSummary] = useState(null)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [displayScore, setDisplayScore] = useState(0)
  const scorecardRef = useRef(null)
  const scoreBarRef = useRef(null)
  const questionRef = useRef(null)
  const micBtnRef = useRef(null)
  const summaryRef = useRef(null)

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const currentQuestion = hasQuestions ? activeQuestions[currentIdx % activeQuestions.length] : ''

  useEffect(() => {
    setCurrentIdx(0)
    setAnswer('')
    setSubmitted(false)
    setScore(null)
    setVerdict(null)
    setFeedback([])
    setEvalError(null)
    setRoundResults([])
    setRoundSummary(null)
  }, [questions])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        const rec = new SpeechRecognition()
        rec.continuous = true
        rec.interimResults = false
        rec.lang = 'en-US'

        rec.onresult = (event) => {
          let transcript = ''
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              transcript += event.results[i][0].transcript
            }
          }
          const trimmedTranscript = transcript.trim()
          if (trimmedTranscript) {
            setAnswer((prev) => (prev ? `${prev} ${trimmedTranscript}` : trimmedTranscript))
          }
        }

        rec.onerror = () => {
          setIsListening(false)
        }

        rec.onend = () => {
          setIsListening(false)
        }

        setRecognition(rec)

        return () => {
          rec.stop()
        }
      }
    }
  }, [])

  useEffect(() => {
    if (submitted && scorecardRef.current) {
      if (prefersReducedMotion) {
        setDisplayScore(score ?? 0)
        return
      }

      const counter = { val: 0 }
      gsap.to(counter, {
        val: score ?? 0,
        duration: 0.7,
        ease: 'power2.out',
        onUpdate: () => setDisplayScore(Math.round(counter.val)),
      })

      gsap.fromTo(
        scorecardRef.current,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out', clearProps: 'transform,opacity' }
      )

      if (scoreBarRef.current) {
        gsap.fromTo(
          scoreBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.65, ease: 'power3.out' }
        )
      }
    }
  }, [submitted, score, prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion || !hasQuestions || !questionRef.current) return
    gsap.fromTo(
      questionRef.current,
      { x: 14, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [currentIdx, hasQuestions, prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion || !micBtnRef.current) return
    if (isListening) {
      const tween = gsap.to(micBtnRef.current, {
        opacity: 0.65,
        duration: 0.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
      return () => {
        tween.kill()
        if (micBtnRef.current) gsap.set(micBtnRef.current, { opacity: 1 })
      }
    }
  }, [isListening, prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion || !roundSummary || !summaryRef.current) return
    gsap.fromTo(
      summaryRef.current.querySelectorAll('.summary-col'),
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, stagger: 0.08, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [roundSummary, prefersReducedMotion])

  function toggleVoice() {
    if (!recognition) {
      onNotify?.('Speech recognition is not supported in this browser. Please type your answer.')
      return
    }
    if (isListening) {
      recognition.stop()
      setIsListening(false)
    } else {
      recognition.start()
      setIsListening(true)
    }
  }

  async function handleSubmit() {
    if (!answer.trim() || isEvaluating) return
    if (isListening && recognition) {
      recognition.stop()
      setIsListening(false)
    }
    setIsEvaluating(true)
    setEvalError(null)
    setSubmitted(false)

    const token = localStorage.getItem('prepai_token')
    const headers = { 'Content-Type': 'application/json' }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: currentQuestion,
          answer: answer,
          analysisId: analysisId || null,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success || !data.evaluation) {
        throw new Error(data.message || 'Unable to evaluate answer. Please try again.')
      }

      const evalScore = typeof data.evaluation.score === 'number' ? data.evaluation.score : 65
      const evalVerdict =
        data.evaluation.verdict ||
        (evalScore >= 75 ? 'Good' : evalScore >= 50 ? 'Needs Improvement' : 'Unsatisfactory')
      const evalFeedback =
        Array.isArray(data.evaluation.feedback) && data.evaluation.feedback.length > 0
          ? data.evaluation.feedback
          : ['Answer evaluated. Add specific technical details and STAR metrics.']

      setScore(evalScore)
      setVerdict(evalVerdict)
      setFeedback(evalFeedback)
      setRoundResults((prev) => [
        ...prev,
        { question: currentQuestion, score: evalScore, verdict: evalVerdict, feedback: evalFeedback },
      ])
      setSubmitted(true)
    } catch (error) {
      console.error(error)
      setEvalError(error.message || 'Failed to connect to evaluation server.')
    } finally {
      setIsEvaluating(false)
    }
  }

  function handleNextQuestion() {
    if (isListening && recognition) {
      recognition.stop()
      setIsListening(false)
    }
    setSubmitted(false)
    setAnswer('')
    setScore(null)
    setVerdict(null)
    setFeedback([])
    setEvalError(null)
    setCurrentIdx((prev) => (prev + 1) % activeQuestions.length)
  }

  async function handleFinishRound() {
    if (roundResults.length === 0) return
    setIsSummarizing(true)
    try {
      const token = localStorage.getItem('prepai_token')
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`

      const res = await fetch(`${API_BASE_URL}/api/interview-summary`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ results: roundResults }),
      })
      const data = await res.json()
      if (res.ok && data.success && data.summary) {
        setRoundSummary(data.summary)
        onNotify?.('Interview round summary generated.')
      }
    } catch (err) {
      console.error('Summary error:', err)
      onNotify?.('Unable to generate round summary.')
    } finally {
      setIsSummarizing(false)
    }
  }

  function handleCopyFeedback() {
    if (!feedback.length) return
    const text = `Question: ${currentQuestion}\nScore: ${score}% (${verdict})\nFeedback:\n- ${feedback.join('\n- ')}`
    navigator.clipboard?.writeText(text)
    setCopiedFeedback(true)
    onNotify?.('Evaluation feedback copied to clipboard.')
    setTimeout(() => setCopiedFeedback(false), 2000)
  }

  if (!hasQuestions) {
    return (
      <section id="practice" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <div className="mb-8 border-b border-[var(--border)] pb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
            Mock Interview Terminal
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Tailored technical and behavioral rounds with live scoring.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
          <Terminal className="mb-3 h-6 w-6 text-[var(--text-muted)]" />
          <p className="font-display text-base font-semibold text-[var(--text)]">
            Upload your resume to unlock tailored questions
          </p>
          <p className="mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
            Once your PDF is analyzed, role-specific technical and HR questions will load here automatically.
          </p>
          <a
            href="#upload-section"
            onClick={(e) => {
              e.preventDefault()
              document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }}
            className="mt-5 inline-flex items-center gap-2 bg-[var(--text)] px-4 py-2 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-85"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Resume
          </a>
        </div>
      </section>
    )
  }

  return (
    <section id="practice" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
            Mock Interview Terminal
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Tailored to your uploaded resume · Press <kbd className="border border-[var(--border)] px-1.5 py-0.5 font-mono-tech text-[11px]">Ctrl + Enter</kbd> to submit.
          </p>
        </div>
        <span className="font-mono-tech text-xs text-[var(--accent)]">
          Question {currentIdx + 1} of {activeQuestions.length}
        </span>
      </div>

      <div className="grid border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-12">
        {/* Question + Response */}
        <div className="border-b border-[var(--border)] p-6 lg:col-span-7 lg:border-r lg:border-b-0">
          <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            Prompt
          </p>
          <p ref={questionRef} className="mt-2 text-base font-medium leading-relaxed text-[var(--text)]">
            {currentQuestion}
          </p>

          <div className="mt-6">
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              rows={6}
              placeholder="Write your technical or STAR response here, or use voice dictation…"
              className="w-full resize-none border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--text)] focus:outline-none"
            />

            {evalError && (
              <div className="mt-3 flex items-center gap-2 border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-500">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                ref={micBtnRef}
                type="button"
                onClick={toggleVoice}
                className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold transition-colors active:scale-[0.98] ${
                  isListening
                    ? 'border-red-500 bg-red-500/10 text-red-500'
                    : 'border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text)] hover:border-[var(--text)]'
                }`}
              >
                {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {isListening ? 'Stop Dictation' : 'Voice Answer'}
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isEvaluating || !answer.trim()}
                className="inline-flex items-center gap-2 bg-[var(--text)] px-5 py-2 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-85 active:scale-[0.98] disabled:opacity-50"
              >
                {isEvaluating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Evaluating…
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Submit Answer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Scorecard */}
        <div className="p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
              Evaluation Scorecard
            </p>
            {submitted && feedback.length > 0 && (
              <button
                type="button"
                onClick={handleCopyFeedback}
                className="inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
              >
                {copiedFeedback ? <Check className="h-3 w-3 text-[var(--accent)]" /> : <Copy className="h-3 w-3" />}
                {copiedFeedback ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>

          {isEvaluating ? (
            <div className="mt-6 space-y-3 animate-pulse">
              <div className="h-10 w-24 bg-[var(--surface-muted)]" />
              <div className="h-1.5 w-full bg-[var(--surface-muted)]" />
              <div className="h-3 w-full bg-[var(--surface-muted)]" />
              <div className="h-3 w-5/6 bg-[var(--surface-muted)]" />
              <div className="h-3 w-4/6 bg-[var(--surface-muted)]" />
            </div>
          ) : submitted && score !== null ? (
            <div ref={scorecardRef} className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="font-mono-tech text-4xl font-bold text-[var(--text)]">
                  {displayScore}%
                </span>
                {verdict && (
                  <span
                    className={`font-mono-tech text-xs font-semibold uppercase ${
                      score >= 75
                        ? 'text-[var(--accent)]'
                        : score >= 50
                        ? 'text-amber-500'
                        : 'text-red-500'
                    }`}
                  >
                    {verdict}
                  </span>
                )}
              </div>

              <div className="mt-3 h-1.5 w-full bg-[var(--surface-muted)]">
                <div
                  ref={scoreBarRef}
                  className={`h-full ${
                    score >= 75 ? 'bg-[var(--accent)]' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>

              <ul className="mt-5 space-y-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                {feedback.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="flex w-full items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--surface-muted)] py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--text)]"
                >
                  Next Question
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>

                {roundResults.length > 0 && (
                  <button
                    type="button"
                    onClick={handleFinishRound}
                    disabled={isSummarizing}
                    className="flex w-full items-center justify-center gap-1.5 bg-[var(--text)] py-2 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-85 disabled:opacity-50"
                  >
                    {isSummarizing
                      ? 'Generating Summary…'
                      : `Finish & View Summary (${roundResults.length} answered)`}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-6 border border-dashed border-[var(--border)] px-4 py-12 text-center text-xs text-[var(--text-muted)]">
              Submit your answer to receive real-time scoring and STAR feedback.
            </div>
          )}
        </div>
      </div>

      {/* Round Summary */}
      {roundSummary && (
        <div ref={summaryRef} className="mt-6 border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
                Interview Round Summary
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--text)]">
                {roundSummary.verdict} — {roundSummary.overallScore}%
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setRoundSummary(null)
                setRoundResults([])
                handleNextQuestion()
              }}
              className="border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]"
            >
              Start New Round
            </button>
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div className="summary-col">
              <p className="mb-2 font-mono-tech text-xs font-semibold uppercase text-[var(--accent)]">
                Strengths
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                {(roundSummary.strengths || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="summary-col">
              <p className="mb-2 font-mono-tech text-xs font-semibold uppercase text-amber-500">
                Improvements
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                {(roundSummary.improvements || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="summary-col">
              <p className="mb-2 font-mono-tech text-xs font-semibold uppercase text-[var(--text)]">
                Next Steps
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                {(roundSummary.nextSteps || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
