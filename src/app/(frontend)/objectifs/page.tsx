import type { Metadata } from 'next'
import { DashboardShell } from '@/components/DashboardShell'
import { ObjectifsWorkspace } from '@/app/(frontend)/objectifs/ObjectifsWorkspace'

export const metadata: Metadata = {
  title: 'Objectifs et rappels — MonPilot',
}

export default function ObjectifsPage() {
  return (
    <DashboardShell activePage="objectifs">
      <ObjectifsWorkspace />
    </DashboardShell>
  )
}
