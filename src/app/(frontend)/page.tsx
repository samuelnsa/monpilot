import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { HomeActivityPreview } from '@/app/(frontend)/HomeActivityPreview'
import { Brand } from '@/components/Brand'
import { DisplayControls } from '@/components/DisplayPreferences'

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 pb-10 text-[var(--ink)] sm:px-8">
      <div aria-hidden="true" className="home-glow home-glow-left" />
      <div aria-hidden="true" className="home-glow home-glow-right" />
      <div className="relative mx-auto max-w-6xl">
        <header className="home-enter flex items-center justify-between gap-4 py-6">
          <Brand />
          <div className="flex items-center gap-2">
            <DisplayControls />
            <Link
              aria-label="Ouvrir le tableau de bord"
              className="grid size-11 place-items-center rounded-full border border-white/80 bg-white/70 text-[var(--accent)] shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white"
              href="/dashboard"
              title="Ouvrir le tableau de bord"
            >
              <ArrowUpRight aria-hidden="true" size={19} />
            </Link>
          </div>
        </header>
        <HomeActivityPreview />
      </div>
    </main>
  )
}
