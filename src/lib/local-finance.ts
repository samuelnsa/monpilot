'use client'

export type AccountType = 'BANK' | 'MOBILE_MONEY' | 'CASH'
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'
export type TransactionStatus = 'PLANNED' | 'CONFIRMED' | 'CANCELED'

export type LocalAccount = {
  id: string
  name: string
  accountType: AccountType
  initialBalance: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type LocalTransaction = {
  id: string
  type: TransactionType
  amount: number
  account: string
  destinationAccount: string | null
  date: string
  description: string
  category: string | null
  status: TransactionStatus
  createdAt: string
  updatedAt: string
}

export type LocalObjective = {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: string
  createdAt: string
  updatedAt: string
}

export type LocalReminderType = 'CREDIT' | 'BILL' | 'ACCREDITATION' | 'OTHER'

export type LocalReminder = {
  id: string
  title: string
  type: LocalReminderType
  amount: number | null
  dueDate: string
  isCompleted: boolean
  createdAt: string
  updatedAt: string
}

export type AccountInput = Omit<
  LocalAccount,
  'id' | 'createdAt' | 'updatedAt'
> & { id?: string }

export type TransactionInput = Omit<
  LocalTransaction,
  'id' | 'createdAt' | 'updatedAt'
> & { id?: string }

export type ObjectiveInput = Omit<
  LocalObjective,
  'id' | 'createdAt' | 'updatedAt'
> & { id?: string }

export type ReminderInput = Omit<
  LocalReminder,
  'id' | 'createdAt' | 'updatedAt'
> & { id?: string }

type FinanceBackup = {
  format: 'monpilot-local-finance'
  version: 2
  exportedAt: string
  accounts: LocalAccount[]
  transactions: LocalTransaction[]
  objectives: LocalObjective[]
  reminders: LocalReminder[]
}

const databaseName = 'monpilot-finances'
const databaseVersion = 3
const changesChannelName = `${databaseName}:changes`
const accountTypes: AccountType[] = ['BANK', 'MOBILE_MONEY', 'CASH']
const transactionTypes: TransactionType[] = ['INCOME', 'EXPENSE', 'TRANSFER']
const transactionStatuses: TransactionStatus[] = [
  'PLANNED',
  'CONFIRMED',
  'CANCELED',
]
const reminderTypes: LocalReminderType[] = [
  'CREDIT',
  'BILL',
  'ACCREDITATION',
  'OTHER',
]
const newRecordId = () => crypto.randomUUID()

let databasePromise: Promise<IDBDatabase> | undefined

function publishFinanceChange() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return
  }
  const channel = new BroadcastChannel(changesChannelName)
  channel.postMessage('changed')
  channel.close()
}

export function subscribeToFinanceChanges(onChange: () => void) {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return () => {}
  }
  const channel = new BroadcastChannel(changesChannelName)
  channel.addEventListener('message', onChange)
  return () => {
    channel.removeEventListener('message', onChange)
    channel.close()
  }
}

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Ce navigateur ne prend pas en charge IndexedDB.'))
  }
  if (databasePromise) return databasePromise

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion)
    request.onupgradeneeded = (event) => {
      const database = request.result
      if (event.oldVersion < 1) {
        database.createObjectStore('accounts', { keyPath: 'id' })
        database.createObjectStore('transactions', { keyPath: 'id' })
      }
      if (event.oldVersion < 2) {
        const upgradeTransaction = request.transaction
        const accounts = upgradeTransaction?.objectStore('accounts')
        const transactions = upgradeTransaction?.objectStore('transactions')
        if (accounts?.indexNames.contains('byUser')) {
          accounts.deleteIndex('byUser')
        }
        if (transactions?.indexNames.contains('byUser')) {
          transactions.deleteIndex('byUser')
        }
        if (database.objectStoreNames.contains('deviceSettings')) {
          database.deleteObjectStore('deviceSettings')
        }
      }
      if (event.oldVersion < 3) {
        database.createObjectStore('objectives', { keyPath: 'id' })
        database.createObjectStore('reminders', { keyPath: 'id' })
      }
    }
    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => database.close()
      resolve(database)
    }
    request.onerror = () => {
      databasePromise = undefined
      reject(request.error ?? new Error('Impossible d’ouvrir la base locale.'))
    }
    request.onblocked = () => {
      databasePromise = undefined
      reject(new Error('Fermez les autres onglets MonPilot puis réessayez.'))
    }
  })

  return databasePromise
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error('La base locale a refusé la requête.'))
  })
}

