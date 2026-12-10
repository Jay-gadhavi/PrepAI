import { useState } from 'react'
import { FileCheck2, Sun, Moon, LogOut, User as UserIcon, History, Menu, X } from 'lucide-react'

export function Navbar({
  theme,
  onToggleTheme,
  user,
  onOpenAuth,
  onLogout,
  onOpenHistory,
  historyCount = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5"
      >
        <a href="#main-content" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs">
            <FileCheck2 className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[var(--text)]">
            PrepAI
          </span>
        </a>

        <div className="flex items-center gap-2">
          {user && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] sm:inline-flex"
            >
              <History className="h-3.5 w-3.5 text-[var(--accent)]" />
              History
              {historyCount > 0 && (
                <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--accent)]">
                  {historyCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title="Toggle theme (T)"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] active:scale-95"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--text)]">
                <UserIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                {user.name}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] transition-colors hover:border-red-500/40 hover:text-red-500 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden rounded-lg bg-[var(--text)] px-4 py-2 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 active:scale-[0.98] sm:inline-block"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text)] sm:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3 sm:hidden">
          <div className="flex flex-col gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenHistory?.()
                  }}
                  className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text)]"
                >
                  <span>Saved History</span>
                  <span className="font-mono-tech text-[var(--accent)]">{historyCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onLogout()
                  }}
                  className="rounded-lg border border-red-500/30 px-3 py-2 text-left text-xs font-medium text-red-500"
                >
                  Sign Out ({user.name})
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  onOpenAuth()
                }}
                className="rounded-lg bg-[var(--text)] px-4 py-2 text-xs font-semibold text-[var(--bg)]"
              >
                Sign In / Create Account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
