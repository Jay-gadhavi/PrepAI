import { useState } from 'react'
import { Menu, X, Sun, Moon, LogOut, User as UserIcon } from 'lucide-react'

const links = [
  { label: 'Upload', href: '#upload-section' },
  { label: 'Analysis', href: '#dashboard' },
  { label: 'Interview', href: '#practice' },
  { label: 'FAQ', href: '#faq' },
]

export function Navbar({ theme, onToggleTheme, user, onOpenAuth, onLogout }) {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4"
      >
        <a href="#home" className="flex items-center gap-2.5">
          <span className="inline-block h-2.5 w-2.5 bg-[var(--accent)]" />
          <span className="font-display text-base font-bold tracking-tight text-[var(--text)]">
            PrepAI
          </span>
        </a>

        <div className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              {link.label}
            </a>
          ))}
          {user && (
            <a
              href="#history"
              className="text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              History
            </a>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title="Toggle theme (T)"
            className="flex h-8 w-8 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] active:scale-95"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)] sm:inline-flex">
                <UserIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                {user.name}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="flex h-8 w-8 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition-colors hover:border-red-500/40 hover:text-red-500 active:scale-95"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden border border-[var(--text)] bg-[var(--text)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-85 active:scale-[0.98] sm:inline-block"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center border border-[var(--border)] text-[var(--text)] md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                {link.label}
              </a>
            ))}
            {user && (
              <a
                href="#history"
                onClick={() => setOpen(false)}
                className="py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                History
              </a>
            )}
            {!user && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onOpenAuth()
                }}
                className="mt-2 bg-[var(--text)] px-4 py-2 text-xs font-semibold text-[var(--bg)]"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
