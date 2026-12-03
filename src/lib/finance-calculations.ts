type BalanceAccount = {
  id: string
  initialBalance: number
}

type BalanceTransaction = {
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  amount: number
  account: string | { id: string }
  destinationAccount?: string | { id: string } | null
  status: 'PLANNED' | 'CONFIRMED' | 'CANCELED'
}

export function relationId(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object' || !('id' in value)) return undefined
  return typeof value.id === 'string' ? value.id : undefined
}

export function calculateBalances(
  accounts: BalanceAccount[],
  transactions: BalanceTransaction[],
) {
  const balances = new Map(
    accounts.map((account) => [account.id, account.initialBalance]),
  )

  for (const transaction of transactions) {
    if (transaction.status !== 'CONFIRMED') continue

    const accountId = relationId(transaction.account)
    if (!accountId || !balances.has(accountId)) continue
    const accountBalance = balances.get(accountId)
    if (accountBalance === undefined) continue

    if (transaction.type === 'INCOME') {
      balances.set(accountId, accountBalance + transaction.amount)
    } else {
      balances.set(accountId, accountBalance - transaction.amount)
      if (transaction.type === 'TRANSFER') {
        const destinationId = relationId(transaction.destinationAccount)
        const destinationBalance = destinationId ? balances.get(destinationId) : undefined
        if (destinationId && destinationBalance !== undefined) {
          balances.set(destinationId, destinationBalance + transaction.amount)
        }
      }
    }
  }

  return balances
}

export function dateOnly(value: string) {
  return new Date(value).toISOString().slice(0, 10)
}

export function formatOperationDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${dateOnly(value)}T00:00:00.000Z`))
}

export function calculateMonthlyObjectiveAllocation(
  targetAmount: number,
  currentAmount: number,
  deadline: string,
  today: string,
) {
  const remaining = Math.max(0, targetAmount - currentAmount)
  if (remaining === 0) return 0
  if (deadline < today) return remaining

  const currentMonth = today.slice(0, 7).split('-').map(Number)
  const deadlineMonth = deadline.slice(0, 7).split('-').map(Number)
  const months =
    (deadlineMonth[0] - currentMonth[0]) * 12 +
    deadlineMonth[1] -
    currentMonth[1] +
    1
  return Math.ceil(remaining / Math.max(1, months))
}
