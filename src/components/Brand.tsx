import Link from 'next/link'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      aria-label="MonPilot, accueil"
      className={`inline-flex items-baseline font-semibold tracking-[-0.075em] text-[var(--ink)] ${
        compact ? 'text-base' : 'text-xl'
      }`}
      href="/"
    >
      <span>Mon</span>
      <span className="font-medium italic text-[var(--accent)]">Pilot</span>
    </Link>
  )
}
