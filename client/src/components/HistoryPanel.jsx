import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { Trash2, Clock, X, ArrowUpRight } from 'lucide-react'
import { API_BASE_URL } from '../api'

export function HistoryPanel({
  isOpen,
  onClose,
  user,
  refreshKey,
  onLoadAnalysis,
  onCountChange,
  onNotify,
}) {
  const [analyses, setAnalyses] = useState([])
  const [loading, setLoading] = useState(false)
  const drawerRef = useRef(null)
  const listRef = useRef(null)

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (!user) {
      setAnalyses([])
      onCountChange?.(0)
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
          const list = data.analyses || []
          setAnalyses(list)
          onCountChange?.(list.length)
        }
      })
      .catch((err) => console.error('History fetch error:', err))
      .finally(() => setLoading(false))
  }, [user, refreshKey])

  useEffect(() => {
    if (!isOpen || !drawerRef.current || prefersReducedMotion) return
    gsap.fromTo(
      drawerRef.current,
      { x: 40, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'transform,opacity' }
    )
  }, [isOpen, prefersReducedMotion])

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
        const finalize = () => {
          setAnalyses((prev) => {
            const next = prev.filter((a) => a._id !== id)
            onCountChange?.(next.length)
            return next
          })
        }
        if (rowEl && !prefersReducedMotion) {
          gsap.to(rowEl, {
            x: 16,
            opacity: 0,
            duration: 0.22,
            ease: 'power2.in',
            onComplete: finalize,
          })
        } else {
          finalize()
        }
        onNotify?.('Saved analysis deleted.')
      }
    } catch (err) {
      console.error('Delete error:', err)
      onNotify?.('Unable to delete record.')
    }
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved History"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text)]">
              Saved Reviews
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Click any past resume analysis to reopen it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 rounded-xl bg-[var(--surface-muted)]" />
              <div className="h-16 rounded-xl bg-[var(--surface-muted)]" />
            </div>
          ) : analyses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-12 text-center text-xs text-[var(--text-muted)]">
              No saved reviews yet. Upload a resume while signed in to save it here.
            </div>
          ) : (
            <div ref={listRef} className="space-y-3">
              {analyses.map((item) => (
                <div
                  key={item._id}
                  data-history-id={item._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLoadAnalysis?.(item)
                      onClose()
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)]">
                      <span className="truncate">{item.fileName || 'resume.pdf'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-mono-tech text-[11px] text-[var(--text-muted)]">
                      <Clock className="h-3 w-3" />
                      {new Date(item.createdAt).toLocaleDateString()} · {item.readinessScore ?? 70}%
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item._id)}
                    aria-label="Delete saved analysis"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:border-red-500/40 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
