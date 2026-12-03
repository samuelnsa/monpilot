'use client'

import Link from 'next/link'
import {
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  ChartNoAxesCombined,
  Landmark,
  WalletCards,
} from 'lucide-react'
import { AmountVisibilityToggle, MoneyAmount } from '@/components/DisplayPreferences'
import { accountCardThemes } from '@/lib/account-card-themes'
import { calculateBalances } from '@/lib/finance-calculations'
import { useLocalFinanceData } from '@/lib/use-local-finance'

const accountTypeLabels = {
  BANK: 'Banque',
  MOBILE_MONEY: 'Mobile money',
  CASH: 'Espèces',
} as const

function getTodayInAbidjan() {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Africa/Abidjan',
    year: 'numeric',
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((datePart) => datePart.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00.000Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

export function HomeActivityPreview() {
  const { accounts, transactions, objectives, reminders, loading, error } = useLocalFinanceData()
  const today = getTodayInAbidjan()
  const currentMonth = today.slice(0, 7)
  const activeAccounts = accounts.filter((account) => account.isActive)
  const balances = calculateBalances(accounts, transactions)
  const availableBalance = activeAccounts.reduce(
    (sum, account) => sum + (balances.get(account.id) ?? account.initialBalance),
    0,
  )
  const monthly = transactions.filter(
    (transaction) =>
      transaction.status === 'CONFIRMED' && transaction.date.slice(0, 7) === currentMonth,
  )
  const monthlyIncome = monthly.reduce(
    (sum, transaction) => (transaction.type === 'INCOME' ? sum + transaction.amount : sum),
    0,
  )
  const monthlyExpenses = monthly.reduce(
    (sum, transaction) => (transaction.type === 'EXPENSE' ? sum + transaction.amount : sum),
    0,
  )
  const activeObjectives = objectives.filter(
    (objective) => objective.currentAmount < objective.targetAmount,
  ).length
  const upcomingReminders = reminders.filter(
    (reminder) => !reminder.isCompleted && reminder.dueDate <= addDays(today, 7),
  ).length

  if (error) {
    return (
      <p
        className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#efc5bf] bg-white/80 p-5 text-sm text-[var(--danger)]"
        role="alert"
      >
        {error}
      </p>
    )
  }

  if (loading) {
    return (
      <div aria-live="polite" className="mx-auto mt-8 max-w-6xl">
        <div className="h-[22rem] animate-pulse rounded-[2rem] bg-white/55" />
      </div>
    )
  }

  return (
    <div className="mx-auto mt-5 max-w-6xl">
      <section
        aria-label="Portefeuille principal MonPilot"
        className="group relative isolate grid gap-5 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d1718] p-5 text-white shadow-[0_38px_100px_rgba(9,24,22,0.28),inset_0_1px_0_rgba(255,255,255,0.12)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_44px_110px_rgba(9,24,22,0.34),inset_0_1px_0_rgba(255,255,255,0.15)] motion-reduce:transform-none sm:gap-7 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-9"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-40 size-[30rem] rounded-full bg-[#2be0ba]/15 blur-[90px] transition-transform duration-700 group-hover:scale-110"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 -left-20 size-[26rem] rounded-full bg-[#3279a6]/20 blur-[90px]"
        />
        <div className="relative flex flex-col justify-center gap-8 sm:min-h-[18rem] sm:justify-between sm:gap-10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl border border-white/15 bg-white/[0.07] shadow-inner backdrop-blur-md">
                <WalletCards aria-hidden="true" size={21} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50">
                  MonPilot · Portefeuille
                </p>
                <p className="mt-1 text-sm font-medium text-white/90">Principal</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <AmountVisibilityToggle
                size="md"
                subject="le solde du portefeuille principal"
                variant="glass"
              />
              <Link
                aria-label="Ouvrir le tableau de bord"
                className="grid size-11 place-items-center rounded-full border border-white/15 bg-white/[0.07] text-white/90 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.14]"
                href="/dashboard"
                title="Ouvrir le tableau de bord"
              >
                <ChartNoAxesCombined aria-hidden="true" size={18} />
              </Link>
            </div>
          </div>

          <div className="relative">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/55">
              Solde disponible
            </p>
            <p className="mt-3 break-words text-4xl font-semibold tracking-[-0.065em] sm:text-5xl xl:text-6xl">
              <MoneyAmount value={availableBalance} />
            </p>
            <p className="mt-3 text-xs text-white/55">
              {activeAccounts.length} compte{activeAccounts.length === 1 ? '' : 's'} actif
              {activeAccounts.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-2 gap-3 self-stretch sm:gap-4">
          <BalanceChip
            amountSubject="les revenus du mois"
            icon={<ArrowUpRight aria-hidden="true" size={16} />}
            label="Revenus du mois"
            value={monthlyIncome}
          />
          <BalanceChip
            amountSubject="les dépenses du mois"
            icon={<ArrowDownRight aria-hidden="true" size={16} />}
            label="Dépenses du mois"
            value={monthlyExpenses}
          />
          <CountChip
            href="/objectifs"
            icon={<WalletCards aria-hidden="true" size={16} />}
            label="Objectifs"
            value={activeObjectives}
          />
          <CountChip
            href="/objectifs"
            icon={<BellRing aria-hidden="true" size={16} />}
            label="Échéances"
            value={upcomingReminders}
          />
        </div>
      </section>

      <section aria-labelledby="home-accounts-heading" className="mt-10 sm:mt-12">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1
            className="text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]"
            id="home-accounts-heading"
          >
            Mes comptes
          </h1>
          <Link
            className="rounded-full border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-semibold text-[var(--accent)] shadow-sm backdrop-blur-xl transition hover:bg-white"
            href="/accounts"
          >
            Gérer
          </Link>
        </div>
        {activeAccounts.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {activeAccounts.map((account) => (
              <article
                className={`group relative isolate min-h-56 overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br ${accountCardThemes[account.accountType]} p-5 text-white shadow-[0_24px_60px_rgba(9,24,22,0.2),inset_0_1px_0_rgba(255,255,255,0.14)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_32px_75px_rgba(9,24,22,0.28),inset_0_1px_0_rgba(255,255,255,0.2)] motion-reduce:transform-none`}
                key={account.id}
              >
                <Link
                  aria-label={`Ouvrir le compte ${account.name}`}
                  className="absolute inset-0 z-0 rounded-[1.75rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  href="/accounts"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full border border-white/10 bg-white/[0.08] blur-2xl transition-transform duration-500 group-hover:scale-125"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-20 -left-12 size-44 rounded-full border border-white/[0.06] bg-black/10 blur-2xl"
                />
                <div className="pointer-events-none relative z-10 flex min-h-[13.5rem] flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/55">
                        {accountTypeLabels[account.accountType]}
                      </p>
                      <p className="mt-2 truncate text-lg font-semibold">{account.name}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <AmountVisibilityToggle
                        className="pointer-events-auto"
                        size="md"
                        subject={`le solde du compte ${account.name}`}
                        variant="glass"
                      />
                      <span className="grid size-10 place-items-center rounded-xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-md">
                        <Landmark aria-hidden="true" size={18} />
                      </span>
                    </div>
                  </div>
                  <div className="mt-8">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-white/55">
                      Solde actualisé
                    </p>
                    <p className="mt-1 text-2xl font-semibold tracking-[-0.05em] sm:text-[1.75rem]">
                      <MoneyAmount value={balances.get(account.id) ?? account.initialBalance} />
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Link
            className="group flex min-h-32 items-center justify-between gap-4 rounded-[1.75rem] border border-dashed border-[var(--line)] bg-white/50 px-5 py-5 text-[var(--ink)] shadow-[0_16px_40px_rgba(23,36,30,0.04)] backdrop-blur-xl transition hover:border-[var(--accent)] hover:bg-white/75 sm:px-7"
            href="/accounts"
          >
            <span className="flex min-w-0 items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white bg-white/75 text-[var(--accent)] shadow-sm">
                <WalletCards aria-hidden="true" size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">Ajouter un compte</span>
                <span className="mt-1 block text-xs text-[var(--muted)]">
                  Banque · Mobile money · Espèces
                </span>
              </span>
            </span>
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-white/70 text-[var(--accent)] transition group-hover:translate-x-0.5">
              <ArrowUpRight aria-hidden="true" size={17} />
            </span>
          </Link>
        )}
      </section>
    </div>
  )
}

function BalanceChip({
  amountSubject,
  icon,
  label,
  value,
}: {
  amountSubject: string
  icon: React.ReactNode
  label: string
  value: number
}) {
  return (
    <div className="flex min-h-32 flex-col justify-between rounded-[1.35rem] border border-white/10 bg-white/[0.055] p-4 backdrop-blur-md transition hover:bg-white/[0.09] sm:min-h-36 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-xl border border-white/10 bg-white/[0.07] text-[#8de0c9]">
            {icon}
          </span>
          <p className="text-[10px] font-medium leading-tight text-white/60 sm:text-xs">{label}</p>
        </div>
        <AmountVisibilityToggle
          className="-mr-1 -mt-1"
          subject={amountSubject}
          variant="glass"
        />
      </div>
      <p className="mt-4 break-words text-sm font-semibold tracking-[-0.03em] sm:text-base">
        <MoneyAmount value={value} />
      </p>
    </div>
  )
}

function CountChip({
  href,
  icon,
  label,
  value,
}: {
  href: string
  icon: React.ReactNode
  label: string
  value: number
}) {
  return (
    <Link
      className="flex min-h-32 flex-col justify-between rounded-[1.35rem] border border-white/10 bg-white/[0.055] p-4 backdrop-blur-md transition hover:border-white/20 hover:bg-white/[0.09] sm:min-h-36 sm:p-5"
      href={href}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-xl border border-white/10 bg-white/[0.07] text-[#8de0c9]">
          {icon}
        </span>
        <p className="text-[10px] font-medium leading-tight text-white/60 sm:text-xs">{label}</p>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-[-0.05em]">{value}</p>
    </Link>
  )
}