function transactionComplete(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('La modification locale a été annulée.'))
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('La modification locale a échoué.'))
  })
}

function requireValidAccount(input: AccountInput) {
  const name = input.name.trim()
  if (!name || name.length > 80) {
    throw new Error('Le nom doit contenir entre 1 et 80 caractères.')
  }
  if (!accountTypes.includes(input.accountType)) {
    throw new Error('Choisissez un type de compte valide.')
  }
  if (!Number.isSafeInteger(input.initialBalance)) {
    throw new Error('Le solde initial doit être un entier sûr en XOF.')
  }
  if (typeof input.isActive !== 'boolean') {
    throw new Error('Choisissez un statut de compte valide.')
  }
  return { ...input, name }
}

function requireValidTransaction(input: TransactionInput) {
  const description = input.description.trim()
  const category = input.category?.trim() || null
  if (!transactionTypes.includes(input.type)) {
    throw new Error('Choisissez un type d’opération valide.')
  }
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new Error('Le montant doit être un entier positif en XOF.')
  }
  if (!input.account) throw new Error('Choisissez un compte source.')
  if (
    input.type === 'TRANSFER' &&
    (!input.destinationAccount || input.destinationAccount === input.account)
  ) {
    throw new Error('Un transfert doit viser un autre compte.')
  }
  if (input.type !== 'TRANSFER' && input.destinationAccount) {
    throw new Error('Seuls les transferts ont un compte destinataire.')
  }
  if (!isValidDate(input.date)) throw new Error('Saisissez une date valide.')
  if (!description || description.length > 160) {
    throw new Error('La description doit contenir entre 1 et 160 caractères.')
  }
  if (category && category.length > 80) {
    throw new Error('La catégorie ne peut pas dépasser 80 caractères.')
  }
  if (!transactionStatuses.includes(input.status)) {
    throw new Error('Choisissez un état d’opération valide.')
  }
  return {
    ...input,
    category: input.type === 'TRANSFER' ? null : category,
    description,
    destinationAccount:
      input.type === 'TRANSFER' ? input.destinationAccount : null,
  }
}

function requireValidObjective(input: ObjectiveInput) {
  const name = input.name.trim()
  if (!name || name.length > 100) {
    throw new Error('Le nom de l’objectif doit contenir entre 1 et 100 caractères.')
  }
  if (!Number.isSafeInteger(input.targetAmount) || input.targetAmount <= 0) {
    throw new Error('Le montant cible doit être un entier positif en XOF.')
  }
  if (
    !Number.isSafeInteger(input.currentAmount) ||
    input.currentAmount < 0 ||
    input.currentAmount > input.targetAmount
  ) {
    throw new Error('Le montant déjà épargné doit être compris entre 0 et la cible.')
  }
  if (!isValidDate(input.deadline)) {
    throw new Error('Saisissez une date d’échéance valide.')
  }
  return { ...input, name }
}

