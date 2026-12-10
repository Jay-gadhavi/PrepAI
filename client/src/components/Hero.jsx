import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ArrowRight, FileText } from 'lucide-react'

export function Hero() {
  const heroRef = useRef(null)

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.from('.hero-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        clearProps: 'transform,opacity',
      }).from(
        '.hero-rule',
        {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.65,
          clearProps: 'transform',
        },
        '-=0.35'
      )
    }, heroRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative overflow-hidden border-b border-[var(--border)]"
    >

      <div className="relative mx-auto max-w-6xl px-6 py-16 lg:py-24">
        <div className="max-w-3xl">
          <p className="hero-reveal font-mono-tech text-xs uppercase tracking-widest text-[var(--accent)]">
            Resume &amp; Interview Readiness
          </p>

          <h1 className="hero-reveal mt-4 font-display text-balance text-4xl font-bold tracking-tight text-[var(--text)] sm:text-5xl lg:text-6xl lg:leading-[1.06]">
            Know what a hiring team will ask before you walk in.
          </h1>

          <div className="hero-rule my-7 h-px w-24 bg-[var(--border-strong)]" />

          <p className="hero-reveal max-w-xl text-pretty text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
            Upload your PDF resume and optional job description. PrepAI benchmarks your skills,
            rewrites weak project bullets for ATS, and runs role-specific mock rounds.
          </p>

          <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#upload-section"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }}
              className="inline-flex items-center gap-2 bg-[var(--text)] px-5 py-3 text-sm font-semibold text-[var(--bg)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
            >
              <FileText className="h-4 w-4" />
              Upload Resume (PDF)
            </a>

            <a
              href="#dashboard"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--text)] transition-all duration-150 hover:bg-[var(--surface-muted)] active:scale-[0.98]"
            >
              View Analysis
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
