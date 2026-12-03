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
import { Eye, EyeOff, Moon, Sun } from 'lucide-react'

type Theme = 'light' | 'dark'

type DisplayPreferences = {
  theme: Theme
  hideAmounts: boolean
  ready: boolean
  toggleTheme: () => void
  toggleAmounts: () => void
}

const themeStorageKey = 'monpilot-theme'
const amountsStorageKey = 'monpilot-hide-amounts'

const currencyFormatter = new Intl.NumberFormat('fr-FR', {
  currency: 'XOF',
  maximumFractionDigits: 0,
  style: 'currency',
})

const DisplayPreferencesContext = createContext<DisplayPreferences | null>(null)

export function DisplayPreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark')
  const [hideAmounts, setHideAmounts] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const storedTheme = window.localStorage.getItem(themeStorageKey)
    setTheme(storedTheme === 'light' ? 'light' : 'dark')
    setHideAmounts(window.localStorage.getItem(amountsStorageKey) === 'true')

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === themeStorageKey) {
        setTheme(event.newValue === 'light' ? 'light' : 'dark')
      }
      if (event.key === null || event.key === amountsStorageKey) {
        setHideAmounts(event.newValue === 'true')
      }
    }

    window.addEventListener('storage', handleStorage)
    setReady(true)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  useEffect(() => {
    if (!ready) return
    const root = document.documentElement
    root.dataset.theme = theme
    if (hideAmounts) {
      root.dataset.amountsHidden = 'true'
    } else {
      delete root.dataset.amountsHidden
    }
  }, [hideAmounts, ready, theme])

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem(themeStorageKey, nextTheme)
    setTheme(nextTheme)
  }, [theme])

  const toggleAmounts = useCallback(() => {
    const nextValue = !hideAmounts
    window.localStorage.setItem(amountsStorageKey, String(nextValue))
    setHideAmounts(nextValue)
  }, [hideAmounts])

  const value = useMemo(
    () => ({
      theme,
      hideAmounts: ready ? hideAmounts : true,
      ready,
      toggleTheme,
      toggleAmounts,
    }),
    [hideAmounts, ready, theme, toggleAmounts, toggleTheme],
  )

  return (
    <DisplayPreferencesContext.Provider value={value}>
      {children}
    </DisplayPreferencesContext.Provider>
  )
}

export function useDisplayPreferences() {
  const preferences = useContext(DisplayPreferencesContext)
  if (!preferences) {
    throw new Error('Display preferences must be used within DisplayPreferencesProvider.')
  }
  return preferences
}

export function DisplayControls() {
  const { theme, hideAmounts, ready, toggleAmounts, toggleTheme } = useDisplayPreferences()
  const buttonClass =
    'grid size-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-wait disabled:opacity-60'

  return (
    <div aria-label="Préférences d’affichage" className="flex items-center gap-2">
      <button
        aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
        aria-pressed={theme === 'dark'}
        className={buttonClass}
        disabled={!ready}
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
        type="button"
      >
        {theme === 'dark' ? (
          <Sun aria-hidden="true" size={17} />
        ) : (
          <Moon aria-hidden="true" size={17} />
        )}
      </button>
      <button
        aria-label={hideAmounts ? 'Afficher les montants' : 'Masquer les montants'}
        aria-pressed={hideAmounts}
        className={buttonClass}
        disabled={!ready}
        onClick={toggleAmounts}
        title={hideAmounts ? 'Afficher les montants' : 'Masquer les montants'}
        type="button"
      >
        {hideAmounts ? (
          <Eye aria-hidden="true" size={17} />
        ) : (
          <EyeOff aria-hidden="true" size={17} />
        )}
      </button>
    </div>
  )
}

export function AmountVisibilityToggle({
  className = '',
  size = 'sm',
  subject,
  variant = 'surface',
}: {
  className?: string
  size?: 'sm' | 'md'
  subject: string
  variant?: 'glass' | 'surface'
}) {
  const { hideAmounts, ready, toggleAmounts } = useDisplayPreferences()
  const label = `${hideAmounts ? 'Afficher' : 'Masquer'} ${subject}`
  const sizeClass = size === 'md' ? 'size-10' : 'size-8'
  const variantClass =
    variant === 'glass'
      ? 'border-white/25 bg-white/10 text-white/90 hover:border-white/50 hover:bg-white/20 hover:text-white'
      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]'

  return (
    <button
      aria-label={label}
      aria-pressed={hideAmounts}
      className={`relative z-20 grid ${sizeClass} shrink-0 place-items-center rounded-full border shadow-sm backdrop-blur-md transition disabled:cursor-wait disabled:opacity-60 ${variantClass} ${className}`}
      disabled={!ready}
      onClick={toggleAmounts}
      title={label}
      type="button"
    >
      {hideAmounts ? (
        <Eye aria-hidden="true" size={size === 'md' ? 17 : 15} />
      ) : (
        <EyeOff aria-hidden="true" size={size === 'md' ? 17 : 15} />
      )}
    </button>
  )
}

export function MoneyAmount({ className, value }: { className?: string; value: number }) {
  const { hideAmounts, ready } = useDisplayPreferences()
  const isHidden = !ready || hideAmounts
  const formatted = currencyFormatter.format(value)

  return (
    <span aria-label={isHidden ? 'Montant masqué' : formatted} className={className}>
      {isHidden ? '••••••' : formatted}
    </span>
  )
}

export function formatXof(value: number) {
  return currencyFormatter.format(value)
}
