import type { TransactionType } from '@/lib/local-finance'

type CategoryRule = {
  category: string
  keywords: readonly string[]
}

const expenseRules: readonly CategoryRule[] = [
  {
    category: 'Alimentation',
    keywords: [
      'achat alimentaire',
      'attieke',
      'boulangerie',
      'courses',
      'epicerie',
      'fruits',
      'legumes',
      'marche',
      'pain',
      'poisson',
      'supermarche',
      'viande',
    ],
  },
  {
    category: 'Restauration',
    keywords: [
      'cafe',
      'dejeuner',
      'diner',
      'glovo',
      'livraison repas',
      'maquis',
      'repas',
      'restaurant',
    ],
  },
  {
    category: 'Transport',
    keywords: [
      'carburant',
      'essence',
      'gasoil',
      'parking',
      'taxi',
      'transport',
      'uber',
      'woro woro',
      'yango',
    ],
  },
  {
    category: 'Logement et factures',
    keywords: [
      'canal',
      'cie',
      'electricite',
      'facture',
      'gaz',
      'internet',
      'loyer',
      'sodeci',
      'eau',
      'wifi',
    ],
  },
  {
    category: 'Santé',
    keywords: [
      'clinique',
      'consultation',
      'hopital',
      'medecin',
      'medicament',
      'pharmacie',
      'soins',
    ],
  },
  {
    category: 'Éducation',
    keywords: [
      'ecole',
      'formation',
      'inscription',
      'scolarite',
      'universite',
    ],
  },
  {
    category: 'Frais bancaires',
    keywords: ['commission', 'frais', 'retrait'],
  },
  {
    category: 'Shopping',
    keywords: ['chaussures', 'shopping', 'vetement', 'vetements'],
  },
  {
    category: 'Loisirs',
    keywords: ['abonnement', 'cinema', 'loisir', 'sport', 'vacances'],
  },
]

const incomeRules: readonly CategoryRule[] = [
  {
    category: 'Salaire',
    keywords: ['paie', 'remuneration', 'salaire'],
  },
  {
    category: 'Prime',
    keywords: ['bonus', 'prime'],
  },
  {
    category: 'Vente',
    keywords: ['client', 'commande', 'vente'],
  },
  {
    category: 'Remboursement',
    keywords: ['rembourse', 'remboursement'],
  },
]

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr-FR')
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function containsKeyword(text: string, keyword: string) {
  return ` ${text} `.includes(` ${normalizeText(keyword)} `)
}

export function suggestTransactionCategory(
  description: string,
  type: TransactionType,
) {
  if (type === 'TRANSFER') return null

  const text = normalizeText(description)
  if (!text) return null

  const rules = type === 'INCOME' ? incomeRules : expenseRules
  return (
    rules.find((rule) =>
      rule.keywords.some((keyword) => containsKeyword(text, keyword)),
    )?.category ?? null
  )
}
