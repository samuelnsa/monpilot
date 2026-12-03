'use client'

import { useEffect, useState } from 'react'
import { Bot, CircleUserRound, ContactRound, Smile, UserRound } from 'lucide-react'

const avatarStorageKey = 'monpilot-avatar'

const avatars = [
  { icon: CircleUserRound, color: 'bg-[#e7f2eb] text-[#247650]' },
  { icon: UserRound, color: 'bg-[#e6edf9] text-[#365a98]' },
  { icon: ContactRound, color: 'bg-[#f4e3eb] text-[#963b67]' },
  { icon: Smile, color: 'bg-[#f5e6d5] text-[#754a20]' },
  { icon: Bot, color: 'bg-[#e1eef0] text-[#28616a]' },
]

export function LocalAvatar() {
  const [avatarIndex, setAvatarIndex] = useState(0)

  useEffect(() => {
    const storedValue = window.localStorage.getItem(avatarStorageKey)
    const storedIndex = Number(storedValue)
    if (
      storedValue !== null &&
      Number.isInteger(storedIndex) &&
      storedIndex >= 0 &&
      storedIndex < avatars.length
    ) {
      setAvatarIndex(storedIndex)
      return
    }

    const nextIndex = Math.floor(Math.random() * avatars.length)
    window.localStorage.setItem(avatarStorageKey, String(nextIndex))
    setAvatarIndex(nextIndex)
  }, [])

  const AvatarIcon = avatars[avatarIndex].icon

  return (
    <span
      aria-label="Avatar aléatoire du profil"
      className={`grid size-11 place-items-center rounded-2xl shadow-sm ring-1 ring-black/5 ${avatars[avatarIndex].color}`}
      role="img"
      title="Avatar du profil"
    >
      <AvatarIcon aria-hidden="true" size={21} strokeWidth={1.8} />
    </span>
  )
}
