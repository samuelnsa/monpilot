import Link from 'next/link'
import { BellRing, LayoutDashboard, ReceiptText, WalletCards } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { DisplayControls } from '@/components/DisplayPreferences'
import { LocalAvatar } from '@/components/LocalAvatar'

const navigation = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Vue d’ensemble', key: 'dashboard' },
  { href: '/transactions', icon: ReceiptText, label: 'Transactions', key: 'transactions' },
  { href: '/accounts', icon: WalletCards, label: 'Comptes', key: 'accounts' },
  { href: '/objectifs', icon: BellRing, label: 'Objectifs et rappels', key: 'objectifs' },
]

export function DashboardShell({
  activePage,
  children,
}: {
  activePage: 'dashboard' | 'transactions' | 'accounts' | 'objectifs'
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/75 bg-white/55 px-5 py-7 backdrop-blur-2xl lg:flex lg:flex-col">
        <Brand />
        <nav className="mt-10 space-y-1.5">
          {navigation.map(({ href, icon: Icon, key, label }) => {
            const active = activePage === key
            return (
              <Link
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:bg-[var(--canvas)] hover:text-[var(--ink)]'
                }`}
                href={href}
                key={key}
              >
                <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
                {label}
                {active && <span className="ml-auto size-1.5 rounded-full bg-[var(--accent)]" />}
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto border-t border-[var(--line)] pt-5">
          <div className="flex items-center">
            <LocalAvatar />
          </div>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex flex-col gap-3 border-b border-white/70 bg-[var(--canvas)]/70 px-4 py-3 backdrop-blur-2xl sm:px-8 lg:min-h-20 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex items-center justify-between gap-4">
            <div className="lg:hidden">
              <Brand compact />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                MonPilot
              </p>
              <p className="mt-1 text-sm text-[var(--ink)]">
                {new Intl.DateTimeFormat('fr-FR', {
                  month: 'long',
                  timeZone: 'Africa/Abidjan',
                  year: 'numeric',
                }).format(new Date())}
              </p>
            </div>
            <DisplayControls />
          </div>
          <nav
            aria-label="Navigation principale"
            className="flex w-full items-center gap-1 overflow-x-auto lg:hidden"
          >
            {navigation.map(({ href, key, label }) => (
              <Link
                aria-current={activePage === key ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-xs ${
                  activePage === key
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
                href={href}
                key={key}
              >
                {label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="px-4 py-8 sm:px-8 lg:px-10">{children}</main>
      </div>
    </div>
  )
}
