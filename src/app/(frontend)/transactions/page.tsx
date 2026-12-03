import type { Metadata } from 'next'
import { TransactionsWorkspace } from '@/app/(frontend)/transactions/TransactionsWorkspace'
import { DashboardShell } from '@/components/DashboardShell'

export const metadata: Metadata = {
  title: 'Transactions — MonPilot',
}

export default function TransactionsPage() {
  return (
    <DashboardShell activePage="transactions">
      <TransactionsWorkspace />
    </DashboardShell>
  )
}
