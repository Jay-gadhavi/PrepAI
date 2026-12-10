export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <span className="inline-block h-2 w-2 bg-[var(--accent)]" />
          <span className="font-display text-sm font-bold text-[var(--text)]">PrepAI</span>
          <span className="font-mono-tech text-xs text-[var(--text-muted)]">
            · Resume &amp; Interview Studio
          </span>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Press <kbd className="border border-[var(--border)] px-1.5 py-0.5 font-mono-tech text-[11px]">T</kbd> to switch theme
        </p>
      </div>
    </footer>
  )
}
