import { describe, expect, it } from 'vitest'
import { suggestTransactionCategory } from '@/lib/transaction-categorization'

describe('suggestTransactionCategory', () => {
  it('recognizes French expense descriptions regardless of accents or case', () => {
    expect(
      suggestTransactionCategory('Courses au marché d’Adjamé', 'EXPENSE'),
    ).toBe('Alimentation')
    expect(
      suggestTransactionCategory('Facture CIE et internet', 'EXPENSE'),
    ).toBe('Logement et factures')
  })

  it('uses income categories only for income transactions', () => {
    expect(
      suggestTransactionCategory('Salaire reçu en décembre', 'INCOME'),
    ).toBe('Salaire')
    expect(
      suggestTransactionCategory('Salaire reçu en décembre', 'EXPENSE'),
    ).toBeNull()
  })

  it('does not categorize transfers or descriptions without a known rule', () => {
    expect(
      suggestTransactionCategory('Transfert vers le compte épargne', 'TRANSFER'),
    ).toBeNull()
    expect(
      suggestTransactionCategory('Opération diverse', 'EXPENSE'),
    ).toBeNull()
  })
})
