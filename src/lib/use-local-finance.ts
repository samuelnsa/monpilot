'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  listLocalAccounts,
  listLocalObjectives,
  listLocalReminders,
  listLocalTransactions,
  subscribeToFinanceChanges,
  type LocalAccount,
  type LocalObjective,
  type LocalReminder,
  type LocalTransaction,
} from '@/lib/local-finance'

export function useLocalFinanceData() {
  const [accounts, setAccounts] = useState<LocalAccount[]>([])
  const [transactions, setTransactions] = useState<LocalTransaction[]>([])
  const [objectives, setObjectives] = useState<LocalObjective[]>([])
  const [reminders, setReminders] = useState<LocalReminder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1)
  }, [])

  useEffect(() => subscribeToFinanceChanges(refresh), [refresh])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      listLocalAccounts(),
      listLocalTransactions(),
      listLocalObjectives(),
      listLocalReminders(),
    ])
      .then(([nextAccounts, nextTransactions, nextObjectives, nextReminders]) => {
        if (!active) return
        setAccounts(nextAccounts)
        setTransactions(nextTransactions)
        setObjectives(nextObjectives)
        setReminders(nextReminders)
      })
      .catch(() => {
        if (!active) return
        setError(
          'Impossible de lire les données locales. Vérifiez le stockage de ce navigateur.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [refreshKey])

  return { accounts, transactions, objectives, reminders, loading, error, refresh }
}
