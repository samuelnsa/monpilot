'use client'

import { useState, type FormEvent } from 'react'
import {
  saveLocalTransaction,
  type LocalTransaction,
  type TransactionStatus,
  type TransactionType,
} from '@/lib/local-finance'
import { suggestTransactionCategory } from '@/lib/transaction-categorization'

type AccountOption = { id: string; name: string }

const fieldClass =
  'mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3.5 py-3 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--accent)]'

export function TransactionForm({
  accounts,
  onSaved,
  transaction,
}: {
  accounts: AccountOption[]
  onSaved: () => void
  transaction?: LocalTransaction
}) {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)
  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? 'EXPENSE',
  )
  const [description, setDescription] = useState(
    transaction?.description ?? '',
  )
  const [category, setCategory] = useState(transaction?.category ?? '')
  const [categoryEdited, setCategoryEdited] = useState(
    Boolean(transaction?.category),
  )
  const suggestion = suggestTransactionCategory(description, type)

  function updateType(nextType: TransactionType) {
    setType(nextType)
    if (nextType === 'TRANSFER') {
      setCategory('')
      setCategoryEdited(false)
    } else if (!categoryEdited) {
      setCategory(suggestTransactionCategory(description, nextType) ?? '')
    }
  }

  function updateDescription(nextDescription: string) {
    setDescription(nextDescription)
    if (!categoryEdited) {
      setCategory(suggestTransactionCategory(nextDescription, type) ?? '')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setSuccess(false)
    const form = event.currentTarget
    const values = new FormData(form)
    const amountText = String(values.get('amount') ?? '').trim()

    try {
      if (!/^\d+$/.test(amountText) || !Number.isSafeInteger(Number(amountText))) {
        throw new Error('Le montant doit être un entier sûr en XOF.')
      }
      await saveLocalTransaction({
        id: transaction?.id,
        type: String(values.get('type') ?? '') as TransactionType,
        amount: Number(amountText),
        account: String(values.get('account') ?? ''),
        destinationAccount: String(values.get('destinationAccount') ?? '') || null,
        date: String(values.get('date') ?? ''),
        description: String(values.get('description') ?? ''),
        category: String(values.get('category') ?? '') || null,
        status: String(values.get('status') ?? '') as TransactionStatus,
      })
      if (!transaction) {
        form.reset()
        setType('EXPENSE')
        setDescription('')
        setCategory('')
        setCategoryEdited(false)
      }
      setSuccess(true)
      setMessage('Opération enregistrée sur cet appareil.')
      onSaved()
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Impossible d’enregistrer cette opération.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="form-3d grid gap-4 sm:grid-cols-2" onSubmit={submit}>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Type d’opération
        <select
          className={fieldClass}
          onChange={(event) =>
            updateType(event.currentTarget.value as TransactionType)
          }
          name="type"
          value={type}
        >
          <option value="INCOME">Revenu</option>
          <option value="EXPENSE">Dépense</option>
          <option value="TRANSFER">Transfert</option>
        </select>
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Montant (XOF)
        <input
          className={fieldClass}
          defaultValue={transaction?.amount}
          min="1"
          name="amount"
          required
          step="1"
          type="number"
        />
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Compte source
        <select
          className={fieldClass}
          defaultValue={transaction?.account ?? ''}
          name="account"
          required
        >
          <option disabled value="">
            Choisir un compte
          </option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Compte destinataire (transfert)
        <select
          className={fieldClass}
          defaultValue={transaction?.destinationAccount ?? ''}
          name="destinationAccount"
        >
          <option value="">Aucun</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Date
        <input
          className={fieldClass}
          defaultValue={transaction?.date ?? new Date().toISOString().slice(0, 10)}
          name="date"
          required
          type="date"
        />
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Catégorie (facultative)
        <input
          className={fieldClass}
          maxLength={80}
          name="category"
          onChange={(event) => {
            const nextCategory = event.currentTarget.value
            setCategory(nextCategory)
            setCategoryEdited(Boolean(nextCategory.trim()))
          }}
          placeholder="Ex. Alimentation"
          type="text"
          value={category}
        />
        <p aria-live="polite" className="mt-1 text-xs text-[var(--muted)]">
          {type === 'TRANSFER'
            ? 'Les transferts ne sont pas catégorisés.'
            : categoryEdited
              ? 'Vous pouvez modifier cette catégorie.'
              : suggestion
                ? `Suggestion automatique : ${suggestion}.`
                : 'Décrivez l’opération pour obtenir une suggestion.'}
        </p>
      </label>
      <label className="block text-sm font-medium text-[var(--ink)] sm:col-span-2">
        Description
        <input
          className={fieldClass}
          maxLength={160}
          name="description"
          onChange={(event) => updateDescription(event.currentTarget.value)}
          required
          type="text"
          value={description}
        />
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        État
        <select
          className={fieldClass}
          defaultValue={transaction?.status ?? 'CONFIRMED'}
          name="status"
        >
          <option value="PLANNED">Prévue</option>
          <option value="CONFIRMED">Confirmée</option>
          <option value="CANCELED">Annulée</option>
        </select>
      </label>
      <div className="flex items-end">
        <button
          className="w-full rounded-full bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--canvas)] transition hover:bg-[var(--accent)] disabled:opacity-60"
          disabled={pending || accounts.length === 0}
          type="submit"
        >
          {pending
            ? 'Enregistrement…'
            : transaction
              ? 'Enregistrer les modifications'
              : 'Ajouter l’opération'}
        </button>
      </div>
      {message && (
        <p
          className={`sm:col-span-2 text-sm ${success ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}
          role={success ? 'status' : 'alert'}
        >
          {message}
        </p>
      )}
    </form>
  )
}
