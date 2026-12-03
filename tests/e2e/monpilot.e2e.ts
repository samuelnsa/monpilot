import { randomUUID } from 'node:crypto'
import { expect, test, type Locator } from '@playwright/test'

async function contrastRatio(locator: Locator) {
  return locator.evaluate((element) => {
    const luminance = (color: string) => {
      const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number)
      if (!channels || channels.length !== 3) {
        throw new Error(`Could not read computed color: ${color}`)
      }

      const [red, green, blue] = channels.map((channel) => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }

    const style = window.getComputedStyle(element)
    const foreground = luminance(style.color)
    const background = luminance(style.backgroundColor)
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
  })
}

test('home presents the local workspace without login or registration', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Portefeuille principal MonPilot' })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Masquer le solde du portefeuille principal' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mes comptes' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Ouvrir le tableau de bord' }).first(),
  ).toHaveAttribute('href', '/dashboard')
  await expect(page.getByText('Solde disponible')).toBeVisible()
  await expect(page.getByText('Revenus du mois')).toBeVisible()
  await expect(page.getByText('Dépenses du mois')).toBeVisible()
  await expect(page.getByRole('link', { name: /connexion|inscription/i })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'MonPilot, accueil' })).toContainText('MonPilot')
})

test('finance routes open directly without authenticating', async ({ page }) => {
  test.setTimeout(60_000)
  for (const route of ['/dashboard', '/accounts', '/transactions', '/objectifs']) {
    const response = await page.goto(route)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    if (route === '/dashboard') {
      await expect(page.getByRole('heading', { name: 'Votre argent, en clair.' })).toBeVisible()
      await expect(
        page.getByRole('article', { name: 'Carte principale du portefeuille MonPilot' }),
      ).toBeVisible()
      const addOperation = page.getByRole('link', {
        name: 'Ajouter une opération',
      })
      await expect(addOperation).toHaveAttribute('href', '/transactions#transaction-form')
      await addOperation.click()
      await expect(page).toHaveURL(/\/transactions#transaction-form$/)
      await expect(page.locator('#transaction-form')).toBeVisible()
    }
  }
})

test('display preferences persist and hide every rendered amount', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Activer le mode clair' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Activer le mode sombre' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  const avatar = page.getByRole('img', { name: 'Avatar aléatoire du profil' })
  await expect(avatar).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('monpilot-avatar')))
    .toMatch(/^[0-4]$/)
  const avatarIndex = await page.evaluate(() => localStorage.getItem('monpilot-avatar'))
  await page
    .getByRole('button', { name: 'Masquer le solde du portefeuille principal' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('data-amounts-hidden', 'true')
  await page.getByRole('button', { name: 'Afficher le solde du portefeuille principal' }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-amounts-hidden', 'true')
  await page.getByRole('button', { name: 'Masquer les montants' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-amounts-hidden', 'true')
  await expect(page.getByText('••••••').first()).toBeVisible()

  await page.reload()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('img', { name: 'Avatar aléatoire du profil' })).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('monpilot-avatar')))
    .toBe(avatarIndex)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-amounts-hidden', 'true')
  await page.getByRole('button', { name: 'Afficher les montants' }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-amounts-hidden', 'true')
})

test('primary actions keep readable contrast in dark mode and on hover', async ({ page }) => {
  await page.goto('/accounts')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  const saveAccount = page.getByRole('button', { name: 'Créer le compte' })
  expect(await contrastRatio(saveAccount)).toBeGreaterThanOrEqual(4.5)
  await saveAccount.hover()
  expect(await contrastRatio(saveAccount)).toBeGreaterThanOrEqual(4.5)

  await page.goto('/dashboard')
  const addOperation = page.getByRole('link', { name: 'Ajouter une opération' })
  expect(await contrastRatio(addOperation)).toBeGreaterThanOrEqual(4.5)
  await addOperation.hover()
  expect(await contrastRatio(addOperation)).toBeGreaterThanOrEqual(4.5)
})

test('transaction filters are grouped in an expandable advanced search bar', async ({ page }) => {
  await page.goto('/transactions')
  const filterToggle = page.getByRole('button', {
    name: 'Filtres avancés',
  })
  const filterPanel = page.locator('#advanced-transaction-filters')
  await expect(filterToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(filterPanel).toBeHidden()
  await filterToggle.click()
  await expect(filterToggle).toHaveAttribute('aria-expanded', 'true')

  for (const label of ['Type', 'Statut', 'Compte', 'Catégorie', 'Du', 'Au']) {
    await expect(filterPanel.getByLabel(label)).toBeVisible()
  }
  await filterPanel.getByLabel('Statut').selectOption('CONFIRMED')
  await expect(page.getByRole('button', { name: 'Filtres avancés (1 actifs)' })).toContainText('1')
  await page.getByRole('button', { name: 'Effacer les filtres' }).click()
  await expect(filterPanel.getByLabel('Statut')).toHaveValue('')
})

test('reminder notifications are opt-in and explain their schedule', async ({ page }) => {
  await page.addInitScript(() => {
    class MockNotification {
      static permission = 'default'

      static async requestPermission() {
        MockNotification.permission = 'granted'
        return 'granted'
      }
    }

    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: MockNotification,
    })
  })
  await page.goto('/objectifs')
  await page.getByRole('button', { name: 'Activer les notifications' }).click()
  await expect(page.getByRole('button', { name: 'Notifications activées' })).toBeDisabled()
  await expect(page.getByRole('button', { name: /notifications/i })).toBeVisible()
  await expect(page.getByRole('status').first()).toContainText(
    /MonPilot doit rester ouvert; l’onglet peut être en arrière-plan/,
  )
  await expect
    .poll(() =>
      page.evaluate(async () => {
        await navigator.serviceWorker.ready
        return Boolean(await navigator.serviceWorker.getRegistration())
      }),
    )
    .toBe(true)
})

