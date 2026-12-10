import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Check, Copy, FileText, ArrowRight, AlertCircle, Sparkles } from 'lucide-react'

function categorizeSkills(rawSkills) {
  if (!rawSkills || rawSkills.length === 0) return []

  const domains = [
    {
      name: 'Frontend & UI',
      keywords: ['react', 'html', 'css', 'javascript', 'typescript', 'tailwind', 'redux', 'next', 'vue', 'frontend', 'ui', 'ux'],
      skills: [],
      scores: [],
    },
    {
      name: 'Backend & APIs',
      keywords: ['node', 'express', 'python', 'java', 'c++', 'rest', 'api', 'graphql', 'backend', 'server', 'jwt', 'auth'],
      skills: [],
      scores: [],
    },
    {
      name: 'Databases & Data',
      keywords: ['mongo', 'mongodb', 'sql', 'postgresql', 'mysql', 'database', 'redis', 'mongoose', 'data'],
      skills: [],
      scores: [],
    },
    {
      name: 'DevOps & Tooling',
      keywords: ['docker', 'git', 'github', 'aws', 'ci/cd', 'cloud', 'devops', 'kubernetes', 'jira', 'azure', 'testing'],
      skills: [],
      scores: [],
    },
    {
      name: 'Core Engineering',
      keywords: ['algorithm', 'structure', 'system design', 'agile', 'project management', 'problem solving', 'scrum', 'documentation'],
      skills: [],
      scores: [],
    },
  ]

  rawSkills.forEach((item, idx) => {
    const name = typeof item === 'object' && item !== null ? item.name || item.skill : String(item)
    const score =
      typeof item === 'object' && typeof item?.score === 'number'
        ? item.score
        : Math.min(95, Math.max(55, 88 - idx * 6))
    const lower = name.toLowerCase()

    let matched = domains.find((d) => d.keywords.some((kw) => lower.includes(kw)))
    if (!matched) {
      matched = domains[4]
    }
    if (!matched.skills.includes(name)) {
      matched.skills.push(name)
      matched.scores.push(score)
    }
  })

  return domains
    .filter((d) => d.skills.length > 0)
    .map((d) => {
      const avg = Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length)
      return {
        name: d.name,
        score: avg,
        subSkills: d.skills,
      }
    })
}

