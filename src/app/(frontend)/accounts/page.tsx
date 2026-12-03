import type { Metadata } from 'next'
import { AccountsWorkspace } from '@/app/(frontend)/accounts/AccountsWorkspace'
import { DashboardShell } from '@/components/DashboardShell'

export const metadata: Metadata = {
  title: 'Comptes — MonPilot',
}

export default function AccountsPage() {
  return (
    <DashboardShell activePage="accounts">
      <AccountsWorkspace />
    </DashboardShell>
  )
}
