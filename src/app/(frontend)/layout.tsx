import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import { DisplayPreferencesProvider } from '@/components/DisplayPreferences'
import { ReminderNotificationProvider } from '@/components/ReminderNotifications'
import './styles.css'

const title = 'MonPilot — Pilotez vos finances'
const description = 'Gérez vos comptes, opérations, budgets et objectifs personnels en FCFA.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title,
  description,
  icons: { icon: '/favicon.svg' },
  openGraph: {
    title,
    description,
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-theme="dark" lang="fr" suppressHydrationWarning>
      <head>
        <Script id="monpilot-display-preferences" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem("monpilot-theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t);if(localStorage.getItem("monpilot-hide-amounts")==="true")document.documentElement.setAttribute("data-amounts-hidden","true")}catch(e){}})()`}
        </Script>
      </head>
      <body className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] antialiased">
        <DisplayPreferencesProvider>
          <ReminderNotificationProvider>
            <div id="root" tabIndex={-1}>
              {children}
            </div>
          </ReminderNotificationProvider>
        </DisplayPreferencesProvider>
      </body>
    </html>
  )
}
