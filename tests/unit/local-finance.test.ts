import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import {
  createFinanceBackup,
  importFinanceBackup,
  listLocalAccounts,
  listLocalObjectives,
  listLocalReminders,
  listLocalTransactions,
  parseFinanceBackup,
  saveLocalAccount,
  saveLocalObjective,
  saveLocalReminder,
  saveLocalTransaction,
} from '@/lib/local-finance'

const account = {
  id: 'mp-user-1-account-1',
  name: 'Compte courant',
  accountType: 'BANK',
  initialBalance: -2_500,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const validBackup = {
  format: 'monpilot-local-finance',
  version: 1,
  exportedAt: '2026-01-01T00:00:00.000Z',
  accounts: [account],
  transactions: [
    {
      id: 'mp-user-1-transaction-1',
      type: 'EXPENSE' as string,
      amount: 1250,
      account: account.id,
      destinationAccount: null as string | null,
      date: '2026-01-01',
      description: 'Courses',
      category: 'Alimentation' as string | null,
      status: 'CONFIRMED',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
}

describe('parseFinanceBackup', () => {
  it('accepts a valid backup and preserves negative opening balances', () => {
    const backup = parseFinanceBackup(validBackup)
    expect(backup.accounts[0].initialBalance).toBe(-2500)
    expect(backup.transactions[0].account).toBe(account.id)
  })

  it('rejects invalid operation dates and fractional XOF amounts', () => {
    const badDate = structuredClone(validBackup)
    badDate.transactions[0].date = '2026-02-31'
    expect(() => parseFinanceBackup(badDate)).toThrow('invalide')

    const fractional = structuredClone(validBackup)
    fractional.transactions[0].amount = 12.5
    expect(() => parseFinanceBackup(fractional)).toThrow('invalide')
  })

  it('rejects dangling account relations in an imported backup', () => {
    const backup = structuredClone(validBackup)
    backup.transactions[0].account = 'unknown-account'
    expect(() => parseFinanceBackup(backup)).toThrow('liens incohérents')
  })

  it('rejects transfers without a distinct destination account', () => {
    const backup = structuredClone(validBackup)
    backup.transactions[0].type = 'TRANSFER'
    backup.transactions[0].destinationAccount = account.id
    backup.transactions[0].category = null
    expect(() => parseFinanceBackup(backup)).toThrow('invalide')
  })

  it('accepts version 1 backups without objectives or reminders', () => {
    const backup = parseFinanceBackup(validBackup)
    expect(backup.version).toBe(2)
    expect(backup.objectives).toEqual([])
    expect(backup.reminders).toEqual([])
  })
})

describe('local IndexedDB finance data', () => {
  it('keeps accounts and operations in one shared local workspace', async () => {
    const sourceAccount = await saveLocalAccount({
      name: 'Compte local',
      accountType: 'BANK',
      initialBalance: 500,
      isActive: true,
    })
    const destinationAccount = await saveLocalAccount({
      name: 'Compte secondaire',
      accountType: 'CASH',
      initialBalance: 0,
      isActive: true,
    })

    const transaction = await saveLocalTransaction({
      type: 'TRANSFER',
      amount: 100,
      account: sourceAccount.id,
      destinationAccount: destinationAccount.id,
      date: '2026-01-01',
      description: 'Mise de côté',
      category: null,
      status: 'CONFIRMED',
    })

    expect(await listLocalAccounts()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: sourceAccount.id }),
        expect.objectContaining({ id: destinationAccount.id }),
      ]),
    )
    expect(await listLocalTransactions()).toContainEqual(
      expect.objectContaining({
        id: transaction.id,
        account: sourceAccount.id,
        destinationAccount: destinationAccount.id,
      }),
    )
    expect(transaction).not.toHaveProperty('userId')
  })

  it('imports backups into the single workspace without retaining source ids', async () => {
    const result = await importFinanceBackup(validBackup)
    const importedAccounts = await listLocalAccounts()
    const importedTransactions = await listLocalTransactions()
    const importedAccount = importedAccounts.find(
      ({ name }) => name === account.name,
    )
    const importedTransaction = importedTransactions.find(
      ({ description }) => description === 'Courses',
    )
    expect(result).toEqual({
      importedAccounts: 1,
      importedTransactions: 1,
      skippedTransactions: 0,
      importedObjectives: 0,
      importedReminders: 0,
    })
    expect(importedAccount?.id).not.toBe(account.id)
    expect(importedTransaction?.account).toBe(importedAccount?.id)
    expect(importedAccount).not.toHaveProperty('userId')
    expect(importedTransaction).not.toHaveProperty('userId')
  })

  it('saves objectives and credit reminders in the local workspace', async () => {
    const objective = await saveLocalObjective({
      name: 'Fonds d’urgence',
      targetAmount: 100_000,
      currentAmount: 20_000,
      deadline: '2026-12-31',
    })
    const reminder = await saveLocalReminder({
      title: 'Remboursement du crédit',
      type: 'CREDIT',
      amount: 25_000,
      dueDate: '2026-06-15',
      isCompleted: false,
    })

    expect(await listLocalObjectives()).toContainEqual(
      expect.objectContaining({ id: objective.id, targetAmount: 100_000 }),
    )
    expect(await listLocalReminders()).toContainEqual(
      expect.objectContaining({ id: reminder.id, type: 'CREDIT', isCompleted: false }),
    )
    const backup = await createFinanceBackup()
    expect(backup.version).toBe(2)
    expect(backup.objectives).toContainEqual(
      expect.objectContaining({ id: objective.id }),
    )
    expect(backup.reminders).toContainEqual(
      expect.objectContaining({ id: reminder.id }),
    )
    await expect(
      saveLocalObjective({
        name: 'Objectif invalide',
        targetAmount: 100,
        currentAmount: 200,
        deadline: '2026-12-31',
      }),
    ).rejects.toThrow('compris entre 0 et la cible')
  })
})
