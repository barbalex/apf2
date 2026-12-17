import { test, expect, type Page } from '@playwright/test'

// The popups of the apflora map layers open the form in a new window and
// in the second tree. Regression: they built those targets from the
// route's apId. With "Layer auch anzeigen, wenn mehr als eine Art aktiv
// ist" the route is the projekt's — there is no apId — so the targets read
// /Arten/undefined/… and the api rejected the "uuid" (reported as
// 'invalid input syntax for type uuid: "undefined"').

const projId = '017d3474-6b07-7c56-86ef-84b0af1de903'
const apId = '017d3472-d75d-7a4f-8040-dfdd5df00bdb'
const popId = '017d3475-0435-78f5-893c-620f00410912'
const tpopId = '017d3475-b837-731e-86f6-a5a54e19510e'
// this pop and its tpop are the most isolated ones of the ap: the view
// around them holds a single marker per layer, no cluster
const view = '16/47.48241/7.86236'

const marker = (page: Page) =>
  page.locator('.leaflet-marker-pane .leaflet-marker-icon:not(.marker-cluster)')
const popup = (page: Page) => page.locator('.leaflet-popup')
const uuidError = 'invalid input syntax for type uuid'

const cases = [
  {
    layer: 'tpop',
    layerQuery: 'query_tpop',
    formPath: `Populationen/${popId}/Teil-Populationen/${tpopId}`,
    formTitle: 'Teil-Population',
  },
  {
    layer: 'pop',
    layerQuery: 'query_pop',
    formPath: `Populationen/${popId}`,
    formTitle: 'Population',
  },
]

test.describe('Karte: marker links with layers shown for several arts', () => {
  test.setTimeout(120_000)

  for (const { layer, layerQuery, formPath, formTitle } of cases) {
    test(`${layer}: the popup opens the form under the marker's own ap`, async ({
      page,
      context,
    }) => {
      // the ap's level first: its visit leaves the ap open in the tree,
      // which scopes the layers to this ap once the route moves up
      await page.goto(
        `/Daten/Projekte/${projId}/Arten/${apId}?projekteTabs=tree&projekteTabs=karte&mapApfloraLayers=${layer}&mapShowApfLayersForMultipleAps=true&map=${view}`,
      )
      await expect(marker(page)).toHaveCount(1, { timeout: 60_000 })

      // up to the projekt without a reload — the tree keeps the ap open,
      // which is what scopes the layers to this ap: the route loses its
      // apId, the layer keeps showing. The layer loads anew for the
      // projekt: a popup opened before that is closed by the rebuilt
      // markers, so wait for the data
      const projectLevelData = page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          response.url().includes(`/rpc/${layerQuery}`),
        { timeout: 60_000 },
      )
      await page.evaluate((url) => {
        window.history.pushState({}, '', `${url}${window.location.search}`)
        window.dispatchEvent(new PopStateEvent('popstate'))
      }, `/Daten/Projekte/${projId}`)
      await expect(page).toHaveURL(new RegExp(`/Daten/Projekte/${projId}\\?`), {
        timeout: 30_000,
      })
      await projectLevelData
      await expect(marker(page)).toHaveCount(1, { timeout: 60_000 })

      // the popup's content mounts after leaflet opened it
      const clickInPopup = async (buttonName: string) => {
        await expect(async () => {
          await marker(page).click({ force: true })
          await popup(page)
            .getByRole('button', { name: buttonName })
            .click({ timeout: 10_000 })
        }).toPass({ timeout: 60_000 })
      }

      // second tree
      await clickInPopup('Formular in Navigationsbaum 2 öffnen')
      const pane2 = page.locator('[data-id="tree2-pane"]')
      await expect(pane2).toBeVisible()
      // the pane opens on the form — not on the error boundary
      await expect(pane2.getByText(formTitle, { exact: true })).toBeVisible({
        timeout: 60_000,
      })
      await expect(pane2.getByText(uuidError)).toHaveCount(0)

      // new window
      const newPagePromise = context.waitForEvent('page')
      await clickInPopup('Formular in neuem Fenster öffnen')
      const newPage = await newPagePromise
      await newPage.waitForURL(
        new RegExp(
          `/Daten/Projekte/${projId}/Arten/${apId}/${formPath}(\\?|$)`,
        ),
        { timeout: 30_000 },
      )
      await expect(newPage.getByText(formTitle, { exact: true })).toBeVisible({
        timeout: 60_000,
      })
      await expect(newPage.getByText(uuidError)).toHaveCount(0)
    })
  }
})
