import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { Trash2, ArrowUpRight, Clock } from 'lucide-react'
import { API_BASE_URL } from '../api'

export function HistoryPanel({ user, refreshKey, onLoadAnalysis, onNotify }) {
  const [analyses, setAnalyses] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(false)
  const listRef = useRef(null)

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (!user) {
      setAnalyses([])
      setSessions([])
      return
    }

    const token = localStorage.getItem('prepai_token')
    if (!token) return

    setLoading(true)
    fetch(`${API_BASE_URL}/api/history`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setAnalyses(data.analyses || [])
          setSessions(data.sessions || [])
        }
      })
      .catch((err) => console.error('History fetch error:', err))
      .finally(() => setLoading(false))
  }, [user, refreshKey])

  useEffect(() => {
    if (prefersReducedMotion || loading || analyses.length === 0 || !listRef.current) return
    gsap.fromTo(
      listRef.current.querySelectorAll('.history-row'),
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [analyses.length, loading, prefersReducedMotion])

  async function handleDelete(id) {
    const token = localStorage.getItem('prepai_token')
    if (!token) return

    try {
      const res = await fetch(`${API_BASE_URL}/api/history/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok && data.success) {
        const rowEl = listRef.current?.querySelector(`[data-history-id="${id}"]`)
        if (rowEl && !prefersReducedMotion) {
          gsap.to(rowEl, {
            x: 16,
            opacity: 0,
            duration: 0.25,
            ease: 'power2.in',
            onComplete: () => {
              setAnalyses((prev) => prev.filter((a) => a._id !== id))
              setSessions((prev) => prev.filter((s) => s.analysisId !== id))
            },
          })
        } else {
          setAnalyses((prev) => prev.filter((a) => a._id !== id))
          setSessions((prev) => prev.filter((s) => s.analysisId !== id))
        }
        onNotify?.('Saved analysis deleted.')
      }
    } catch (err) {
      console.error('Delete error:', err)
      onNotify?.('Unable to delete record.')
    }
  }

  if (!user) return null

  return (
    <section id="history" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-20">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
            Saved History
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Reload past resume analyses or review recent interview scores.
          </p>
        </div>
        <span className="font-mono-tech text-xs text-[var(--text-muted)]">
          {analyses.length} analyses · {sessions.length} answers
        </span>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 animate-pulse">
          <div className="h-32 border border-[var(--border)] bg-[var(--surface)]" />
          <div className="h-32 border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      ) : analyses.length === 0 ? (
        <div className="border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-10 text-center text-xs text-[var(--text-muted)]">
          No saved analyses yet. Upload a resume while signed in to save your reports here.
        </div>
      ) : (
        <div ref={listRef} className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
          {analyses.map((item) => (
            <div
              key={item._id}
              data-history-id={item._id}
              className="history-row flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">
                  {item.fileName || 'resume.pdf'}
                  {item.targetRole ? ` · ${item.targetRole}` : ''}
                </p>
                <p className="mt-1 flex items-center gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                  <Clock className="h-3 w-3" />
                  {new Date(item.createdAt).toLocaleDateString()} · Readiness{' '}
                  {item.readinessScore ?? 70}%
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadAnalysis?.(item)}
                  className="inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item._id)}
                  aria-label="Delete saved analysis"
                  className="flex h-8 w-8 items-center justify-center border border-[var(--border)] text-[var(--text-muted)] hover:border-red-500/40 hover:text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
