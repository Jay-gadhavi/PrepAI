import { useState, useRef, useEffect } from 'react'
import gsap from 'gsap'
import { UploadCloud, FileText, Loader2, AlertCircle, Sparkles } from 'lucide-react'
import { API_BASE_URL } from '../api'

export function ResumeUpload({
  onAnalysisStart,
  onAnalysisComplete,
  onError,
  onNotify,
  onTrySample,
  isAnalyzing = false,
}) {
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState(null)
  const [loadingStep, setLoadingStep] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)
  const [targetRole, setTargetRole] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [interviewMode, setInterviewMode] = useState('mixed')
  const [difficulty, setDifficulty] = useState('mid')

  const inputRef = useRef(null)
  const progressRef = useRef(null)
  const dropzoneRef = useRef(null)
  const scanLineRef = useRef(null)
  const checkPathRef = useRef(null)

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (prefersReducedMotion) return
    if ((loadingStep || isAnalyzing) && progressRef.current) {
      gsap.fromTo(
        progressRef.current,
        { scaleX: 0.08 },
        { scaleX: 0.92, transformOrigin: 'left center', duration: 3.5, ease: 'power1.out' }
      )
    }
    if ((loadingStep || isAnalyzing) && scanLineRef.current) {
      const tween = gsap.fromTo(
        scanLineRef.current,
        { top: '0%', opacity: 0.7 },
        { top: '100%', opacity: 0.15, duration: 1.5, repeat: -1, yoyo: true, ease: 'sine.inOut' }
      )
      return () => tween.kill()
    }
  }, [loadingStep, isAnalyzing, prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion || !dropzoneRef.current) return
    gsap.to(dropzoneRef.current, {
      scale: dragging ? 1.01 : 1,
      duration: 0.2,
      ease: 'power2.out',
    })
  }, [dragging, prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion || !fileName || loadingStep || errorMsg || !checkPathRef.current) return
    const len = checkPathRef.current.getTotalLength?.() || 32
    gsap.fromTo(
      checkPathRef.current,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }
    )
  }, [fileName, loadingStep, errorMsg, prefersReducedMotion])

  async function handleFiles(files) {
    if (!files || files.length === 0) return
    const file = files[0]
    setFileName(file.name)
    setErrorMsg(null)

    if (onAnalysisStart) onAnalysisStart()

    try {
      setLoadingStep('Extracting & validating PDF text…')
      const formData = new FormData()
      formData.append('resume', file)

      const uploadRes = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      })

      const uploadData = await uploadRes.json()

      if (!uploadRes.ok || !uploadData.success || !uploadData.extractedText) {
        throw new Error(uploadData.message || 'Failed to parse resume PDF.')
      }

      const extractedText = uploadData.extractedText
      setLoadingStep('Reviewing skills, ATS bullets & preparing interview…')

      const token = localStorage.getItem('prepai_token')
      const headers = { 'Content-Type': 'application/json' }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const [analyzeRes, questionsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/analyze`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            resumeText: extractedText,
            fileName: file.name,
            targetRole,
            jobDescription,
          }),
        }),
        fetch(`${API_BASE_URL}/api/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText: extractedText,
            targetRole,
            mode: interviewMode,
            difficulty,
          }),
        }),
      ])

      const analyzeData = await analyzeRes.json()
      const questionsData = await questionsRes.json()

      if (!analyzeRes.ok || !analyzeData.success || !analyzeData.analysis) {
        throw new Error(analyzeData.message || 'Resume analysis failed. Please try again.')
      }

      let parsedQuestions = []
      if (questionsRes.ok && questionsData.success) {
        if (Array.isArray(questionsData.questions)) {
          parsedQuestions = questionsData.questions
        } else if (typeof questionsData.questions === 'string') {
          parsedQuestions = questionsData.questions
            .split('\n')
            .map((q) => q.replace(/^\d+[\.\)]\s*/, '').trim())
            .filter((q) => q.length > 5)
        }
      }

      if (analyzeData.analysisId && parsedQuestions.length > 0) {
        fetch(`${API_BASE_URL}/api/history/${analyzeData.analysisId}/questions`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ questions: parsedQuestions }),
        }).catch((err) => console.warn('Failed to persist questions:', err))
      }

      setLoadingStep(null)
      onNotify?.(`Review ready for "${file.name}" (${parsedQuestions.length} questions generated).`)

      if (onAnalysisComplete) {
        onAnalysisComplete({
          fileName: file.name,
          targetRole,
          extractedText,
          analysis: analyzeData.analysis,
          analysisId: analyzeData.analysisId,
          questions: parsedQuestions,
        })
      }
    } catch (err) {
      console.error(err)
      setLoadingStep(null)
      const msg = err.message || 'Failed to connect to backend server.'
      setErrorMsg(msg)
      onNotify?.(msg)
      if (onError) onError(msg)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text)] sm:text-4xl">
          Review your resume &amp; rehearse the interview
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
          Upload a PDF resume to get inline bullet rewrites, job-description skill matching, and a
          tailored mock interview.
        </p>
      </div>

      {/* Dropzone Card */}
      <div
        ref={dropzoneRef}
        role="button"
        tabIndex={0}
        onClick={() => !isAnalyzing && !loadingStep && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !isAnalyzing && !loadingStep) {
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (!isAnalyzing && !loadingStep) {
            handleFiles(e.dataTransfer.files)
          }
        }}
        className={`relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-12 text-center shadow-sm transition-colors ${
          dragging
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--accent)]'
        }`}
      >
        {(loadingStep || isAnalyzing) && (
          <>
            <div className="absolute inset-x-0 top-0 h-1 bg-[var(--surface-muted)]">
              <div ref={progressRef} className="h-full w-full bg-[var(--accent)]" />
            </div>
            <div
              ref={scanLineRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-[var(--accent)]/40"
            />
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
        />

        {loadingStep || isAnalyzing ? (
          <>
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-[var(--accent)]" />
            <p className="font-display text-base font-semibold text-[var(--text)]">
              Analyzing your resume…
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {loadingStep || 'Processing with AI…'}
            </p>
          </>
        ) : fileName && !errorMsg ? (
          <>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mb-3 h-8 w-8 text-[var(--success)]"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" className="opacity-25" />
              <path ref={checkPathRef} d="m8.5 12.5 2.5 2.5 5-5" />
            </svg>
            <p className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text)]">
              <FileText className="h-4 w-4 text-[var(--accent)]" />
              {fileName}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Click or drop a different PDF to re-analyze.
            </p>
          </>
        ) : (
          <>
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <UploadCloud className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <p className="font-display text-base font-semibold text-[var(--text)]">
              Drop your resume PDF here, or{' '}
              <span className="text-[var(--accent)] underline underline-offset-4">browse</span>
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Supports standard PDF resumes up to 10MB
            </p>

            {errorMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-500">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Role & Job Description Options */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--text)]">
            Optional: Tailor to a specific role
          </p>
          {onTrySample && (
            <button
              type="button"
              onClick={onTrySample}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Preview with sample resume
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Target Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Frontend Intern"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Interview Mode
            </label>
            <select
              value={interviewMode}
              onChange={(e) => setInterviewMode(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="mixed">Mixed (Tech + HR)</option>
              <option value="technical">Technical Only</option>
              <option value="hr">HR / Behavioral</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Experience Level
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="junior">Junior / Intern</option>
              <option value="mid">Mid-Level</option>
              <option value="senior">Senior</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Job Description (for skill-gap &amp; ATS keyword matching)
            </label>
            <textarea
              rows={2}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste key requirements from the job posting…"
              className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