function requireValidReminder(input: ReminderInput) {
  const title = input.title.trim()
  if (!title || title.length > 120) {
    throw new Error('Le titre du rappel doit contenir entre 1 et 120 caractères.')
  }
  if (!reminderTypes.includes(input.type)) {
    throw new Error('Choisissez un type de rappel valide.')
  }
  if (
    input.amount !== null &&
    (!Number.isSafeInteger(input.amount) || input.amount <= 0)
  ) {
    throw new Error('Le montant du rappel doit être un entier positif en XOF.')
  }
  if (!isValidDate(input.dueDate)) {
    throw new Error('Saisissez une date de rappel valide.')
  }
  if (typeof input.isCompleted !== 'boolean') {
    throw new Error('Choisissez un état de rappel valide.')
  }
  return { ...input, title }
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export async function listLocalAccounts() {
  const database = await openDatabase()
  const transaction = database.transaction('accounts', 'readonly')
  const result = await requestResult(transaction.objectStore('accounts').getAll())
  return (result as LocalAccount[]).sort((a, b) =>
    a.name.localeCompare(b.name, 'fr-FR'),
  )
}

export async function listLocalTransactions() {
  const database = await openDatabase()
  const transaction = database.transaction('transactions', 'readonly')
  const result = await requestResult(
    transaction.objectStore('transactions').getAll(),
  )
  return (result as LocalTransaction[]).sort(
    (a, b) =>
      b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  )
}

export async function listLocalObjectives() {
  const database = await openDatabase()
  const transaction = database.transaction('objectives', 'readonly')
  const result = await requestResult(transaction.objectStore('objectives').getAll())
  return (result as LocalObjective[]).sort(
    (a, b) => a.deadline.localeCompare(b.deadline) || a.name.localeCompare(b.name, 'fr-FR'),
  )
}

export async function listLocalReminders() {
  const database = await openDatabase()
  const transaction = database.transaction('reminders', 'readonly')
  const result = await requestResult(transaction.objectStore('reminders').getAll())
  return (result as LocalReminder[]).sort(
    (a, b) =>
      Number(a.isCompleted) - Number(b.isCompleted) ||
      a.dueDate.localeCompare(b.dueDate) ||
      a.title.localeCompare(b.title, 'fr-FR'),
  )
}

export async function saveLocalAccount(input: AccountInput) {
  const valid = requireValidAccount(input)
  const database = await openDatabase()
  const transaction = database.transaction('accounts', 'readwrite')
  const store = transaction.objectStore('accounts')
  const current = input.id
    ? ((await requestResult(store.get(input.id))) as LocalAccount | undefined)
    : undefined

  if (input.id && !current) {
    transaction.abort()
    throw new Error('Ce compte local est introuvable.')
  }

  const now = new Date().toISOString()
  const saved: LocalAccount = {
    ...valid,
    id: current?.id ?? newRecordId(),
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  }
  await requestResult(store.put(saved))
  await transactionComplete(transaction)
  publishFinanceChange()
  return saved
}

export async function saveLocalObjective(input: ObjectiveInput) {
  const valid = requireValidObjective(input)
  const database = await openDatabase()
  const transaction = database.transaction('objectives', 'readwrite')
  const store = transaction.objectStore('objectives')
  const current = input.id
    ? ((await requestResult(store.get(input.id))) as LocalObjective | undefined)
    : undefined

  if (input.id && !current) {
    transaction.abort()
    throw new Error('Cet objectif local est introuvable.')
  }

  const now = new Date().toISOString()
  const saved: LocalObjective = {
    ...valid,
    id: current?.id ?? newRecordId(),
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  }
  await requestResult(store.put(saved))
  await transactionComplete(transaction)
  publishFinanceChange()
  return saved
}

export async function saveLocalReminder(input: ReminderInput) {
  const valid = requireValidReminder(input)
  const database = await openDatabase()
  const transaction = database.transaction('reminders', 'readwrite')
  const store = transaction.objectStore('reminders')
  const current = input.id
    ? ((await requestResult(store.get(input.id))) as LocalReminder | undefined)
    : undefined

  if (input.id && !current) {
    transaction.abort()
    throw new Error('Ce rappel local est introuvable.')
  }

  const now = new Date().toISOString()
  const saved: LocalReminder = {
    ...valid,
    id: current?.id ?? newRecordId(),
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  }
  await requestResult(store.put(saved))
  await transactionComplete(transaction)
  publishFinanceChange()
  return saved
}

export async function saveLocalTransaction(
  input: TransactionInput,
) {
  const valid = requireValidTransaction(input)
  const database = await openDatabase()
  const transaction = database.transaction(
    ['accounts', 'transactions'],
    'readwrite',
  )
  const accounts = transaction.objectStore('accounts')
  const transactions = transaction.objectStore('transactions')
  const [source, destination, current] = await Promise.all([
    requestResult(accounts.get(valid.account)),
    valid.destinationAccount
      ? requestResult(accounts.get(valid.destinationAccount))
      : Promise.resolve(undefined),
    input.id
      ? requestResult(transactions.get(input.id))
      : Promise.resolve(undefined),
  ]) as [LocalAccount | undefined, LocalAccount | undefined, LocalTransaction | undefined]

  if (!source) {
    transaction.abort()
    throw new Error('Le compte source est introuvable dans cet espace local.')
  }
  if (
    valid.type === 'TRANSFER' &&
    !destination
  ) {
    transaction.abort()
    throw new Error('Le compte destinataire est introuvable dans cet espace local.')
  }
  if (input.id && !current) {
    transaction.abort()
    throw new Error('Cette opération locale est introuvable.')
  }

  const now = new Date().toISOString()
  const saved: LocalTransaction = {
    ...valid,
    id: current?.id ?? newRecordId(),
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  }
  await requestResult(transactions.put(saved))
  await transactionComplete(transaction)
  publishFinanceChange()
  return saved
}

export async function createFinanceBackup(): Promise<FinanceBackup> {
  const [accounts, transactions, objectives, reminders] = await Promise.all([
    listLocalAccounts(),
    listLocalTransactions(),
    listLocalObjectives(),
    listLocalReminders(),
  ])
  return {
    format: 'monpilot-local-finance',
    version: 2,
    exportedAt: new Date().toISOString(),
    accounts: accounts.map(
      ({ id, name, accountType, initialBalance, isActive, createdAt, updatedAt }) => ({
        id,
        name,
        accountType,
        initialBalance,
        isActive,
        createdAt,
        updatedAt,
      }),
    ),
    transactions: transactions.map(
      ({
        id,
        type,
        amount,
        account,
        destinationAccount,
        date,
        description,
        category,
        status,
        createdAt,
        updatedAt,
      }) => ({
        id,
        type,
        amount,
        account,
        destinationAccount,
        date,
        description,
        category,
        status,
        createdAt,
        updatedAt,
      }),
    ),
    objectives,
    reminders,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isBackupAccount(value: unknown): value is FinanceBackup['accounts'][number] {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    value.name.length <= 80 &&
    typeof value.accountType === 'string' &&
    accountTypes.includes(value.accountType as AccountType) &&
    Number.isSafeInteger(value.initialBalance) &&
    typeof value.isActive === 'boolean' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

function isBackupTransaction(
  value: unknown,
): value is FinanceBackup['transactions'][number] {
  if (!isRecord(value)) return false
  const valid =
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.type === 'string' &&
    transactionTypes.includes(value.type as TransactionType) &&
    Number.isSafeInteger(value.amount) &&
    Number(value.amount) > 0 &&
    typeof value.account === 'string' &&
    (value.destinationAccount === null ||
      typeof value.destinationAccount === 'string') &&
    typeof value.date === 'string' &&
    isValidDate(value.date) &&
    typeof value.description === 'string' &&
    value.description.trim().length > 0 &&
    value.description.length <= 160 &&
    (value.category === null ||
      (typeof value.category === 'string' && value.category.length <= 80)) &&
    typeof value.status === 'string' &&
    transactionStatuses.includes(value.status as TransactionStatus) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  if (!valid) return false
  if (value.type === 'TRANSFER') {
    return (
      typeof value.destinationAccount === 'string' &&
      value.destinationAccount !== value.account &&
      value.category === null
    )
  }
  return value.destinationAccount === null
}

function isBackupObjective(value: unknown): value is LocalObjective {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    value.name.length <= 100 &&
    Number.isSafeInteger(value.targetAmount) &&
    Number(value.targetAmount) > 0 &&
    Number.isSafeInteger(value.currentAmount) &&
    Number(value.currentAmount) >= 0 &&
    Number(value.currentAmount) <= Number(value.targetAmount) &&
    typeof value.deadline === 'string' &&
    isValidDate(value.deadline) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

function isBackupReminder(value: unknown): value is LocalReminder {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= 120 &&
    typeof value.type === 'string' &&
    reminderTypes.includes(value.type as LocalReminderType) &&
    (value.amount === null ||
      (Number.isSafeInteger(value.amount) && Number(value.amount) > 0)) &&
    typeof value.dueDate === 'string' &&
    isValidDate(value.dueDate) &&
    typeof value.isCompleted === 'boolean' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

export function parseFinanceBackup(value: unknown): FinanceBackup {
  if (
    !isRecord(value) ||
    value.format !== 'monpilot-local-finance' ||
    (value.version !== 1 && value.version !== 2) ||
    !Array.isArray(value.accounts) ||
    !Array.isArray(value.transactions) ||
    !value.accounts.every(isBackupAccount) ||
    !value.transactions.every(isBackupTransaction) ||
    (value.version === 2 &&
      (!Array.isArray(value.objectives) ||
        !value.objectives.every(isBackupObjective) ||
        !Array.isArray(value.reminders) ||
        !value.reminders.every(isBackupReminder)))
  ) {
    throw new Error('Ce fichier de sauvegarde MonPilot est invalide ou incompatible.')
  }

  const backup: FinanceBackup = {
    format: 'monpilot-local-finance',
    version: 2,
    exportedAt:
      typeof value.exportedAt === 'string' ? value.exportedAt : new Date(0).toISOString(),
    accounts: value.accounts as LocalAccount[],
    transactions: value.transactions as LocalTransaction[],
    objectives: value.version === 2 ? (value.objectives as LocalObjective[]) : [],
    reminders: value.version === 2 ? (value.reminders as LocalReminder[]) : [],
  }
  const accountIds = new Set(backup.accounts.map(({ id }) => id))
  const transactionIds = new Set(backup.transactions.map(({ id }) => id))
  const objectiveIds = new Set(backup.objectives.map(({ id }) => id))
  const reminderIds = new Set(backup.reminders.map(({ id }) => id))
  if (
    accountIds.size !== backup.accounts.length ||
    transactionIds.size !== backup.transactions.length ||
    objectiveIds.size !== backup.objectives.length ||
    reminderIds.size !== backup.reminders.length ||
    backup.transactions.some(
      (transaction) =>
        !accountIds.has(transaction.account) ||
        (transaction.destinationAccount !== null &&
          !accountIds.has(transaction.destinationAccount)),
    )
  ) {
    throw new Error('La sauvegarde contient des identifiants ou liens incohérents.')
  }

  return backup
}

export async function importFinanceBackup(value: unknown) {
  const backup = parseFinanceBackup(value)
  const database = await openDatabase()
  const transaction = database.transaction(
    ['accounts', 'transactions', 'objectives', 'reminders'],
    'readwrite',
  )
  const accountsStore = transaction.objectStore('accounts')
  const transactionsStore = transaction.objectStore('transactions')
  const objectivesStore = transaction.objectStore('objectives')
  const remindersStore = transaction.objectStore('reminders')
  const [existingAccounts, existingTransactions] = await Promise.all([
    requestResult(accountsStore.getAll()),
    requestResult(transactionsStore.getAll()),
  ]) as [LocalAccount[], LocalTransaction[]]
  const accountsById = new Map(existingAccounts.map((account) => [account.id, account]))
  const transactionsById = new Set(existingTransactions.map(({ id }) => id))
  const accountIds = new Map<string, string>()
  let importedAccounts = 0
  let importedTransactions = 0
  let skippedTransactions = 0
  let importedObjectives = 0
  let importedReminders = 0

  for (const account of backup.accounts) {
    if (accountsById.has(account.id)) {
      accountIds.set(account.id, account.id)
      continue
    }
    const id = newRecordId()
    const imported = { ...account, id }
    accountsById.set(id, imported)
    accountIds.set(account.id, id)
    accountsStore.put(imported)
    importedAccounts += 1
  }

  for (const item of backup.transactions) {
    if (transactionsById.has(item.id)) continue
    const account = accountIds.get(item.account) ?? item.account
    const destinationAccount = item.destinationAccount
      ? accountIds.get(item.destinationAccount) ?? item.destinationAccount
      : null
    if (
      !accountsById.has(account) ||
      (item.type === 'TRANSFER' &&
        (!destinationAccount ||
          destinationAccount === account ||
          !accountsById.has(destinationAccount)))
    ) {
      skippedTransactions += 1
      continue
    }

    const id = newRecordId()
    transactionsStore.put({
      ...item,
      id,
      account,
      destinationAccount:
        item.type === 'TRANSFER' ? destinationAccount : null,
      category: item.type === 'TRANSFER' ? null : item.category,
    } satisfies LocalTransaction)
    importedTransactions += 1
  }

  const existingObjectives = (await requestResult(
    objectivesStore.getAll(),
  )) as LocalObjective[]
  const existingObjectiveIds = new Set(existingObjectives.map(({ id }) => id))
  for (const objective of backup.objectives) {
    if (existingObjectiveIds.has(objective.id)) continue
    objectivesStore.put({ ...objective, id: newRecordId() })
    importedObjectives += 1
  }

  const existingReminders = (await requestResult(
    remindersStore.getAll(),
  )) as LocalReminder[]
  const existingReminderIds = new Set(existingReminders.map(({ id }) => id))
  for (const reminder of backup.reminders) {
    if (existingReminderIds.has(reminder.id)) continue
    remindersStore.put({ ...reminder, id: newRecordId() })
    importedReminders += 1
  }

  await transactionComplete(transaction)
  publishFinanceChange()
  return {
    importedAccounts,
    importedTransactions,
    skippedTransactions,
    importedObjectives,
    importedReminders,
  }
}
