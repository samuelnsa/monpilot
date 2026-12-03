import type { Metadata } from 'next'
import { DashboardWorkspace } from '@/app/(frontend)/dashboard/DashboardWorkspace'
import { DashboardShell } from '@/components/DashboardShell'

export const metadata: Metadata = {
  title: 'Vue d’ensemble — MonPilot',
}

export default function DashboardPage() {
  return (
    <DashboardShell activePage="dashboard">
      <DashboardWorkspace />
    </DashboardShell>
  )
}
