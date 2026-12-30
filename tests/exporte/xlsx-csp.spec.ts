import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// The xlsx export compresses the workbook with fflate's async zip(), which
// moves every part of 160 000 bytes or more into a Worker built from a
// blob: url. Under a worker-src without blob: the browser refuses that
// Worker without throwing: fflate waits for it forever, so every export big
// enough for such a part never finishes while the small ones work — between
// 2026-12-22 (CSP enforced) and its fix "Arten" exported and "Populationen"
// did not. The harness runs the real exportXlsx under the real policy from
// vercel.json — the dev server sends none. Needs neither a backend nor a
// login.
// Run alone: NODE_ENV=dev npx playwright test tests/exporte/xlsx-csp.spec.ts --no-deps

interface Header {
  key: string
  value: string
}
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  headers: { headers: Header[] }[]
}
const headerFromVercelJson = (key: string) => {
  const header = vercel.headers
    .flatMap((rule) => rule.headers)
    .find((candidate) => candidate.key === key)
  if (!header) throw new Error(`vercel.json has no ${key} header`)
  return header.value
}
const productionCsp = headerFromVercelJson('Content-Security-Policy')

const HARNESS_URL = '/tests/exporte/xlsx-csp.harness.html'

const openHarnessWithCsp = async (page: Page, csp: string) => {
  await page.route(HARNESS_URL, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'content-security-policy': csp },
    })
  })
  await page.goto(HARNESS_URL)
  await page.waitForFunction(() => !!window.__exportHarness)
}

// the export, bounded: when the Worker is refused the export never settles,
// so a bare await would only run into the test timeout
const exportWithin = (page: Page, ms: number) =>
  page.evaluate((ms) => {
    // 20 columns over 5 000 rows: the sheet of a "Populationen" export,
    // whose xml is far above the 160 000 bytes that send fflate into its
    // Worker
    const rows = Array.from({ length: 5_000 }, (_, row) =>
      Object.fromEntries(
        Array.from({ length: 20 }, (_, column) => {
          const value =
            column === 0 ?
              `017d3475-0435-7f19-8d90-${String(row).padStart(12, '0')}`
            : column % 4 === 1 ? row * column
            : column % 4 === 2 ? null
            : column % 4 === 3 ? row % 2 === 0
            : `Zeile ${row}, Population am Waldrand nördlich von Adlikon`
          return [column === 0 ? 'id' : `Spalte ${column}`, value] as const
        }),
      ),
    )
    return Promise.race([
      window.__exportHarness.exportXlsx(rows).then(() => 'settled'),
      new Promise<string>((resolve) =>
        setTimeout(() => resolve('never settled'), ms),
      ),
    ])
  }, ms)

const stateOf = (page: Page) =>
  page.evaluate(() => ({
    files: window.__exportHarness
      .blobs()
      .filter((blob) => blob.type === 'application/octet-stream'),
    // fflate's Worker source: proof that the sheet really took that path
    workerSources: window.__exportHarness
      .blobs()
      .filter((blob) => blob.type === 'text/javascript').length,
    violations: window.__exportHarness.violations(),
    notifications: window.__exportHarness.notifications(),
  }))

test('Exporte: a big xlsx export works under the production CSP', async ({
  page,
}) => {
  await openHarnessWithCsp(page, productionCsp)

  const outcome = await exportWithin(page, 15_000)
  const state = await stateOf(page)
  // a refused Worker shows up here, e.g. "worker-src blob"
  expect(state.violations, outcome).toEqual([])
  expect(outcome).toBe('settled')
  expect(state.notifications).toEqual([])
  expect(state.workerSources).toBeGreaterThan(0)
  // a zip archive starts with PK
  expect(state.files).toHaveLength(1)
  expect(await page.evaluate(() => window.__exportHarness.headOfFile())).toBe(
    'PK\u0003\u0004',
  )
})

// the control that keeps the test above honest: the same export under the
// same policy without blob: workers has to break — if it passed, the rows
// would be too small to reach the Worker and the test above would prove
// nothing
test('Exporte: without blob: workers the big xlsx export breaks off, saving nothing', async ({
  page,
}) => {
  const withoutBlobWorkers = productionCsp.replace(
    "worker-src 'self' blob:",
    "worker-src 'self'",
  )
  expect(withoutBlobWorkers).not.toBe(productionCsp)
  await openHarnessWithCsp(page, withoutBlobWorkers)

  // the browser refuses the Worker without throwing, so fflate's callback
  // never comes. Nothing is saved; the export just never settles
  const outcome = await exportWithin(page, 5_000)
  const state = await stateOf(page)
  expect(state.violations).toContain('worker-src blob')
  expect(outcome).toBe('never settled')
  expect(state.files).toEqual([])
})
