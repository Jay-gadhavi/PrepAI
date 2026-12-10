import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Check, Copy, Upload, AlertTriangle } from 'lucide-react'

function categorizeSkills(rawSkills) {
  if (!rawSkills || rawSkills.length === 0) return []

  const domains = [
    {
      name: 'Frontend Architecture',
      keywords: ['react', 'html', 'css', 'javascript', 'typescript', 'tailwind', 'redux', 'next', 'vue', 'frontend', 'ui', 'ux'],
      skills: [],
      scores: [],
    },
    {
      name: 'Backend & API Engineering',
      keywords: ['node', 'express', 'python', 'java', 'c++', 'rest', 'api', 'graphql', 'backend', 'server', 'jwt', 'auth'],
      skills: [],
      scores: [],
    },
    {
      name: 'Database & Data Storage',
      keywords: ['mongo', 'mongodb', 'sql', 'postgresql', 'mysql', 'database', 'redis', 'mongoose', 'data'],
      skills: [],
      scores: [],
    },
    {
      name: 'DevOps & Cloud Systems',
      keywords: ['docker', 'git', 'github', 'aws', 'ci/cd', 'cloud', 'devops', 'kubernetes', 'jira', 'azure'],
      skills: [],
      scores: [],
    },
    {
      name: 'Core Problem Solving & Architecture',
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

export function SkillDashboard({ analysis, isAnalyzing = false, onNotify }) {
  const dashRef = useRef(null)
  const [animatedScore, setAnimatedScore] = useState(0)
  const [copiedIdx, setCopiedIdx] = useState(null)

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
        duration: 0.85,
        ease: 'power2.out',
        onUpdate: () => setAnimatedScore(Math.round(counter.val)),
      })

      gsap.fromTo(
        '.dash-bar-fill',
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: 'left center',
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
        }
      )

      gsap.fromTo(
        '.dash-cascade',
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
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

  if (isAnalyzing) {
    return (
      <section id="dashboard" className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-8 border-b border-[var(--border)] pb-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text)]">
            Skill &amp; ATS Dossier
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Evaluating resume competencies and role alignment…
          </p>
        </div>

        <div className="grid border border-[var(--border)] bg-[var(--surface)] p-6 lg:grid-cols-12 animate-pulse">
          <div className="space-y-4 lg:col-span-7 lg:pr-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-2 py-2">
                <div className="h-4 w-48 bg-[var(--surface-muted)]" />
                <div className="h-1.5 w-full bg-[var(--surface-muted)]" />
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-3 lg:col-span-5 lg:mt-0 lg:border-l lg:border-[var(--border)] lg:pl-6">
            <div className="h-10 w-28 bg-[var(--surface-muted)]" />
            <div className="h-3 w-full bg-[var(--surface-muted)]" />
            <div className="h-3 w-4/5 bg-[var(--surface-muted)]" />
          </div>
        </div>
      </section>
    )
  }

  if (!analysis) {
    return (
      <section id="dashboard" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
        <div className="mb-8 border-b border-[var(--border)] pb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
            Skill &amp; ATS Dossier
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Competency match, missing skills, ATS tips, and rewritten project bullets appear here.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
          <Upload className="mb-3 h-6 w-6 text-[var(--text-muted)]" />
          <p className="font-display text-base font-semibold text-[var(--text)]">
            No resume analyzed yet
          </p>
          <p className="mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
            Upload your PDF resume above to generate your competency breakdown, readiness score, and ATS improvements.
          </p>
          <a
            href="#upload-section"
            onClick={(e) => {
              e.preventDefault()
              document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }}
            className="mt-5 inline-flex items-center gap-2 bg-[var(--text)] px-4 py-2 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-85"
          >
            Upload Resume
          </a>
        </div>
      </section>
    )
  }

  const strengths = Array.from(new Set(analysis.strengths || []))
  const weaknesses = Array.from(
    new Set([...(analysis.weaknesses || []), ...(analysis.missingSkills || [])])
  )
  const recommendations = (analysis.recommendations || []).map((rec, idx) => ({
    step: String(idx + 1).padStart(2, '0'),
    title: typeof rec === 'string' ? rec : rec.title || rec.recommendation || 'Recommendation',
  }))

  return (
    <section id="dashboard" ref={dashRef} className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
            Skill &amp; ATS Dossier
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Structured competency breakdown generated from your uploaded resume.
          </p>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Readiness
          </span>
          <span className="font-mono-tech text-2xl font-bold text-[var(--accent)]">
            {animatedScore}%
          </span>
        </div>
      </div>

      {/* Primary Dossier Grid */}
      <div className="grid border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-12">
        {/* Competency Domains */}
        <div className="border-b border-[var(--border)] p-6 lg:col-span-7 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Competency Domains
            </h3>
            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
              {structuredSkills.length} domains
            </span>
          </div>

          <div className="mt-5 divide-y divide-[var(--border)]">
            {structuredSkills.map((domain) => (
              <div
                key={domain.name}
                className="dash-cascade border-l-2 border-transparent py-4 pl-0 transition-all duration-150 first:pt-0 last:pb-0 hover:border-[var(--accent)] hover:pl-3"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-semibold text-[var(--text)]">{domain.name}</span>
                  <span className="font-mono-tech text-sm font-semibold tabular-nums text-[var(--text)]">
                    {domain.score}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-[var(--surface-muted)]">
                  <div
                    className="dash-bar-fill h-full bg-[var(--accent)]"
                    style={{ width: `${domain.score}%` }}
                  />
                </div>
                {domain.subSkills.length > 0 && (
                  <p className="mt-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {domain.subSkills.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Strengths, Gaps & Roadmap */}
        <div className="flex flex-col divide-y divide-[var(--border)] lg:col-span-5">
          <div className="p-6">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Verified Strengths
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text)]">
              {strengths.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Focus Areas &amp; Missing Skills
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
              {weaknesses.map((w) => (
                <li key={w} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Preparation Roadmap
            </h3>
            <ol className="mt-3 space-y-2.5 text-xs">
              {recommendations.map((r) => (
                <li key={r.step} className="flex items-baseline gap-2.5">
                  <span className="font-mono-tech text-[11px] font-semibold text-[var(--accent)]">
                    {r.step}
                  </span>
                  <span className="text-[var(--text)]">{r.title}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* ATS Tips & Bullet Rewrites */}
      {(analysis.atsTips?.length > 0 || analysis.bulletImprovements?.length > 0) && (
        <div className="mt-6 grid border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-12">
          {analysis.atsTips?.length > 0 && (
            <div className="border-b border-[var(--border)] p-6 lg:col-span-5 lg:border-r lg:border-b-0">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                ATS Optimization Tips
              </h3>
              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--text-muted)]">
                {analysis.atsTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.bulletImprovements?.length > 0 && (
            <div className="p-6 lg:col-span-7">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Resume Bullet Rewrites
              </h3>
              <div className="mt-4 divide-y divide-[var(--border)]">
                {analysis.bulletImprovements.map((item, idx) => (
                  <div
                    key={idx}
                    className="dash-cascade border-l-2 border-transparent py-4 pl-0 transition-all duration-150 first:pt-0 last:pb-0 hover:border-[var(--accent)] hover:pl-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2 text-xs leading-relaxed">
                        {item.original && (
                          <p className="text-[var(--text-muted)] line-through">{item.original}</p>
                        )}
                        <p className="border-l-2 border-[var(--accent)] pl-3 font-medium text-[var(--text)]">
                          {item.improved}
                        </p>
                        {item.reason && (
                          <p className="text-[var(--text-muted)]">{item.reason}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyBullet(item.improved, idx)}
                        className="inline-flex shrink-0 items-center gap-1 border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] active:scale-95"
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--accent)]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
