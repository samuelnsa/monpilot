'use client'

import { useState, type FormEvent } from 'react'
import {
  saveLocalAccount,
  type AccountType,
  type LocalAccount,
} from '@/lib/local-finance'

const fieldClass =
  'mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3.5 py-3 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--accent)]'

export function AccountForm({
  account,
  onSaved,
}: {
  account?: LocalAccount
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
    const accountType = String(values.get('accountType') ?? '') as AccountType
    const balanceText = String(values.get('initialBalance') ?? '').trim()
    const activeText = String(values.get('isActive') ?? '')

    try {
      if (!/^-?\d+$/.test(balanceText) || !Number.isSafeInteger(Number(balanceText))) {
        throw new Error('Le solde initial doit être un entier sûr en XOF.')
      }
      if (activeText !== 'true' && activeText !== 'false') {
        throw new Error('Choisissez un statut de compte valide.')
      }
      await saveLocalAccount({
        id: account?.id,
        name: String(values.get('name') ?? ''),
        accountType,
        initialBalance: Number(balanceText),
        isActive: activeText === 'true',
      })
      if (!account) form.reset()
      setSuccess(true)
      setMessage('Compte enregistré sur cet appareil.')
      onSaved()
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Impossible d’enregistrer ce compte.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="form-3d grid gap-4 sm:grid-cols-2" onSubmit={submit}>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Nom du compte
        <input
          className={fieldClass}
          defaultValue={account?.name}
          maxLength={80}
          name="name"
          placeholder="Ex. Compte courant"
          required
          type="text"
        />
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Type de compte
        <select
          className={fieldClass}
          defaultValue={account?.accountType ?? 'BANK'}
          name="accountType"
        >
          <option value="BANK">Compte bancaire</option>
          <option value="MOBILE_MONEY">Portefeuille mobile</option>
          <option value="CASH">Espèces</option>
        </select>
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Solde initial (XOF)
        <input
          className={fieldClass}
          defaultValue={account?.initialBalance ?? 0}
          name="initialBalance"
          required
          step="1"
          type="number"
        />
      </label>
      <label className="block text-sm font-medium text-[var(--ink)]">
        Statut
        <select
          className={fieldClass}
          defaultValue={account?.isActive === false ? 'false' : 'true'}
          name="isActive"
        >
          <option value="true">Actif</option>
          <option value="false">Archivé</option>
        </select>
      </label>
      <div className="flex items-end">
        <button
          className="w-full rounded-full bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--canvas)] transition hover:bg-[var(--accent)] disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending ? 'Enregistrement…' : account ? 'Enregistrer' : 'Créer le compte'}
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
