import { describe, expect, it } from 'vitest'
import {
  calculateBalances,
  calculateMonthlyObjectiveAllocation,
} from '@/lib/finance-calculations'

const accounts = [
  { id: 'cash', initialBalance: 10_000 },
  { id: 'wallet', initialBalance: -500 },
]

describe('calculateBalances', () => {
  it('applies confirmed income and expense without treating transfers as expenses', () => {
    const balances = calculateBalances(accounts, [
      {
        account: 'cash',
        amount: 5_000,
        status: 'CONFIRMED',
        type: 'INCOME',
      },
      {
        account: 'cash',
        amount: 2_000,
        status: 'CONFIRMED',
        type: 'EXPENSE',
      },
      {
        account: 'cash',
        amount: 3_000,
        destinationAccount: 'wallet',
        status: 'CONFIRMED',
        type: 'TRANSFER',
      },
    ])

    expect(balances.get('cash')).toBe(10_000)
    expect(balances.get('wallet')).toBe(2_500)
  })

  describe('calculateMonthlyObjectiveAllocation', () => {
    it('splits the remaining target across the current month and the deadline month', () => {
      expect(
        calculateMonthlyObjectiveAllocation(100_000, 20_000, '2026-03-10', '2026-01-15'),
      ).toBe(26_667)
    })

    it('returns zero for a completed objective and the remaining amount for an overdue one', () => {
      expect(
        calculateMonthlyObjectiveAllocation(100_000, 100_000, '2026-01-01', '2026-02-01'),
      ).toBe(0)
      expect(
        calculateMonthlyObjectiveAllocation(100_000, 25_000, '2026-01-01', '2026-02-01'),
      ).toBe(75_000)
    })
  })

  it('ignores planned and canceled transactions', () => {
    const balances = calculateBalances(accounts, [
      {
        account: 'cash',
        amount: 8_000,
        status: 'PLANNED',
        type: 'INCOME',
      },
      {
        account: 'cash',
        amount: 4_000,
        status: 'CANCELED',
        type: 'EXPENSE',
      },
    ])

    expect(balances.get('cash')).toBe(10_000)
  })

  it('ignores transaction relations to accounts outside the supplied set', () => {
    const balances = calculateBalances(accounts, [
      {
        account: 'deleted-account',
        amount: 1_000,
        status: 'CONFIRMED',
        type: 'INCOME',
      },
    ])

    expect(balances.get('cash')).toBe(10_000)
    expect(balances.has('deleted-account')).toBe(false)
  })
})
