import { describe, expect, it } from 'vitest'
import type { LocalReminder } from '@/lib/local-finance'
import {
  getDueReminderNotifications,
  getReminderNotificationBody,
  getReminderNotificationKey,
} from '@/lib/reminder-notifications'

function reminder(id: string, dueDate: string, isCompleted = false): LocalReminder {
  return {
    id,
    title: `Rappel ${id}`,
    type: 'BILL',
    amount: 25_000,
    dueDate,
    isCompleted,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('reminder notification schedule', () => {
  it('selects incomplete reminders from 09:00 on their due date', () => {
    const reminders = [
      reminder('today', '2026-12-03'),
      reminder('overdue', '2026-12-02'),
      reminder('tomorrow', '2026-12-04'),
      reminder('done', '2026-12-02', true),
    ]

    expect(getDueReminderNotifications(reminders, new Date(2026, 11, 3, 8, 59))).toEqual([
      reminders[1],
    ])
    expect(getDueReminderNotifications(reminders, new Date(2026, 11, 3, 9, 0))).toEqual([
      reminders[0],
      reminders[1],
    ])
  })

  it('creates a separate delivery key when the reminder date changes', () => {
    expect(getReminderNotificationKey(reminder('invoice', '2026-12-03'))).not.toBe(
      getReminderNotificationKey(reminder('invoice', '2026-12-04')),
    )
  })

  it('keeps reminder amounts out of notification text', () => {
    const body = getReminderNotificationBody(
      reminder('accreditation', '2026-12-03'),
      new Date(2026, 11, 3, 9, 0),
    )
    expect(body).toContain('Facture · à traiter aujourd’hui')
    expect(body).not.toContain('25')
  })
})