test('login and registration pages are no longer available', async ({ page }) => {
  for (const route of ['/login', '/register']) {
    const response = await page.goto(route)
    expect(response?.status()).toBe(404)
  }
})

test('a visitor can manage local finance records without an account', async ({ page }) => {
  const unique = randomUUID().slice(0, 6)
  const accountName = `Compte local ${unique}`
  const description = `Courses au marché ${unique}`

  await page.goto('/accounts')
  await page.getByLabel('Nom du compte').fill(accountName)
  await page.getByLabel('Type de compte').selectOption('CASH')
  await page.getByLabel('Solde initial (XOF)').fill('10000')
  await expect(page.locator('form').first()).toHaveClass(/form-3d/)
  await page.getByRole('button', { name: 'Créer le compte' }).click()
  await expect(page.getByText('Compte enregistré sur cet appareil.')).toBeVisible()
  await expect(page.getByRole('article').filter({ hasText: accountName })).toHaveClass(
    /from-\[#392216\]/,
  )
  const localAccountCard = page.getByRole('article').filter({ hasText: accountName })
  await localAccountCard
    .getByRole('button', { name: `Masquer le solde du compte ${accountName}` })
    .click()
  await expect(localAccountCard.getByText('••••••')).toBeVisible()
  await localAccountCard
    .getByRole('button', { name: `Afficher le solde du compte ${accountName}` })
    .click()
  await expect(page.locator('html')).not.toHaveAttribute('data-amounts-hidden', 'true')

  const accountForm = page.locator('form').first()
  const additionalAccounts = [
    {
      name: `Banque ${unique}`,
      type: 'BANK',
      theme: /from-\[#0d243c\]/,
    },
    {
      name: `Mobile ${unique}`,
      type: 'MOBILE_MONEY',
      theme: /from-\[#22163b\]/,
    },
  ] as const
  for (const account of additionalAccounts) {
    await accountForm.getByLabel('Nom du compte').fill(account.name)
    await accountForm.getByLabel('Type de compte').selectOption(account.type)
    await accountForm.getByLabel('Solde initial (XOF)').fill('5000')
    await accountForm.getByRole('button', { name: 'Créer le compte' }).click()
    await expect(page.getByRole('article').filter({ hasText: account.name })).toHaveClass(
      account.theme,
    )
  }

  await page.goto('/')
  const homeAccountCard = page.getByRole('article').filter({ hasText: accountName })
  await homeAccountCard
    .getByRole('button', { name: `Masquer le solde du compte ${accountName}` })
    .click()
  await expect(page).toHaveURL('/')
  await expect(homeAccountCard.getByText('••••••')).toBeVisible()
  await homeAccountCard
    .getByRole('button', { name: `Afficher le solde du compte ${accountName}` })
    .click()
  await expect(page.locator('html')).not.toHaveAttribute('data-amounts-hidden', 'true')

  const synchronizedTab = await page.context().newPage()
  await synchronizedTab.goto('/transactions')
  await expect(synchronizedTab.getByText('Aucune opération locale.')).toBeVisible()

  await page.goto('/transactions')
  await expect(page.locator('form').first()).toHaveClass(/form-3d/)
  await page.getByLabel('Type d’opération').selectOption('EXPENSE')
  await page.getByLabel('Montant (XOF)').fill('500')
  await page.getByLabel('Compte source').selectOption({ label: accountName })
  await page.getByLabel('Date').fill(new Date().toISOString().slice(0, 10))
  await page.getByLabel('Description').fill(description)
  const categoryField = page.getByLabel('Catégorie (facultative)')
  await expect(categoryField).toHaveValue('Alimentation')
  await categoryField.fill('Catégorie personnalisée')
  await page.getByLabel('Description').fill(`${description} du samedi`)
  await expect(categoryField).toHaveValue('Catégorie personnalisée')
  await categoryField.fill('Alimentation')
  await page.getByLabel('Description').fill(description)
  await page.getByRole('button', { name: 'Ajouter l’opération' }).click()
  await expect(page.getByText('Opération enregistrée sur cet appareil.')).toBeVisible()
  const synchronizedTransaction = synchronizedTab
    .getByRole('article')
    .filter({ hasText: description })
  await expect(synchronizedTransaction).toContainText('Alimentation')

  await page.getByLabel('Recherche').fill(description)
  await expect(page.getByText(description)).toBeVisible()
  await page.getByText('Modifier', { exact: true }).click()
  await page.getByLabel('Description').nth(1).fill(`${description} modifiée`)
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click()
  await expect(page.getByText(`${description} modifiée`)).toBeVisible()
  await expect(synchronizedTab.getByText(`${description} modifiée`)).toBeVisible()
  await synchronizedTab.close()

  await page.goto('/dashboard')
  await expect(page.getByText(`${description} modifiée`)).toBeVisible()
  await expect(page.getByText('Solde disponible')).toBeVisible()
  await page.goto('/accounts')
  await expect(page.getByRole('heading', { name: 'Mes cartes de comptes' })).toBeVisible()
  await expect(page.getByText('Solde actuel').first()).toBeVisible()
  await expect(page.getByText(/9[\s\u00a0\u202f]*500/)).toBeVisible()
})

test('a visitor can create goals and reminders reflected on the home page', async ({ page }) => {
  const unique = randomUUID().slice(0, 6)
  const objectiveName = `Objectif ${unique}`
  const reminderTitle = `Échéance ${unique}`
  const deadline = new Date()
  deadline.setUTCMonth(deadline.getUTCMonth() + 4)

  await page.goto('/objectifs')
  await expect(page.locator('form').first()).toHaveClass(/form-3d/)
  await page.getByLabel('Nom de l’objectif').fill(objectiveName)
  await page.getByLabel('Montant cible (XOF)').fill('120000')
  await page.getByLabel('Déjà épargné (XOF)').fill('20000')
  await page.getByLabel('Date cible').fill(deadline.toISOString().slice(0, 10))
  await page.getByRole('button', { name: 'Créer l’objectif' }).click()
  await expect(page.getByText('Objectif enregistré sur cet appareil.')).toBeVisible()
  await expect(page.getByText(objectiveName)).toBeVisible()

  await page.getByLabel('Intitulé').fill(reminderTitle)
  await page.getByLabel('Type d’échéance').selectOption('ACCREDITATION')
  await page.getByLabel('Montant (facultatif, XOF)').fill('50000')
  await page.getByRole('button', { name: 'Programmer le rappel' }).click()
  await expect(page.getByText('Rappel enregistré sur cet appareil.')).toBeVisible()
  await expect(page.getByText(reminderTitle)).toBeVisible()

  await page.goto('/dashboard')
  await expect(page.getByText(objectiveName)).toBeVisible()
  await expect(page.getByText(reminderTitle)).toBeVisible()

  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Objectifs 1' })).toHaveAttribute(
    'href',
    '/objectifs',
  )
  await expect(page.getByRole('link', { name: 'Échéances 1' })).toHaveAttribute(
    'href',
    '/objectifs',
  )
})
