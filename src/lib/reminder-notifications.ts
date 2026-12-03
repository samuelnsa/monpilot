import type { LocalReminder } from '@/lib/local-finance'

export function getDueReminderNotifications(reminders: LocalReminder[], now: Date) {
  const timestamp = now.getTime()

  return reminders.filter((reminder) => {
    if (reminder.isCompleted) return false
    const dueAt = new Date(`${reminder.dueDate}T09:00:00`).getTime()
    return Number.isFinite(dueAt) && dueAt <= timestamp
  })
}

export function getReminderNotificationKey(reminder: LocalReminder) {
  return `monpilot-reminder-notified:${encodeURIComponent(reminder.id)}:${reminder.dueDate}`
}

export function getReminderNotificationBody(reminder: LocalReminder, now: Date) {
  const dueDate = new Date(`${reminder.dueDate}T12:00:00`)
  const formattedDate = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
  }).format(dueDate)
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  const reminderType = {
    CREDIT: 'Crédit',
    BILL: 'Facture',
    ACCREDITATION: 'Accréditation',
    OTHER: 'Échéance',
  }[reminder.type]

  return reminder.dueDate < today
    ? `${reminderType} · échéance dépassée depuis le ${formattedDate}.`
    : `${reminderType} · à traiter aujourd’hui · ${formattedDate}.`
}
