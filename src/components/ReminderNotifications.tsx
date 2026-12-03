'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { BellRing } from 'lucide-react'
import {
  getDueReminderNotifications,
  getReminderNotificationBody,
  getReminderNotificationKey,
} from '@/lib/reminder-notifications'
import { useLocalFinanceData } from '@/lib/use-local-finance'

type NotificationPermissionState = NotificationPermission | 'unsupported'

type ReminderNotificationContextValue = {
  permission: NotificationPermissionState
  enableNotifications: () => Promise<void>
  error: string
  dataError: string
  serviceWorkerError: string
}

const ReminderNotificationContext = createContext<ReminderNotificationContextValue | null>(null)

export function ReminderNotificationProvider({ children }: { children: ReactNode }) {
  const { reminders, loading, error: dataError } = useLocalFinanceData()
  const [permission, setPermission] = useState<NotificationPermissionState>('default')
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [error, setError] = useState('')
  const [serviceWorkerError, setServiceWorkerError] = useState('')

  useEffect(() => {
    setPermission('Notification' in window ? window.Notification.permission : 'unsupported')
  }, [])

  useEffect(() => {
    if (permission !== 'granted' || !('serviceWorker' in navigator)) return

    let active = true
    navigator.serviceWorker
      .register('/monpilot-notifications-sw.js', { scope: '/' })
      .then(() => navigator.serviceWorker.ready)
      .then((nextRegistration) => {
        if (active) {
          setRegistration(nextRegistration)
          setServiceWorkerError('')
        }
      })
      .catch(() => {
        if (active) {
          setServiceWorkerError(
            'Le service de notification ne s’est pas installé; les alertes resteront limitées à cet onglet ouvert.',
          )
        }
      })

    return () => {
      active = false
    }
  }, [permission])

  const enableNotifications = useCallback(async () => {
    if (!('Notification' in window)) {
      setPermission('unsupported')
      return
    }

    setError('')
    try {
      const nextPermission = await window.Notification.requestPermission()
      setPermission(nextPermission)
      if (nextPermission === 'denied') {
        setError(
          'Autorisation refusée. Modifiez les permissions de MonPilot dans les paramètres du navigateur.',
        )
      }
    } catch {
      setError('Impossible de demander l’autorisation des notifications.')
    }
  }, [])

  const checkDueReminders = useCallback(async () => {
    if (loading || permission !== 'granted') return

    const dueReminders = getDueReminderNotifications(reminders, new Date())
    if (!dueReminders.length) return

    const sendNotifications = async () => {
      for (const reminder of dueReminders) {
        const key = getReminderNotificationKey(reminder)
        if (window.localStorage.getItem(key)) continue

        try {
          window.localStorage.setItem(key, 'sent')
          const options: NotificationOptions = {
            body: getReminderNotificationBody(reminder, new Date()),
            data: { url: '/objectifs' },
            tag: `monpilot-reminder-${encodeURIComponent(reminder.id)}`,
          }

          if (registration) {
            await registration.showNotification(reminder.title, options)
          } else {
            const notification = new window.Notification(reminder.title, options)
            notification.onclick = () => {
              window.focus()
              window.location.assign('/objectifs')
              notification.close()
            }
          }
        } catch (caught) {
          window.localStorage.removeItem(key)
          throw caught
        }
      }
    }

    try {
      if ('locks' in navigator) {
        await navigator.locks.request('monpilot-reminder-notifications', sendNotifications)
      } else {
        await sendNotifications()
      }
      setError('')
    } catch {
      setError(
        'Impossible d’envoyer un rappel. Vérifiez les autorisations et le stockage local du navigateur.',
      )
    }
  }, [loading, permission, registration, reminders])

  useEffect(() => {
    void checkDueReminders()
    const interval = window.setInterval(() => {
      void checkDueReminders()
    }, 60_000)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkDueReminders()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [checkDueReminders])

  const value = useMemo(
    () => ({
      permission,
      enableNotifications,
      error,
      dataError,
      serviceWorkerError,
    }),
    [dataError, enableNotifications, error, permission, serviceWorkerError],
  )

  return (
    <ReminderNotificationContext.Provider value={value}>
      {children}
    </ReminderNotificationContext.Provider>
  )
}

export function ReminderNotificationSettings() {
  const { permission, enableNotifications, error, dataError, serviceWorkerError } =
    useReminderNotificationSettings()

  const buttonLabel =
    permission === 'granted'
      ? 'Notifications activées'
      : permission === 'denied'
        ? 'Notifications bloquées'
        : permission === 'unsupported'
          ? 'Notifications indisponibles'
          : 'Activer les notifications'

  const status =
    permission === 'granted'
      ? 'Rappel à 09 h le jour de l’échéance, selon le fuseau horaire de votre appareil. MonPilot doit rester ouvert; l’onglet peut être en arrière-plan.'
      : permission === 'denied'
        ? 'Modifiez l’autorisation dans les paramètres de votre navigateur pour recevoir les rappels.'
        : permission === 'unsupported'
          ? 'Ce navigateur ne prend pas en charge les notifications système.'
          : 'Recevez une notification à 09 h le jour de chaque échéance.'

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button
        className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-70"
        disabled={permission !== 'default'}
        onClick={() => void enableNotifications()}
        type="button"
      >
        <BellRing aria-hidden="true" size={16} />
        {buttonLabel}
      </button>
      <p className="max-w-md text-xs leading-5 text-[var(--muted)]" role="status">
        {status}
      </p>
      {error && (
        <p className="max-w-md text-xs leading-5 text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
      {dataError && (
        <p className="max-w-md text-xs leading-5 text-[var(--danger)]" role="alert">
          Les rappels système ne peuvent pas lire les données locales. {dataError}
        </p>
      )}
      {serviceWorkerError && (
        <p className="max-w-md text-xs leading-5 text-[var(--muted)]" role="status">
          {serviceWorkerError}
        </p>
      )}
    </div>
  )
}

function useReminderNotificationSettings() {
  const context = useContext(ReminderNotificationContext)
  if (!context) {
    throw new Error(
      'Reminder notification settings must be used within ReminderNotificationProvider.',
    )
  }
  return context
}
