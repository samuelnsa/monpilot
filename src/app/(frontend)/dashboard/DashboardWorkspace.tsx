'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  Landmark,
  Plus,
  Target,
  Wallet,
} from 'lucide-react'
import {
  AmountVisibilityToggle,
  formatXof,
  MoneyAmount,
  useDisplayPreferences,
} from '@/components/DisplayPreferences'
import {
  calculateBalances,
  calculateMonthlyObjectiveAllocation,
  formatOperationDate,
} from '@/lib/finance-calculations'
import { useLocalFinanceData } from '@/lib/use-local-finance'

const accountTypeLabels = {
  BANK: 'Compte bancaire',
  MOBILE_MONEY: 'Portefeuille mobile',
  CASH: 'Espèces',
} as const

const statusLabels = {
  PLANNED: 'Prévue',
  CONFIRMED: 'Confirmée',
  CANCELED: 'Annulée',
} as const

export function DashboardWorkspace() {
  const { hideAmounts } = useDisplayPreferences()
  const { accounts, transactions, objectives, reminders, loading, error } = useLocalFinanceData()

  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} />

  const activeAccounts = accounts.filter((account) => account.isActive)
  const balances = calculateBalances(accounts, transactions)
  const availableBalance = activeAccounts.reduce(
    (sum, account) => sum + (balances.get(account.id) ?? account.initialBalance),
    0,
  )
  const dateParts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Africa/Abidjan',
    year: 'numeric',
  }).formatToParts(new Date())
  const part = (type: string) => dateParts.find((datePart) => datePart.type === type)?.value ?? ''
  const today = `${part('year')}-${part('month')}-${part('day')}`
  const currentMonth = today.slice(0, 7)
  const monthly = transactions.filter(
    (transaction) =>
      transaction.status === 'CONFIRMED' && transaction.date.slice(0, 7) === currentMonth,
  )
  const monthlyIncome = monthly.reduce(
    (total, transaction) => (transaction.type === 'INCOME' ? total + transaction.amount : total),
    0,
  )
  const monthlyExpenses = monthly.reduce(
    (total, transaction) => (transaction.type === 'EXPENSE' ? total + transaction.amount : total),
    0,
  )
  const objectiveAllocations = objectives.map((objective) => ({
    objective,
    amount: calculateMonthlyObjectiveAllocation(
      objective.targetAmount,
      objective.currentAmount,
      objective.deadline,
      today,
    ),
  }))
  const openReminders = reminders.filter(
    (reminder) => !reminder.isCompleted && reminder.dueDate <= addDays(today, 7),
  )
  const chartStart = new Date(`${today}T00:00:00.000Z`)
  chartStart.setUTCDate(chartStart.getUTCDate() - 29)
  const chart = Array.from({ length: 6 }, (_, index) => ({
    label: `${index * 5 + 1}–${Math.min(index * 5 + 5, 30)}`,
    income: 0,
    expenses: 0,
  }))

  for (const transaction of transactions) {
    if (transaction.status !== 'CONFIRMED') continue
    const operationDate = new Date(`${transaction.date}T00:00:00.000Z`)
    const daysSinceStart = Math.floor((operationDate.getTime() - chartStart.getTime()) / 86_400_000)
    if (daysSinceStart < 0 || daysSinceStart >= 30) continue
    const bucket = chart[Math.min(5, Math.floor(daysSinceStart / 5))]
    if (transaction.type === 'INCOME') bucket.income += transaction.amount
    if (transaction.type === 'EXPENSE') bucket.expenses += transaction.amount
  }

  const chartMaximum = Math.max(1, ...chart.map((bucket) => bucket.income + bucket.expenses))
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]))

  return (
    <div className="mx-auto max-w-[1480px]">
      <div>
        <p className="text-sm text-[var(--muted)]">Votre espace financier</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em]">Votre argent, en clair.</h1>
      </div>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <PortfolioCard accountCount={activeAccounts.length} balance={availableBalance} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <MetricCard
            amountSubject="les revenus du mois"
            icon={<ArrowUpRight size={19} />}
            label="Revenus du mois"
            value={monthlyIncome}
            detail="Opérations confirmées"
          />
          <MetricCard
            amountSubject="les dépenses du mois"
            icon={<ArrowDownRight size={19} />}
            label="Dépenses du mois"
            value={monthlyExpenses}
            detail="Opérations confirmées"
          />
        </div>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <article className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold">Flux financiers</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Revenus et dépenses confirmés · 30 derniers jours
              </p>
            </div>
            <div className="flex gap-4 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[var(--accent)]" />
                Revenus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#d68c62]" />
                Dépenses
              </span>
            </div>
          </div>
          <div className="mt-8 flex h-48 items-end gap-2 border-b border-[var(--line)] pb-3 sm:gap-4">
            {chart.map((bucket) => (
              <div
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                key={bucket.label}
              >
                <div className="flex h-full w-full items-end justify-center gap-1">
                  <span
                    aria-label={`Revenus ${bucket.label}: ${hideAmounts ? 'Montant masqué' : formatXof(bucket.income)}`}
                    className="w-2/5 rounded-t bg-[var(--accent)]/80 sm:w-[30%]"
                    role="img"
                    style={{
                      height: `${Math.max(1, (bucket.income / chartMaximum) * 100)}%`,
                    }}
                  />
                  <span
                    aria-label={`Dépenses ${bucket.label}: ${hideAmounts ? 'Montant masqué' : formatXof(bucket.expenses)}`}
                    className="w-2/5 rounded-t bg-[#d68c62]/80 sm:w-[30%]"
                    role="img"
                    style={{
                      height: `${Math.max(1, (bucket.expenses / chartMaximum) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[10px] text-[var(--muted)]">{bucket.label}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Mes comptes</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {activeAccounts.length} compte{activeAccounts.length === 1 ? '' : 's'} actif
                {activeAccounts.length === 1 ? '' : 's'}
              </p>
            </div>
            <Link
              aria-label="Gérer les comptes"
              className="rounded-xl p-2 text-[var(--muted)] hover:bg-[var(--canvas)] hover:text-[var(--ink)]"
              href="/accounts"
            >
              <Landmark aria-hidden="true" size={18} />
            </Link>
          </div>
          {activeAccounts.length ? (
            <div className="mt-5 space-y-2">
              {activeAccounts.slice(0, 5).map((account) => (
                <div
                  className="flex items-center gap-3 rounded-2xl bg-[var(--canvas)] p-3.5"
                  key={account.id}
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-white text-[var(--accent)]">
                    <Landmark aria-hidden="true" size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{account.name}</p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {accountTypeLabels[account.accountType]}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <AmountVisibilityToggle
                      size="sm"
                      subject={`le solde du compte ${account.name}`}
                    />
                    <p className="text-sm font-semibold">
                      <MoneyAmount value={balances.get(account.id) ?? account.initialBalance} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              description="Ajoutez un compte pour enregistrer vos opérations."
              href="/accounts"
              label="Créer un compte"
            />
          )}
        </article>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Target aria-hidden="true" size={18} />
              </span>
              <div>
                <h2 className="font-semibold">Mes objectifs</h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Répartition mensuelle recommandée selon vos échéances
                </p>
              </div>
            </div>
            <Link
              className="text-sm font-medium text-[var(--accent)] hover:underline"
              href="/objectifs"
            >
              Gérer
            </Link>
          </div>
          {objectiveAllocations.length ? (
            <div className="mt-5 space-y-3">
              {objectiveAllocations.slice(0, 3).map(({ objective, amount }) => {
                const progress = Math.min(
                  100,
                  (objective.currentAmount / objective.targetAmount) * 100,
                )
                return (
                  <div className="rounded-2xl bg-[var(--canvas)] p-3.5" key={objective.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{objective.name}</p>
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {Math.round(progress)} % atteint · cible{' '}
                          {formatOperationDate(objective.deadline)}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-[var(--accent)]">
                        <MoneyAmount value={amount} />
                        /mois
                      </p>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState
              description="Créez un objectif pour obtenir une répartition adaptée à votre échéance."
              href="/objectifs"
              label="Créer un objectif"
            />
          )}
        </article>

        <article className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[#fff0e8] text-[#b66547]">
                <BellRing aria-hidden="true" size={18} />
              </span>
              <div>
                <h2 className="font-semibold">Échéances à surveiller</h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  En retard ou dans les 7 prochains jours
                </p>
              </div>
            </div>
            <Link
              className="text-sm font-medium text-[var(--accent)] hover:underline"
              href="/objectifs"
            >
              Gérer
            </Link>
          </div>
          {openReminders.length ? (
            <div className="mt-5 space-y-2">
              {openReminders.slice(0, 4).map((reminder) => {
                const overdue = reminder.dueDate < today
                return (
                  <div
                    className="flex items-center gap-3 rounded-2xl bg-[var(--canvas)] p-3.5"
                    key={reminder.id}
                  >
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                        overdue ? 'bg-[#fff0e8] text-[#a85338]' : 'bg-white text-[var(--muted)]'
                      }`}
                    >
                      {overdue ? (
                        <AlertTriangle aria-hidden="true" size={17} />
                      ) : (
                        <BellRing aria-hidden="true" size={17} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{reminder.title}</p>
                      <p
                        className={`mt-1 text-xs ${overdue ? 'text-[var(--danger)]' : 'text-[var(--muted)]'}`}
                      >
                        {overdue ? 'En retard · ' : 'À venir · '}
                        {formatOperationDate(reminder.dueDate)}
                      </p>
                    </div>
                    {reminder.amount !== null && (
                      <p className="shrink-0 text-xs font-semibold">
                        <MoneyAmount value={reminder.amount} />
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState
              description="Aucun rappel proche. Programmez une échéance de crédit, facture ou accréditation."
              href="/objectifs"
              label="Programmer un rappel"
            />
          )}
        </article>
      </section>

      <section className="glass-panel mt-5 rounded-3xl p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Opérations récentes</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Les opérations prévues ne modifient pas les soldes.
            </p>
          </div>
          <Link
            className="text-sm font-medium text-[var(--accent)] hover:underline"
            href="/transactions"
          >
            Tout afficher
          </Link>
        </div>
        {transactions.length ? (
          <div className="mt-4 divide-y divide-[var(--line)]">
            {transactions.slice(0, 5).map((transaction) => {
              const isIncome = transaction.type === 'INCOME'
              const isTransfer = transaction.type === 'TRANSFER'
              return (
                <div className="flex items-center gap-3 py-4" key={transaction.id}>
                  <span className="grid size-10 place-items-center rounded-xl bg-[var(--canvas)] text-[var(--muted)]">
                    {isTransfer ? (
                      <ArrowLeftRight aria-hidden="true" size={18} />
                    ) : isIncome ? (
                      <ArrowUpRight aria-hidden="true" size={18} />
                    ) : (
                      <ArrowDownRight aria-hidden="true" size={18} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{transaction.description}</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {formatOperationDate(transaction.date)} ·{' '}
                      {isTransfer
                        ? `${accountNames.get(transaction.account) ?? 'Compte'} → ${accountNames.get(transaction.destinationAccount ?? '') ?? 'Compte'}`
                        : (accountNames.get(transaction.account) ?? 'Compte')}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {statusLabels[transaction.status]}
                    </p>
                  </div>
                  <p
                    className={`text-sm font-semibold ${
                      isIncome
                        ? 'text-[var(--accent)]'
                        : isTransfer
                          ? 'text-[var(--muted)]'
                          : 'text-[#b66547]'
                    }`}
                  >
                    {isIncome ? '+' : isTransfer ? '' : '−'}
                    <MoneyAmount value={transaction.amount} />
                  </p>
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState
            description="Vos opérations apparaîtront ici."
            href="/transactions"
            label="Ajouter la première opération"
          />
        )}
      </section>
      <Link
        aria-label="Ajouter une opération"
        className="fixed bottom-6 right-6 z-30 grid size-14 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_12px_30px_rgba(16,54,44,0.3)] transition hover:-translate-y-1 hover:bg-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
        href="/transactions#transaction-form"
        title="Ajouter une opération"
      >
        <Plus aria-hidden="true" size={24} />
      </Link>
    </div>
  )
}

function MetricCard({
  amountSubject,
  detail,
  icon,
  label,
  value,
}: {
  amountSubject: string
  detail: string
  icon: React.ReactNode
  label: string
  value: number
}) {
  return (
    <article className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">{label}</p>
        <div className="flex shrink-0 items-center gap-2">
          <AmountVisibilityToggle size="sm" subject={amountSubject} />
          <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            {icon}
          </span>
        </div>
      </div>
      <p className="mt-6 text-2xl font-semibold tracking-[-0.04em]">
        <MoneyAmount value={value} />
      </p>
      <p className="mt-1.5 text-xs text-[var(--muted)]">{detail}</p>
    </article>
  )
}

function PortfolioCard({ accountCount, balance }: { accountCount: number; balance: number }) {
  return (
    <article
      aria-label="Carte principale du portefeuille MonPilot"
      className="group relative isolate flex min-h-64 flex-col justify-between overflow-hidden rounded-[2rem] border border-white/30 bg-gradient-to-br from-[#123c32] via-[#21624c] to-[#78a98b] p-6 text-white shadow-[0_28px_70px_rgba(20,61,48,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] [transform:perspective(1400px)_rotateY(-2deg)_rotateX(1deg)] transition-[transform,box-shadow] duration-300 hover:[transform:perspective(1400px)_rotateY(0deg)_rotateX(0deg)_translateY(-4px)] hover:shadow-[0_34px_80px_rgba(20,61,48,0.34),inset_0_1px_0_rgba(255,255,255,0.38)] motion-reduce:transform-none sm:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full bg-white/15 blur-3xl transition-transform duration-500 group-hover:scale-125"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-12 size-64 rounded-full bg-black/10 blur-3xl"
      />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/75">
            MonPilot · carte principale
          </p>
          <h2 className="mt-3 text-lg font-medium text-white/90">Solde disponible</h2>
        </div>
        <div className="flex items-center gap-2">
          <AmountVisibilityToggle
            size="md"
            subject="le solde du portefeuille principal"
            variant="glass"
          />
          <span className="grid size-12 place-items-center rounded-2xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md">
            <Wallet size={22} />
          </span>
        </div>
      </div>
      <div className="relative mt-8">
        <p className="text-4xl font-semibold tracking-[-0.06em] sm:text-5xl">
          <MoneyAmount value={balance} />
        </p>
        <p className="mt-2 text-sm text-white/75">
          Calculé automatiquement depuis les opérations confirmées
        </p>
      </div>
      <div className="relative mt-8 flex flex-wrap items-end justify-between gap-3 border-t border-white/20 pt-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/65">
            Portefeuille actif
          </p>
          <p className="mt-1 text-sm font-medium">
            {accountCount} compte{accountCount === 1 ? '' : 's'} relié
            {accountCount === 1 ? '' : 's'}
          </p>
        </div>
        <Link
          className="rounded-full border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
          href="/accounts"
        >
          Gérer mes comptes
        </Link>
      </div>
    </article>
  )
}

function EmptyState({
  description,
  href,
  label,
}: {
  description: string
  href: string
  label: string
}) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-[var(--line)] p-5 text-center">
      <p className="text-sm text-[var(--muted)]">{description}</p>
      <Link
        className="mt-3 inline-flex text-sm font-semibold text-[var(--accent)] hover:underline"
        href={href}
      >
        {label}
      </Link>
    </div>
  )
}

function LoadingState() {
  return (
    <div aria-live="polite" className="py-24 text-center text-sm text-[var(--muted)]">
      Chargement de vos données locales…
    </div>
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <p
      className="rounded-2xl border border-[#efc5bf] bg-white p-5 text-sm text-[var(--danger)]"
      role="alert"
    >
      {message}
    </p>
  )
}

function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00.000Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}
