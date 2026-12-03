import { defineConfig } from '@playwright/test'

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'
const baseURLObject = new URL(baseURL)
const mutationsEnabled = process.env.E2E_ALLOW_MUTATIONS === '1'

if (
  mutationsEnabled &&
  (process.env.E2E_DISPOSABLE !== '1' ||
    baseURLObject.hostname !== '127.0.0.1')
) {
  throw new Error(
    'Mutation E2E tests require E2E_DISPOSABLE=1 and a 127.0.0.1 base URL.',
  )
}

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: false,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'corepack pnpm dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI && !mutationsEnabled,
    timeout: 120_000,
    env: { PORT: baseURLObject.port || '3000' },
  },
})
