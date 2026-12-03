'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { TransactionForm } from '@/app/(frontend)/transactions/TransactionForm'
import { MoneyAmount } from '@/components/DisplayPreferences'
import { useLocalFinanceData } from '@/lib/use-local-finance'
import { formatOperationDate } from '@/lib/finance-calculations'
import type { LocalTransaction, TransactionStatus, TransactionType } from '@/lib/local-finance'

const typeLabels: Record<TransactionType, string> = {
  INCOME: 'Revenu',
  EXPENSE: 'Dépense',
  TRANSFER: 'Transfert',
}

const statusLabels: Record<TransactionStatus, string> = {
  PLANNED: 'Prévue',
  CONFIRMED: 'Confirmée',
  CANCELED: 'Annulée',
}

const fieldClass =
  'mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]'

export function TransactionsWorkspace() {
  const { accounts, transactions, loading, error, refresh } = useLocalFinanceData()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [account, setAccount] = useState('')
  const [category, setCategory] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false)

  const accountNames = useMemo(
    () => new Map(accounts.map((item) => [item.id, item.name])),
    [accounts],
  )
  const categories = useMemo(
    () =>
      [
        ...new Set(
          transactions
            .map((transaction) => transaction.category)
            .filter((name): name is string => Boolean(name)),
        ),
      ].sort((a, b) => a.localeCompare(b, 'fr-FR')),
    [transactions],
  )
  const filteredTransactions = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('fr-FR')
    return transactions.filter((transaction) => {
      if (type && transaction.type !== type) return false
      if (status && transaction.status !== status) return false
      if (
        account &&
        transaction.account !== account &&
        transaction.destinationAccount !== account
      ) {
        return false
      }
      if (category && transaction.category !== category) return false
      if (from && transaction.date < from) return false
      if (to && transaction.date > to) return false
      if (
        needle &&
        !`${transaction.description} ${transaction.category ?? ''}`
          .toLocaleLowerCase('fr-FR')
          .includes(needle)
      ) {
        return false
      }
      return true
    })
  }, [account, category, from, query, status, to, transactions, type])
  const activeAccounts = accounts
    .filter((item) => item.isActive)
    .map(({ id, name }) => ({ id, name }))
  const activeFilterCount = [query, type, status, account, category, from, to].filter(
    Boolean,
  ).length

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[var(--muted)]">Revenus, dépenses et transferts</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em]">Transactions</h1>
        </div>
        {!loading && (
          <p className="text-sm text-[var(--muted)]">
            {filteredTransactions.length} opération
            {filteredTransactions.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <section className="glass-panel mt-7 rounded-3xl p-5 sm:p-7" id="transaction-form">
        <h2 className="text-lg font-semibold">Ajouter une opération</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Les catégories sont suggérées localement à partir de la description, sans service externe.
          Les modifications se synchronisent entre les onglets ouverts de ce navigateur. Seules les
          opérations confirmées modifient les soldes; les transferts ne sont ni revenus ni dépenses.
        </p>
        {activeAccounts.length ? (
          <div className="mt-5">
            <TransactionForm accounts={activeAccounts} onSaved={refresh} />
          </div>
        ) : (
          <div className="mt-5 rounded-2xl bg-[var(--canvas)] p-5">
            <p className="text-sm font-medium">
              {accounts.length
                ? 'Aucun compte actif. Réactivez-en un avant d’ajouter une opération.'
                : 'Créez un compte avant d’ajouter une opération.'}
            </p>
            <Link
              className="mt-3 inline-flex text-sm font-semibold text-[var(--accent)] hover:underline"
              href="/accounts"
            >
              Configurer mes comptes
            </Link>
          </div>
        )}
      </section>

      <section aria-label="Filtres des transactions" className="mt-6">
        <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-sm">
          <div className="flex items-center gap-2 p-2">
            <label className="flex min-w-0 flex-1 items-center gap-3 px-2">
              <Search aria-hidden="true" className="shrink-0 text-[var(--muted)]" size={18} />
              <span className="sr-only">Recherche</span>
              <input
                className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:ring-0"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher une description ou catégorie"
                type="search"
                value={query}
              />
            </label>
            <button
              aria-label={`Filtres avancés${activeFilterCount ? ` (${activeFilterCount} actifs)` : ''}`}
              aria-controls="advanced-transaction-filters"
              aria-expanded={advancedFiltersOpen}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              onClick={() => setAdvancedFiltersOpen((open) => !open)}
              type="button"
            >
              <SlidersHorizontal aria-hidden="true" size={16} />
              <span className="hidden sm:inline">Filtres</span>
              {activeFilterCount > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-[var(--accent-soft)] text-xs text-[var(--accent)]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
          <div
            className={`grid gap-3 border-t border-[var(--line)] p-4 sm:grid-cols-2 lg:grid-cols-4 ${
              advancedFiltersOpen ? '' : 'hidden'
            }`}
            id="advanced-transaction-filters"
          >
            <label className="text-xs font-medium text-[var(--muted)]">
              Type
              <select
                className={fieldClass}
                onChange={(event) => setType(event.target.value)}
                value={type}
              >
                <option value="">Tous</option>
                <option value="INCOME">Revenu</option>
                <option value="EXPENSE">Dépense</option>
                <option value="TRANSFER">Transfert</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[var(--muted)]">
              Statut
              <select
                className={fieldClass}
                onChange={(event) => setStatus(event.target.value)}
                value={status}
              >
                <option value="">Tous</option>
                <option value="PLANNED">Prévue</option>
                <option value="CONFIRMED">Confirmée</option>
                <option value="CANCELED">Annulée</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[var(--muted)]">
              Compte
              <select
                className={fieldClass}
                onChange={(event) => setAccount(event.target.value)}
                value={account}
              >
                <option value="">Tous</option>
                {accounts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[var(--muted)]">
              Catégorie
              <select
                className={fieldClass}
                onChange={(event) => setCategory(event.target.value)}
                value={category}
              >
                <option value="">Toutes</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[var(--muted)]">
              Du
              <input
                className={fieldClass}
                onChange={(event) => setFrom(event.target.value)}
                type="date"
                value={from}
              />
            </label>
            <label className="text-xs font-medium text-[var(--muted)]">
              Au
              <input
                className={fieldClass}
                onChange={(event) => setTo(event.target.value)}
                type="date"
                value={to}
              />
            </label>
            <button
              className="self-end rounded-full px-3 py-2.5 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={activeFilterCount === 0}
              onClick={() => {
                setQuery('')
                setType('')
                setStatus('')
                setAccount('')
                setCategory('')
                setFrom('')
                setTo('')
              }}
              type="button"
            >
              Effacer les filtres
            </button>
          </div>
        </div>
      </section>

      <section aria-live="polite" className="mt-6 space-y-3">
        {loading ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-[var(--muted)]">
            Chargement des opérations locales…
          </p>
        ) : error ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-[var(--danger)]" role="alert">
            {error}
          </p>
        ) : filteredTransactions.length ? (
          filteredTransactions.map((transaction) => (
            <TransactionCard
              accounts={accounts}
              accountNames={accountNames}
              key={transaction.id}
              onSaved={refresh}
              transaction={transaction}
            />
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-[var(--line)] bg-white p-8 text-center">
            <p className="text-sm text-[var(--muted)]">
              {transactions.length
                ? 'Aucune opération ne correspond à ces filtres.'
                : 'Aucune opération locale. Ajoutez votre première opération ci-dessus.'}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

function TransactionCard({
  accounts,
  accountNames,
  onSaved,
  transaction,
}: {
  accounts: Array<{ id: string; name: string; isActive: boolean }>
  accountNames: Map<string, string>
  onSaved: () => void
  transaction: LocalTransaction
}) {
  const isIncome = transaction.type === 'INCOME'
  const isTransfer = transaction.type === 'TRANSFER'
  const editAccounts = accounts
    .filter(
      (item) =>
        item.isActive ||
        item.id === transaction.account ||
        item.id === transaction.destinationAccount,
    )
    .map(({ id, name }) => ({ id, name }))

  return (
    <article className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--canvas)] text-[var(--muted)]">
            {isTransfer ? (
              <ArrowLeftRight aria-hidden="true" size={18} />
            ) : isIncome ? (
              <ArrowUpRight aria-hidden="true" size={18} />
            ) : (
              <ArrowDownRight aria-hidden="true" size={18} />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{transaction.description}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {formatOperationDate(transaction.date)} · {typeLabels[transaction.type]}
              {transaction.category ? ` · ${transaction.category}` : ''}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {isTransfer
                ? `${accountNames.get(transaction.account) ?? 'Compte'} → ${accountNames.get(transaction.destinationAccount ?? '') ?? 'Compte'}`
                : (accountNames.get(transaction.account) ?? 'Compte')}
              {' · '}
              {statusLabels[transaction.status]}
            </p>
          </div>
        </div>
        <p
          className={`text-lg font-semibold ${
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
      <details className="mt-4 border-t border-[var(--line)] pt-4">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--accent)]">
          Modifier
        </summary>
        <div className="mt-4">
          <TransactionForm accounts={editAccounts} onSaved={onSaved} transaction={transaction} />
        </div>
      </details>
    </article>
  )
}
