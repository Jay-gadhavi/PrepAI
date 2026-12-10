import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import {
  MessageSquare,
  Send,
  Check,
  ChevronRight,
  Loader2,
  AlertCircle,
  Copy,
} from 'lucide-react'
import { API_BASE_URL } from '../api'

export function MockInterview({ questions, analysisId, onNotify, onGoToUpload }) {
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
  const [roundResults, setRoundResults] = useState([])
  const [roundSummary, setRoundSummary] = useState(null)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [displayScore, setDisplayScore] = useState(0)

  const scorecardRef = useRef(null)
  const scoreBarRef = useRef(null)
  const questionRef = useRef(null)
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
    if (prefersReducedMotion || !roundSummary || !summaryRef.current) return
    gsap.fromTo(
      summaryRef.current.querySelectorAll('.summary-col'),
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, stagger: 0.08, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [roundSummary, prefersReducedMotion])

  async function handleSubmit() {
    if (!answer.trim() || isEvaluating) return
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
          answer,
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
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm">
        <MessageSquare className="mx-auto mb-3 h-8 w-8 text-[var(--text-muted)]" />
        <h2 className="font-display text-lg font-semibold text-[var(--text)]">
          No interview questions loaded yet
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
          Upload a PDF resume (or try the sample) in Stage 1 to generate role-specific technical and behavioral questions.
        </p>
        {onGoToUpload && (
          <button
            type="button"
            onClick={onGoToUpload}
            className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
          >
            Go to Upload
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Main 1-on-1 Interview Room Card */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Question + Response */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[var(--accent)]">
              Question {currentIdx + 1} of {activeQuestions.length}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              <kbd className="rounded border border-[var(--border)] px-1.5 py-0.5 font-mono-tech">
                Ctrl + Enter
              </kbd>{' '}
              to submit
            </span>
          </div>

          <p
            ref={questionRef}
            className="mt-5 font-display text-lg font-semibold leading-relaxed text-[var(--text)]"
          >
            {currentQuestion}
          </p>

          <div className="mt-5">
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              rows={7}
              placeholder="Write your technical or STAR response here…"
              className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />

            {evalError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-500">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-end">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isEvaluating || !answer.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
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

        {/* Right: Evaluation Scorecard */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text)]">
              Live Feedback
            </h3>
            {submitted && feedback.length > 0 && (
              <button
                type="button"
                onClick={handleCopyFeedback}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
              >
                {copiedFeedback ? (
                  <>
                    <Check className="h-3 w-3 text-[var(--success)]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>

          {isEvaluating ? (
            <div className="mt-6 space-y-3 animate-pulse">
              <div className="h-10 w-24 rounded-lg bg-[var(--surface-muted)]" />
              <div className="h-2 w-full rounded-full bg-[var(--surface-muted)]" />
              <div className="h-3 w-full rounded bg-[var(--surface-muted)]" />
              <div className="h-3 w-5/6 rounded bg-[var(--surface-muted)]" />
              <div className="h-3 w-4/6 rounded bg-[var(--surface-muted)]" />
            </div>
          ) : submitted && score !== null ? (
            <div ref={scorecardRef} className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-4xl font-bold text-[var(--text)]">
                  {displayScore}%
                </span>
                {verdict && (
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      score >= 75
                        ? 'bg-[var(--success-soft)] text-[var(--success)]'
                        : score >= 50
                        ? 'bg-amber-500/10 text-amber-500'
                        : 'bg-red-500/10 text-red-500'
                    }`}
                  >
                    {verdict}
                  </span>
                )}
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div
                  ref={scoreBarRef}
                  className={`h-full rounded-full ${
                    score >= 75 ? 'bg-[var(--success)]' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--border-strong)]"
                >
                  Next Question
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>

                {roundResults.length > 0 && (
                  <button
                    type="button"
                    onClick={handleFinishRound}
                    disabled={isSummarizing}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--text)] py-2.5 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {isSummarizing
                      ? 'Generating Summary…'
                      : `Finish & View Summary (${roundResults.length} answered)`}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-14 text-center text-xs text-[var(--text-muted)]">
              Submit your response to see real-time scoring and STAR coaching notes.
            </div>
          )}
        </div>
      </div>

      {/* Round Summary */}
      {roundSummary && (
        <div
          ref={summaryRef}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Interview Round Summary
              </p>
              <h3 className="mt-0.5 font-display text-2xl font-bold text-[var(--text)]">
                {roundSummary.verdict} · {roundSummary.overallScore}%
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setRoundSummary(null)
                setRoundResults([])
                handleNextQuestion()
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--border-strong)]"
            >
              Start New Round
            </button>
          </div>

          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div className="summary-col">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--success)]">
                Strengths
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                {(roundSummary.strengths || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="summary-col">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-500">
                Improvements
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                {(roundSummary.improvements || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="summary-col">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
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
    </div>
  )
}