export function SkillDashboard({
  analysis,
  extractedText,
  fileName,
  targetRole,
  isAnalyzing = false,
  onNotify,
  onGoToInterview,
  onGoToUpload,
}) {
  const dashRef = useRef(null)
  const [animatedScore, setAnimatedScore] = useState(0)
  const [copiedIdx, setCopiedIdx] = useState(null)
  const [copiedDoc, setCopiedDoc] = useState(false)

  const structuredSkills = analysis ? categorizeSkills(analysis.skills) : []
  const totalScoreSum = structuredSkills.reduce((acc, curr) => acc + curr.score, 0)
  const readinessScore =
    structuredSkills.length > 0 ? Math.round(totalScoreSum / structuredSkills.length) : 0

  useEffect(() => {
    if (!analysis) {
      setAnimatedScore(0)
      return
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      setAnimatedScore(readinessScore)
      return
    }

    const ctx = gsap.context(() => {
      const counter = { val: 0 }
      gsap.to(counter, {
        val: readinessScore,
        duration: 0.8,
        ease: 'power2.out',
        onUpdate: () => setAnimatedScore(Math.round(counter.val)),
      })

      gsap.fromTo(
        '.review-bar-fill',
        { scaleX: 0 },
        { scaleX: 1, transformOrigin: 'left center', duration: 0.65, stagger: 0.08, ease: 'power3.out' }
      )

      gsap.fromTo(
        '.review-comment',
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.07, ease: 'power2.out', clearProps: 'transform,opacity' }
      )
    }, dashRef)

    return () => ctx.revert()
  }, [analysis, readinessScore])

  function handleCopyBullet(text, idx) {
    if (!text) return
    navigator.clipboard?.writeText(text)
    setCopiedIdx(idx)
    onNotify?.('Rewritten bullet copied to clipboard.')
    setTimeout(() => setCopiedIdx(null), 2000)
  }

  function handleCopyDoc() {
    if (!extractedText) return
    navigator.clipboard?.writeText(extractedText)
    setCopiedDoc(true)
    onNotify?.('Resume text copied to clipboard.')
    setTimeout(() => setCopiedDoc(false), 2000)
  }

  if (isAnalyzing) {
    return (
      <div className="mx-auto max-w-5xl grid gap-6 lg:grid-cols-12 animate-pulse">
        <div className="h-[460px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <div className="h-36 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          <div className="h-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          <div className="h-32 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm">
        <FileText className="mx-auto mb-3 h-8 w-8 text-[var(--text-muted)]" />
        <h2 className="font-display text-lg font-semibold text-[var(--text)]">
          No resume reviewed yet
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
          Upload a PDF resume in Stage 1 to inspect your document alongside inline AI skill scores and bullet rewrites.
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

  const strengths = Array.from(new Set(analysis.strengths || []))
  const weaknesses = Array.from(
    new Set([...(analysis.weaknesses || []), ...(analysis.missingSkills || [])])
  )
  const recommendations = (analysis.recommendations || []).map((rec, idx) => ({
    step: idx + 1,
    title: typeof rec === 'string' ? rec : rec.title || rec.recommendation || 'Recommendation',
  }))

  return (
    <div ref={dashRef} className="mx-auto max-w-5xl space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Annotated Paper Resume Document */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm lg:col-span-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <p className="truncate text-sm font-semibold text-[var(--text)]">
                  {fileName || 'resume.pdf'}
                </p>
              </div>
              {targetRole && (
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Target: {targetRole}
                </p>
              )}
            </div>

            {extractedText && (
              <button
                type="button"
                onClick={handleCopyDoc}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
              >
                {copiedDoc ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Text
                  </>
                )}
              </button>
            )}
          </div>

          <div className="max-h-[620px] overflow-y-auto px-6 py-5">
            {extractedText ? (
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--text-muted)]">
                {extractedText}
              </pre>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Loaded from saved history. Skills, gaps, and bullet suggestions are shown on the right.
              </p>
            )}
          </div>
        </div>

        {/* Right: Inline Review Comments & Suggestions */}
        <div className="space-y-4 lg:col-span-6">
          {/* Readiness & Competency Match */}
          <div className="review-comment rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Overall Readiness
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold text-[var(--text)]">
                  {animatedScore}% Match
                </h2>
              </div>
              <span className="rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 font-mono-tech text-xs font-semibold text-[var(--accent)]">
                {structuredSkills.length} Domains
              </span>
            </div>

            <div className="mt-5 space-y-3.5">
              {structuredSkills.map((domain) => (
                <div key={domain.name}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text)]">{domain.name}</span>
                    <span className="font-mono-tech font-medium text-[var(--text-muted)]">
                      {domain.score}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="review-bar-fill h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${domain.score}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {domain.subSkills.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Inline Bullet Rewrites */}
          {analysis.bulletImprovements?.length > 0 && (
            <div className="review-comment rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="font-display text-sm font-bold text-[var(--text)]">
                  Suggested Bullet Rewrites
                </h3>
              </div>

              <div className="space-y-4">
                {analysis.bulletImprovements.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs"
                  >
                    {item.original && (
                      <p className="text-[var(--text-muted)] line-through">{item.original}</p>
                    )}
                    <p className="mt-2 font-medium leading-relaxed text-[var(--text)]">
                      {item.improved}
                    </p>
                    {item.reason && (
                      <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{item.reason}</p>
                    )}
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopyBullet(item.improved, idx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--success)]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy rewrite
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Strengths & Missing Skills */}
          <div className="review-comment grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--success)]">
                Strengths
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
                {strengths.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-amber-500">
                Gaps to Address
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
                {weaknesses.map((w) => (
                  <li key={w} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ATS Tips & Roadmap */}
          {(analysis.atsTips?.length > 0 || recommendations.length > 0) && (
            <div className="review-comment rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
              {analysis.atsTips?.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--text)]">
                    ATS Optimization Notes
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
                    {analysis.atsTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {recommendations.length > 0 && (
                <div className={analysis.atsTips?.length > 0 ? 'mt-5 border-t border-[var(--border)] pt-5' : ''}>
                  <h3 className="font-display text-sm font-bold text-[var(--text)]">
                    Action Plan
                  </h3>
                  <ol className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
                    {recommendations.map((r) => (
                      <li key={r.step} className="flex items-baseline gap-2.5">
                        <span className="font-mono-tech text-[11px] font-semibold text-[var(--accent)]">
                          0{r.step}
                        </span>
                        <span className="text-[var(--text)]">{r.title}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {onGoToInterview && (
            <button
              type="button"
              onClick={onGoToInterview}
              className="review-comment flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-ink)] shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99]"
            >
              Continue to Mock Interview
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
