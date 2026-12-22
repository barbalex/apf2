import { test, expect, type Page } from '@playwright/test'

// Map labels are user-entered text (tpop.flurname, pop.name). Leaflet puts
// string tooltip content into innerHTML, so useDisplayedLabels has to hand
// it a node. The harness page drives the real hook and ClusterGroup with a
// marker whose label looks like html. Needs neither a backend nor a login.
// Run alone: npx playwright test tests/karte/label-tooltip.spec.ts --no-deps

// the same label as in label-tooltip.harness.tsx — keep in sync
const label = '<img src=x onerror="window.__labelExecuted = 1">'
const labelNodes = (page: Page) => page.locator('.leaflet-tooltip .mapTooltip')

test('Karte: labels show user text as text, never as html', async ({ page }) => {
  await page.goto('/tests/karte/label-tooltip.harness.html')
  // the label only shows once the marker is on the map and in view. A
  // rebound tooltip fades out, so two nodes can coexist for a moment —
  // only the first is awaited, every node is checked below
  await expect(labelNodes(page).first()).toHaveText(label, { timeout: 15_000 })

  // the text being intact already means it was not parsed. Still make
  // sure nothing executed and no element was built from it
  await page.waitForTimeout(500)
  const state = await page.evaluate(
    (text) => ({
      executed: window.__labelExecuted ?? 0,
      labels: [...document.querySelectorAll('.leaflet-tooltip .mapTooltip')].map(
        (node) => ({
          text: node.textContent,
          elementsBuiltFromLabel: node.querySelectorAll('*').length,
        }),
      ),
      expectedText: text,
    }),
    label,
  )
  expect(state.executed).toBe(0)
  expect(state.labels.length).toBeGreaterThan(0)
  for (const node of state.labels) {
    expect(node.text).toBe(state.expectedText)
    expect(node.elementsBuiltFromLabel).toBe(0)
  }
})
