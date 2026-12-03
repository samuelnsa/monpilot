import type { AccountType } from '@/lib/local-finance'

export const accountCardThemes: Record<AccountType, string> = {
  BANK: 'from-[#0d243c] via-[#14465f] to-[#1d6875]',
  MOBILE_MONEY: 'from-[#22163b] via-[#473174] to-[#654da0]',
  CASH: 'from-[#392216] via-[#70401f] to-[#a25a2d]',
}
