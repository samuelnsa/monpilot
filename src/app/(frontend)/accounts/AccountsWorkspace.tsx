'use client'

import Link from 'next/link'
import { useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload, WalletCards } from 'lucide-react'
import { AccountForm } from '@/app/(frontend)/accounts/AccountForm'
import { createFinanceBackup, importFinanceBackup } from '@/lib/local-finance'
import { AmountVisibilityToggle, MoneyAmount } from '@/components/DisplayPreferences'
import { accountCardThemes } from '@/lib/account-card-themes'
import { calculateBalances } from '@/lib/finance-calculations'
import { useLocalFinanceData } from '@/lib/use-local-finance'

const accountTypes = {
  BANK: 'Compte bancaire',
  MOBILE_MONEY: 'Portefeuille mobile',
  CASH: 'Espèces',
} as const

export function AccountsWorkspace() {
  const { accounts, transactions, loading, error, refresh } = useLocalFinanceData()
  const fileInput = useRef<HTMLInputElement>(null)
  const [backupMessage, setBackupMessage] = useState('')
  const [backupError, setBackupError] = useState(false)
  const [backupPending, setBackupPending] = useState(false)
  const balances = calculateBalances(accounts, transactions)

  async function exportBackup() {
    setBackupPending(true)
    setBackupError(false)
    setBackupMessage('')
    try {
      const backup = await createFinanceBackup()
      const file = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(file)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `monpilot-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
      setBackupMessage('Sauvegarde téléchargée.')
    } catch (caught) {
      setBackupError(true)
      setBackupMessage(
        caught instanceof Error ? caught.message : 'Impossible de créer la sauvegarde.',
      )
    } finally {
      setBackupPending(false)
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setBackupPending(true)
    setBackupError(false)
    setBackupMessage('')
    try {
      const backup = JSON.parse(await file.text()) as unknown
      const result = await importFinanceBackup(backup)
      refresh()
      setBackupMessage(
        `${result.importedAccounts} compte(s), ${result.importedTransactions} opération(s), ${result.importedObjectives} objectif(s) et ${result.importedReminders} rappel(s) importés. ${result.skippedTransactions} opération(s) ignorées car un compte lié manque.`,
      )
    } catch (caught) {
      setBackupError(true)
      setBackupMessage(
        caught instanceof Error ? caught.message : 'Impossible d’importer ce fichier.',
      )
    } finally {
      input.value = ''
      setBackupPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[var(--muted)]">Votre patrimoine, compte par compte</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em]">Mes comptes</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/55 px-4 py-2.5 text-sm font-medium shadow-sm backdrop-blur-xl hover:border-[var(--accent)] disabled:opacity-50"
            disabled={backupPending}
            onClick={() => fileInput.current?.click()}
            type="button"
          >
            <Upload aria-hidden="true" size={16} />
            Importer
          </button>
          <button
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-[var(--canvas)] hover:bg-[var(--accent)] disabled:opacity-50"
            disabled={backupPending || loading}
            onClick={exportBackup}
            type="button"
          >
            <Download aria-hidden="true" size={16} />
            Exporter
          </button>
          <input
            accept="application/json,.json"
            className="sr-only"
            onChange={importBackup}
            ref={fileInput}
            type="file"
          />
        </div>
      </div>

      {backupMessage && (
        <p
          className={`mt-3 text-sm ${backupError ? 'text-[var(--danger)]' : 'text-[var(--accent)]'}`}
          role={backupError ? 'alert' : 'status'}
        >
          {backupMessage}
        </p>
      )}

      <section className="glass-panel mt-7 rounded-3xl p-5 sm:p-7">
        <h2 className="text-lg font-semibold">Ajouter un compte</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Les soldes initiaux négatifs sont permis; les montants sont saisis en XOF entiers.
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Archiver conserve l’historique, mais exclut le compte du solde disponible.
        </p>
        <div className="mt-5">
          <AccountForm onSaved={refresh} />
        </div>
      </section>

      <section className="mt-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Mes cartes de comptes</h2>
          {!loading && (
            <span className="text-xs text-[var(--muted)]">{accounts.length} au total</span>
          )}
        </div>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-[var(--danger)]" role="alert">
            {error}
          </p>
        ) : accounts.length ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {accounts.map((account) => (
              <article
                className={`group relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br ${accountCardThemes[account.accountType]} p-5 text-white shadow-[0_24px_64px_rgba(9,24,22,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_34px_78px_rgba(9,24,22,0.3),inset_0_1px_0_rgba(255,255,255,0.2)] motion-reduce:transform-none`}
                key={account.id}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-14 size-48 rounded-full border border-white/10 bg-white/[0.08] blur-2xl transition-transform duration-500 group-hover:scale-125"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 -left-16 size-48 rounded-full border border-white/[0.06] bg-black/10 blur-2xl"
                />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-2xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md">
                        <WalletCards aria-hidden="true" size={20} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
                          {accountTypes[account.accountType]}
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-white">
                          {account.name}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <AmountVisibilityToggle
                        subject={`le solde du compte ${account.name}`}
                        variant="glass"
                      />
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide backdrop-blur-md ${
                          account.isActive
                            ? 'border-white/25 bg-white/15 text-white'
                            : 'border-white/20 bg-black/15 text-white/70'
                        }`}
                      >
                        {account.isActive ? 'Actif' : 'Archivé'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-8">
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/55">
                      Solde actuel
                    </p>
                    <p className="mt-2 break-words text-3xl font-semibold tracking-[-0.055em] sm:text-[2rem]">
                      <MoneyAmount value={balances.get(account.id) ?? account.initialBalance} />
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">
                      MonPilot
                    </p>
                    <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-white/70">
                      XOF
                    </span>
                  </div>

                  <details className="mt-4 border-t border-white/15 pt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-white/90 hover:text-white">
                      Modifier ou archiver
                    </summary>
                    <div className="mt-4">
                      <AccountForm account={account} onSaved={refresh} />
                    </div>
                  </details>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[var(--line)] bg-white/50 p-8 text-center backdrop-blur-xl">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-white bg-white/80 text-[var(--accent)] shadow-sm">
              <WalletCards aria-hidden="true" size={20} />
            </span>
            <p className="mt-4 text-sm font-semibold text-[var(--ink)]">
              Aucun compte pour le moment
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Ajoutez un compte pour afficher son solde ici.
            </p>
          </div>
        )}
      </section>

      <Link
        className="mt-6 inline-flex text-sm font-semibold text-[var(--accent)] hover:underline"
        href="/transactions"
      >
        Aller aux opérations
      </Link>
    </div>
  )
}

function LoadingState() {
  return (
    <p
      aria-live="polite"
      className="rounded-2xl border border-[var(--line)] bg-white p-5 text-sm text-[var(--muted)]"
    >
      Chargement des données locales…
    </p>
  )
}
