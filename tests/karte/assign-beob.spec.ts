import { test, expect, type Page } from '@playwright/test'

// Assigning a Beobachtung to a Teil-Population by dragging it on the map
// needs a single active art: the nearest tpop is searched within the
// route's ap. With layers shown for several aps there is none, so the
// control must not start an assignment (and markers do not drag, see
// useAssigningBeob).

const projId = '017d3474-6b07-7c56-86ef-84b0af1de903'
const apId = '017d3472-d75d-7a4f-8040-dfdd5df00bdb'
const layers = (layer: string) =>
  `projekteTabs=karte&mapApfloraLayers=tpop&mapApfloraLayers=${layer}`
// an assigned Beobachtung of this ap lies at the centre of this view
const beobView = 'map=17/47.73033/8.65856'
const disabledTitle =
  'Zuordnen ist deaktiviert, weil "Layer auch anzeigen, wenn mehr als eine Art aktiv ist" aktiv ist'

// the layer control's apflora list is collapsed by default
const openApfloraLayers = async (page: Page) => {
  await page.locator('[class*="cardHeader"]:has-text("apflora")').click()
}

test.describe('Karte: assigning Beobachtungen', () => {
  test.setTimeout(120_000)

  test('with layers shown for several arts the control does not start an assignment', async ({
    page,
  }) => {
    await page.goto(
      `/Daten/Projekte/${projId}?${layers('beobNichtBeurteilt')}&mapShowApfLayersForMultipleAps=true`,
    )
    await openApfloraLayers(page)
    const start = page.getByTitle(disabledTitle).first()
    await expect(start).toBeVisible({ timeout: 60_000 })

    await start.click()

    await expect(page.getByTitle('Zuordnung beenden')).toHaveCount(0)
    // both Beobachtung layers keep saying why
    await expect(page.getByTitle(disabledTitle)).toHaveCount(2)
  })

  test('inside an art the control starts an assignment, the markers drag', async ({
    page,
  }) => {
    const beobLoaded = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().includes('/rpc/query_beob'),
      { timeout: 60_000 },
    )
    await page.goto(
      `/Daten/Projekte/${projId}/Arten/${apId}?${layers('beobZugeordnet')}&mapShowApfLayersForMultipleAps=false&${beobView}`,
    )
    await beobLoaded
    const beobMarkers = page.locator(
      '.leaflet-marker-pane .leaflet-marker-icon[class*="beobIcon"]',
    )
    const draggable = page.locator(
      '.leaflet-marker-icon.leaflet-marker-draggable',
    )
    await expect(beobMarkers.first()).toBeAttached({ timeout: 60_000 })
    await expect(draggable).toHaveCount(0)

    await openApfloraLayers(page)
    const start = page
      .getByTitle('Teil-Populationen zuordnen', { exact: true })
      .first()
    await expect(start).toBeVisible({ timeout: 60_000 })
    // the control offers to end it on both Beobachtung layers
    await start.click()
    const end = page.getByTitle('Zuordnung beenden')
    await expect(end).toHaveCount(2)
    // every Beobachtung in view can be dragged
    await expect(draggable.first()).toBeAttached({ timeout: 60_000 })
    await expect
      .poll(async () => {
        const dragging = await draggable.count()
        return dragging > 0 && dragging === (await beobMarkers.count())
      })
      .toBe(true)

    await end.first().click()
    await expect(end).toHaveCount(0)
    await expect(draggable).toHaveCount(0)
  })
})
