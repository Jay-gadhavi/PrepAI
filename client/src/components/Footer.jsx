export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-6">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 sm:flex-row">
        <p className="text-xs text-[var(--text-muted)]">
          PrepAI · Resume Review &amp; Mock Interview Studio
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          Press <kbd className="rounded border border-[var(--border)] px-1.5 py-0.5 font-mono-tech text-[11px]">T</kbd> to toggle theme
        </p>
      </div>
    </footer>
  )
}
