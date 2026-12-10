import { test, expect, type Route } from '@playwright/test'
import pkg from '../../package.json' with { type: 'json' }

test.use({
  baseURL: 'http://localhost:5173',
  storageState: { cookies: [], origins: [] },
})

const target = '999.0.0-update-test'
const pendingKey = 'versionCheckUpdatePending'

test.beforeEach(async ({ context, page }) => {
  // No test request, including telemetry, may reach production.
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === 'http://localhost:5173' ?
      route.fallback()
    : route.abort(),
  )
  await page.route('**/version.json', (route) =>
    route.fulfill({ json: { version: target } }),
  )
})

test('rejected navigations stop the progress bar and allow a successful retry', async ({
  page,
}) => {
  let deployed = false
  await page.route('**/package.json*', async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({
      response,
      body: deployed ? body.replaceAll(pkg.version, target) : body,
    })
  })
  await page.goto('/')
  const update = page.getByRole('button', { name: 'App aktualisieren' })
  await expect(update).toBeVisible()
  await page.clock.install()

  let rejectedNavigations = 0
  const rejectNavigation = async (route: Route) => {
    if (!route.request().isNavigationRequest()) return route.fallback()
    rejectedNavigations++
    await route.abort('aborted')
  }
  await page.route('**/*', rejectNavigation)
  await update.click()
  await expect.poll(() => rejectedNavigations).toBe(1)
  await expect(page.getByRole('status')).toContainText('App wird aktualisiert')

  await page.clock.fastForward(15_000)
  await expect.poll(() => rejectedNavigations).toBe(2)
  await page.clock.fastForward(15_000)
  await expect(page.getByRole('alert')).toContainText(
    'Die App konnte nicht aktualisiert werden.',
  )
  const retry = page.getByRole('button', { name: 'Erneut versuchen' })
  await expect(retry).toBeEnabled()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), pendingKey),
  ).toBeNull()
  await page.clock.fastForward(60_000)
  expect(rejectedNavigations).toBe(2)

  deployed = true
  await page.unroute('**/*', rejectNavigation)
  await retry.click()
  await expect(page.getByText('App wird aktualisiert')).toBeHidden()
  await expect(retry).toBeHidden()
  await expect(update).toBeHidden()
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), pendingKey))
    .toBeNull()
})

test('stalled cache cleanup becomes a retryable error without navigating', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'caches', {
      value: { keys: () => new Promise(() => {}) },
    })
  })
  await page.goto('/')
  const update = page.getByRole('button', { name: 'App aktualisieren' })
  await expect(update).toBeVisible()
  await page.clock.install()
  await update.click()
  await expect(page.getByRole('status')).toContainText('App wird aktualisiert')
  await page.clock.fastForward(15_000)
  await expect(page.getByRole('alert')).toContainText(
    'Die App konnte nicht aktualisiert werden.',
  )
  await expect(
    page.getByRole('button', { name: 'Erneut versuchen' }),
  ).toBeEnabled()
})

test('a rejected page fetch preserves the cached app and offers a retry', async ({
  page,
}) => {
  await page.goto('/')
  const update = page.getByRole('button', { name: 'App aktualisieren' })
  await expect(update).toBeVisible()
  await page.evaluate(async () => {
    const cache = await caches.open('update-test')
    await cache.put('/offline-copy', new Response('cached app'))
  })
  await page.route('**/*_appUpdate=*', (route) => route.abort('failed'))
  await update.click()
  await expect(page.getByRole('alert')).toContainText(
    'Die App konnte nicht aktualisiert werden.',
  )
  await expect(
    page.getByRole('button', { name: 'Erneut versuchen' }),
  ).toBeEnabled()
  expect(
    await page.evaluate(async () =>
      (await caches.match('/offline-copy'))?.text(),
    ),
  ).toBe('cached app')
})

test('a stale bundle stops automatically reloading after three attempts', async ({
  page,
}) => {
  await page.goto('/')
  const update = page.getByRole('button', { name: 'App aktualisieren' })
  await expect(update).toBeVisible()
  let navigations = 0
  page.on('request', (request) => {
    if (request.isNavigationRequest()) navigations++
  })
  await update.click()
  await expect(
    page.getByRole('button', { name: 'Erneut versuchen' }),
  ).toBeVisible()
  expect(navigations).toBe(3)
  expect(
    await page.evaluate((key) => localStorage.getItem(key), pendingKey),
  ).toBeNull()
})
