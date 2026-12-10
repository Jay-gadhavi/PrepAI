import { useState, useRef, useEffect } from 'react'
import gsap from 'gsap'
import { UploadCloud, FileText, Loader2, AlertCircle, Eye, EyeOff, Copy, Check } from 'lucide-react'
import { API_BASE_URL } from '../api'

export function ResumeUpload({
  onAnalysisStart,
  onAnalysisComplete,
  onError,
  onNotify,
  isAnalyzing = false,
}) {
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState(null)
  const [extractedPreview, setExtractedPreview] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [copiedText, setCopiedText] = useState(false)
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
  const previewDrawerRef = useRef(null)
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

  useEffect(() => {
    if (prefersReducedMotion || !showPreview || !previewDrawerRef.current) return
    gsap.fromTo(
      previewDrawerRef.current,
      { height: 0, opacity: 0 },
      { height: 'auto', opacity: 1, duration: 0.3, ease: 'power2.out', clearProps: 'height' }
    )
  }, [showPreview, prefersReducedMotion])

  async function handleFiles(files) {
    if (!files || files.length === 0) return
    const file = files[0]
    setFileName(file.name)
    setErrorMsg(null)
    setExtractedPreview(null)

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
      setExtractedPreview(extractedText)

      setLoadingStep('Running AI skill-gap analysis & question generation…')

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

      setLoadingStep(null)
      onNotify?.(`Analyzed "${file.name}" — skill dossier and ${parsedQuestions.length} questions ready.`)

      if (onAnalysisComplete) {
        onAnalysisComplete({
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

  function handleCopyExtracted(e) {
    e.stopPropagation()
    if (!extractedPreview) return
    navigator.clipboard?.writeText(extractedPreview)
    setCopiedText(true)
    onNotify?.('Extracted resume text copied to clipboard.')
    setTimeout(() => setCopiedText(false), 2000)
  }

  return (
    <section id="upload-section" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
            Resume &amp; Role Context
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Optionally specify your target role and job description for tighter skill-gap matching.
          </p>
        </div>
        <span className="font-mono-tech text-xs text-[var(--text-muted)]">
          PDF up to 10MB
        </span>
      </div>

      {/* Role & Interview Configuration */}
      <div className="mb-4 grid gap-4 border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
            Target Role (Optional)
          </label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Frontend Developer Intern"
            className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--text)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
            Interview Mode
          </label>
          <select
            value={interviewMode}
            onChange={(e) => setInterviewMode(e.target.value)}
            className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
          >
            <option value="mixed">Mixed (Technical + HR)</option>
            <option value="technical">Technical Only</option>
            <option value="hr">HR / Behavioral Only</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
            Difficulty Level
          </label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
          >
            <option value="junior">Junior / Intern</option>
            <option value="mid">Mid-Level</option>
            <option value="senior">Senior</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
            Job Description (Optional)
          </label>
          <textarea
            rows={2}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste key requirements from the job posting to benchmark missing skills and ATS keywords..."
            className="w-full resize-none border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--text)] focus:outline-none"
          />
        </div>
      </div>

      {/* Dropzone */}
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
        className={`relative flex cursor-pointer flex-col items-center justify-center border border-dashed px-6 py-14 text-center transition-colors ${
          dragging
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--text)]'
        }`}
      >
        {(loadingStep || isAnalyzing) && (
          <>
            <div className="absolute inset-x-0 top-0 h-0.5 bg-[var(--surface-muted)]">
              <div ref={progressRef} className="h-full w-full bg-[var(--accent)]" />
            </div>
            <div
              ref={scanLineRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[var(--accent)]/50"
            />
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {loadingStep || isAnalyzing ? (
          <>
            <Loader2 className="mb-4 h-7 w-7 animate-spin text-[var(--accent)]" />
            <p className="font-display text-lg font-semibold text-[var(--text)]">
              Analyzing Resume…
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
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
              className="mb-3 h-7 w-7 text-[var(--accent)]"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" className="opacity-30" />
              <path ref={checkPathRef} d="m8.5 12.5 2.5 2.5 5-5" />
            </svg>
            <p className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text)]">
              <FileText className="h-4 w-4 text-[var(--text-muted)]" />
              {fileName}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Parsed &amp; analyzed. Click or drop another PDF to re-run.
            </p>

            {extractedPreview && (
              <div className="mt-4 flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowPreview(!showPreview)
                    }}
                    className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                  >
                    {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPreview ? 'Hide Extracted Text' : 'Preview Extracted Text'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyExtracted}
                    className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                  >
                    {copiedText ? <Check className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedText ? 'Copied' : 'Copy Text'}
                  </button>
                </div>

                {showPreview && (
                  <div
                    ref={previewDrawerRef}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-4 max-h-56 w-full max-w-3xl overflow-y-auto border border-[var(--border)] bg-[var(--bg)] p-4 text-left font-mono-tech text-xs text-[var(--text-muted)]"
                  >
                    <pre className="whitespace-pre-wrap">{extractedPreview}</pre>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <UploadCloud className="mb-4 h-7 w-7 text-[var(--text-muted)]" strokeWidth={1.75} />
            <p className="font-display text-lg font-semibold text-[var(--text)]">
              Drag &amp; drop your resume PDF
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              or{' '}
              <span className="font-semibold text-[var(--text)] underline underline-offset-4">
                browse local files
              </span>
            </p>

            {errorMsg && (
              <div className="mt-4 flex items-center gap-2 border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs text-red-500">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
