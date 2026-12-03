'use client'

import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { AlertTriangle, BellRing, CalendarClock, Check, Target, Plus, Sparkles } from 'lucide-react'
import { MoneyAmount } from '@/components/DisplayPreferences'
import { ReminderNotificationSettings } from '@/components/ReminderNotifications'
import {
  calculateMonthlyObjectiveAllocation,
  formatOperationDate,
} from '@/lib/finance-calculations'
import {
  saveLocalObjective,
  saveLocalReminder,
  type LocalObjective,
  type LocalReminder,
  type LocalReminderType,
  type ObjectiveInput,
} from '@/lib/local-finance'
import { useLocalFinanceData } from '@/lib/use-local-finance'

const fieldClass =
  'mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3.5 py-3 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--accent)]'

const reminderLabels: Record<LocalReminderType, string> = {
  CREDIT: 'Crédit',
  BILL: 'Facture',
  ACCREDITATION: 'Accréditation',
  OTHER: 'Autre échéance',
}

function todayInAbidjan() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Africa/Abidjan',
    year: 'numeric',
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((datePart) => datePart.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function ObjectifsWorkspace() {
  const { transactions, objectives, reminders, loading, error, refresh } = useLocalFinanceData()
  const [writeError, setWriteError] = useState('')
  const today = todayInAbidjan()
  const currentMonth = today.slice(0, 7)
  const monthlyActivity = transactions.filter(
    (transaction) =>
      transaction.status === 'CONFIRMED' && transaction.date.slice(0, 7) === currentMonth,
  )
  const monthlyIncome = monthlyActivity.reduce(
    (total, transaction) => (transaction.type === 'INCOME' ? total + transaction.amount : total),
    0,
  )
  const monthlyExpenses = monthlyActivity.reduce(
    (total, transaction) => (transaction.type === 'EXPENSE' ? total + transaction.amount : total),
    0,
  )
  const monthlyNet = monthlyIncome - monthlyExpenses
  const allocations = useMemo(
    () =>
      objectives.map((objective) => ({
        objective,
        amount: calculateMonthlyObjectiveAllocation(
          objective.targetAmount,
          objective.currentAmount,
          objective.deadline,
          today,
        ),
      })),
    [objectives, today],
  )
  const totalAllocation = allocations.reduce((sum, item) => sum + item.amount, 0)
  const openReminders = reminders.filter((reminder) => !reminder.isCompleted)
  const upcomingReminders = openReminders.filter(
    (reminder) => reminder.dueDate <= addDays(today, 7),
  )

  async function completeReminder(reminder: LocalReminder) {
    setWriteError('')
    try {
      await saveLocalReminder({ ...reminder, isCompleted: !reminder.isCompleted })
      refresh()
    } catch (caught) {
      setWriteError(caught instanceof Error ? caught.message : 'Impossible de modifier ce rappel.')
    }
  }

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[var(--muted)]">Objectifs, budget et échéances</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
            Automatisez votre plan financier
          </h1>
        </div>
      </div>

      <div className="glass-panel mt-6 rounded-2xl p-5 text-sm leading-6 text-[var(--muted)]">
        Les répartitions sont des recommandations calculées selon le montant restant et la date
        cible. Elles ne déplacent pas l’argent entre vos comptes. Les notifications fonctionnent
        lorsque MonPilot reste ouvert, même si son onglet est en arrière-plan; le navigateur fermé
        ne peut pas les envoyer sans service Push distant.
      </div>

      {error && (
        <p className="mt-4 rounded-2xl bg-white p-5 text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
      {writeError && (
        <p className="mt-4 rounded-2xl bg-white p-5 text-sm text-[var(--danger)]" role="alert">
          {writeError}
        </p>
      )}

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <SummaryCard label="Revenus confirmés ce mois" value={monthlyIncome} />
        <SummaryCard label="Dépenses confirmées ce mois" value={monthlyExpenses} />
        <SummaryCard
          label="Allocation mensuelle recommandée"
          value={totalAllocation}
          detail={
            <>
              Flux net enregistré ce mois : <MoneyAmount value={monthlyNet} />
            </>
          }
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Target aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold">Créer un objectif</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Une cible et une échéance suffisent pour calculer l’effort mensuel.
              </p>
            </div>
          </div>
          <div className="mt-5">
            <ObjectiveForm onSaved={refresh} />
          </div>
        </article>

        <article className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#fff0e8] text-[#b66547]">
              <BellRing aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold">Programmer un rappel</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Crédits, factures, accréditations ou toute autre échéance.
              </p>
            </div>
          </div>
          <div className="mt-5">
            <ReminderForm onSaved={refresh} />
          </div>
        </article>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Répartition par objectif</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Les parts sont recalculées dès qu’un objectif, une date ou une épargne existante
              change.
            </p>
          </div>
          {!loading && (
            <p className="text-sm font-medium text-[var(--accent)]">
              {objectives.length} objectif{objectives.length === 1 ? '' : 's'}
            </p>
          )}
        </div>
        {loading ? (
          <p className="mt-4 rounded-2xl bg-white p-5 text-sm text-[var(--muted)]">
            Chargement de vos objectifs locaux…
          </p>
        ) : allocations.length ? (
          <div className="mt-4 space-y-3">
            {allocations.map(({ objective, amount }) => (
              <ObjectiveCard
                amount={amount}
                key={objective.id}
                objective={objective}
                share={totalAllocation ? (amount / totalAllocation) * 100 : 0}
                today={today}
                onSaved={refresh}
              />
            ))}
          </div>
        ) : (
          <EmptyState>
            Créez un objectif pour obtenir une répartition mensuelle calculée.
          </EmptyState>
        )}
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Rappels et échéances</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {upcomingReminders.length
                ? `${upcomingReminders.length} échéance${upcomingReminders.length === 1 ? '' : 's'} dans les 7 prochains jours ou en retard`
                : 'Aucune échéance en retard ou prévue dans les 7 prochains jours'}
            </p>
          </div>
          <ReminderNotificationSettings />
        </div>
        {loading ? (
          <p className="mt-4 rounded-2xl bg-white p-5 text-sm text-[var(--muted)]">
            Chargement des rappels locaux…
          </p>
        ) : reminders.length ? (
          <div className="mt-4 space-y-3">
            {reminders.map((reminder) => (
              <ReminderCard
                key={reminder.id}
                reminder={reminder}
                today={today}
                onToggle={completeReminder}
              />
            ))}
          </div>
        ) : (
          <EmptyState>
            Ajoutez une échéance pour recevoir un rappel visuel dans MonPilot.
          </EmptyState>
        )}
      </section>
    </div>
  )
}

function ObjectiveForm({
  objective,
  onSaved,
}: {
  objective?: LocalObjective
  onSaved: () => void
}) {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setSuccess(false)
    const form = event.currentTarget
    const values = new FormData(form)
    try {
      const input: ObjectiveInput = {
        id: objective?.id,
        name: String(values.get('name') ?? ''),
        targetAmount: Number(values.get('targetAmount')),
        currentAmount: Number(values.get('currentAmount')),
        deadline: String(values.get('deadline') ?? ''),
      }
      await saveLocalObjective(input)
      if (!objective) form.reset()
      setSuccess(true)
      setMessage('Objectif enregistré sur cet appareil.')
      onSaved()
    } catch (caught) {
      setMessage(
        caught instanceof Error ? caught.message : 'Impossible d’enregistrer cet objectif.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="form-3d grid gap-4 sm:grid-cols-2" onSubmit={submit}>
      <label className="block text-sm font-medium sm:col-span-2">
        Nom de l’objectif
        <input
          className={fieldClass}
          defaultValue={objective?.name ?? ''}
          maxLength={100}
          name="name"
          placeholder="Ex. Fonds d’urgence"
          required
        />
      </label>
      <label className="block text-sm font-medium">
        Montant cible (XOF)
        <input
          className={fieldClass}
          defaultValue={objective?.targetAmount}
          min="1"
          name="targetAmount"
          required
          step="1"
          type="number"
        />
      </label>
      <label className="block text-sm font-medium">
        Déjà épargné (XOF)
        <input
          className={fieldClass}
          defaultValue={objective?.currentAmount ?? 0}
          min="0"
          name="currentAmount"
          required
          step="1"
          type="number"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Date cible
        <input
          className={fieldClass}
          defaultValue={objective?.deadline ?? ''}
          min={todayInAbidjan()}
          name="deadline"
          required
          type="date"
        />
      </label>
      <button
        className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--canvas)] transition hover:bg-[var(--accent)] disabled:opacity-60 sm:col-span-2"
        disabled={pending}
        type="submit"
      >
        <Plus aria-hidden="true" size={16} />
        {pending ? 'Enregistrement…' : objective ? 'Mettre à jour' : 'Créer l’objectif'}
      </button>
      {message && (
        <p
          className={`text-sm sm:col-span-2 ${success ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}
          role={success ? 'status' : 'alert'}
        >
          {message}
        </p>
      )}
    </form>
  )
}

function ReminderForm({ onSaved }: { onSaved: () => void }) {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setSuccess(false)
    const form = event.currentTarget
    const values = new FormData(form)
    const amountText = String(values.get('amount') ?? '').trim()
    try {
      await saveLocalReminder({
        title: String(values.get('title') ?? ''),
        type: String(values.get('type') ?? '') as LocalReminderType,
        amount: amountText ? Number(amountText) : null,
        dueDate: String(values.get('dueDate') ?? ''),
        isCompleted: false,
      })
      form.reset()
      setSuccess(true)
      setMessage('Rappel enregistré sur cet appareil.')
      onSaved()
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Impossible d’enregistrer ce rappel.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="form-3d grid gap-4 sm:grid-cols-2" onSubmit={submit}>
      <label className="block text-sm font-medium sm:col-span-2">
        Intitulé
        <input
          className={fieldClass}
          maxLength={120}
          name="title"
          placeholder="Ex. Remboursement du prêt"
          required
        />
      </label>
      <label className="block text-sm font-medium">
        Type d’échéance
        <select className={fieldClass} defaultValue="CREDIT" name="type">
          {Object.entries(reminderLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Montant (facultatif, XOF)
        <input className={fieldClass} min="1" name="amount" step="1" type="number" />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Date de l’échéance
        <input
          className={fieldClass}
          defaultValue={todayInAbidjan()}
          min={todayInAbidjan()}
          name="dueDate"
          required
          type="date"
        />
      </label>
      <button
        className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--canvas)] transition hover:bg-[var(--accent)] disabled:opacity-60 sm:col-span-2"
        disabled={pending}
        type="submit"
      >
        <BellRing aria-hidden="true" size={16} />
        {pending ? 'Enregistrement…' : 'Programmer le rappel'}
      </button>
      {message && (
        <p
          className={`text-sm sm:col-span-2 ${success ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}
          role={success ? 'status' : 'alert'}
        >
          {message}
        </p>
      )}
    </form>
  )
}

function ObjectiveCard({
  amount,
  objective,
  share,
  today,
  onSaved,
}: {
  amount: number
  objective: LocalObjective
  share: number
  today: string
  onSaved: () => void
}) {
  const progress = Math.min(100, (objective.currentAmount / objective.targetAmount) * 100)
  const overdue = objective.deadline < today && progress < 100

  return (
    <article className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold">{objective.name}</h3>
            {overdue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fff0e8] px-2.5 py-1 text-xs font-medium text-[#a85338]">
                <AlertTriangle aria-hidden="true" size={13} />
                En retard
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Échéance : {formatOperationDate(objective.deadline)}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-[var(--muted)]">À répartir chaque mois</p>
          <p className="mt-1 text-lg font-semibold text-[var(--accent)]">
            <MoneyAmount value={amount} />
          </p>
        </div>
      </div>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-[var(--line)]">
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[var(--muted)]">
        <span>
          <MoneyAmount value={objective.currentAmount} /> épargnés sur{' '}
          <MoneyAmount value={objective.targetAmount} />
        </span>
        <span>
          {share.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}% du budget d’objectifs
        </span>
      </div>
      <details className="mt-4 border-t border-[var(--line)] pt-4">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--accent)]">
          Modifier l’objectif
        </summary>
        <div className="mt-4">
          <ObjectiveForm objective={objective} onSaved={onSaved} />
        </div>
      </details>
    </article>
  )
}

function ReminderCard({
  reminder,
  today,
  onToggle,
}: {
  reminder: LocalReminder
  today: string
  onToggle: (reminder: LocalReminder) => void
}) {
  const overdue = !reminder.isCompleted && reminder.dueDate < today
  const soon =
    !reminder.isCompleted && reminder.dueDate >= today && reminder.dueDate <= addDays(today, 7)
  return (
    <article
      className={`glass-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center ${
        overdue ? 'border-[#efc5bf] bg-[#fff8f6]' : ''
      } ${reminder.isCompleted ? 'opacity-65' : ''}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${
            overdue ? 'bg-[#fff0e8] text-[#a85338]' : 'bg-[var(--canvas)] text-[var(--muted)]'
          }`}
        >
          {overdue ? (
            <AlertTriangle aria-hidden="true" size={18} />
          ) : (
            <CalendarClock aria-hidden="true" size={18} />
          )}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-medium">{reminder.title}</h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {reminderLabels[reminder.type]} · {formatOperationDate(reminder.dueDate)}
            {reminder.amount !== null && (
              <>
                {' · '}
                <MoneyAmount value={reminder.amount} />
              </>
            )}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              reminder.isCompleted
                ? 'text-[var(--muted)]'
                : overdue
                  ? 'text-[var(--danger)]'
                  : soon
                    ? 'text-[#a85338]'
                    : 'text-[var(--accent)]'
            }`}
          >
            {reminder.isCompleted
              ? 'Traitée'
              : overdue
                ? 'Échéance dépassée'
                : soon
                  ? 'À venir dans les 7 jours'
                  : 'À venir'}
          </p>
        </div>
      </div>
      <button
        className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[var(--line)] bg-white/70 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] sm:self-center"
        onClick={() => onToggle(reminder)}
        type="button"
      >
        <Check aria-hidden="true" size={15} />
        {reminder.isCompleted ? 'Rouvrir' : 'Marquer comme traitée'}
      </button>
    </article>
  )
}

function SummaryCard({
  label,
  value,
  detail,
}: {
  label: string
  value: number
  detail?: ReactNode
}) {
  return (
    <article className="glass-panel rounded-3xl p-5">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-4 text-2xl font-semibold tracking-[-0.04em]">
        <MoneyAmount value={value} />
      </p>
      {detail && <p className="mt-1.5 text-xs text-[var(--muted)]">{detail}</p>}
    </article>
  )
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-2xl border border-dashed border-[var(--line)] bg-white/50 p-6 text-center text-sm text-[var(--muted)]">
      {children}
    </p>
  )
}

function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00.000Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}
