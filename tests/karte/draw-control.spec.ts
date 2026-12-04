import { test, expect, type Page } from '@playwright/test'

// The map's draw tool (the vendored geoman fork, see
// src/components/Projekte/Karte/DrawControl.tsx) handles the filter shape
// only, because geoman runs in opt-in mode. Without it, "Filter-Umriss
// ändern" put a handle on every vertex of every layer on the map — with the
// Gemeinden overlay on that is thousands and froze the page — and
// "Filter-Umriss löschen" deleted any clicked overlay polygon or marker.

// an Aktionsplan with Populationen, Teil-Populationen and Beobachtungen;
// the map opens with them and the Gemeinden overlay on
const url =
  '/Daten/Projekte/017d3474-6b07-7c56-86ef-84b0af1de903/Arten/017d3472-d75d-7a4f-8040-dfdd5df00bdb' +
  '?projekteTabs=karte&mapApfloraLayers=pop&mapApfloraLayers=tpop&mapApfloraLayers=beobZugeordnet&mapOverlays=Gemeinden'

const map = (page: Page) => page.locator('.leaflet-container')
const overlayPaths = (page: Page) =>
  page.locator('.leaflet-pane.Gemeinden svg path')
const filterShape = (page: Page) =>
  page.locator('.leaflet-overlay-pane path.leaflet-interactive')
// geoman's edit handles: one per corner and one per edge middle
const handles = (page: Page) =>
  page.locator('.leaflet-marker-pane .leaflet-geoman-vertex-icon')
const cornerHandles = (page: Page) =>
  page.locator(
    '.leaflet-marker-pane .leaflet-geoman-vertex-icon:not(.leaflet-geoman-vertex-icon-middle)',
  )
const geomanButton = (page: Page, icon: string) =>
  page.locator(
    `.leaflet-geoman-button-container:has(.leaflet-geoman-icon-${icon}) a.leaflet-geoman-buttons-control-button`,
  )

type Point = { x: number; y: number }

// markers, tooltips and controls take a click themselves, so the shape
// would not get a vertex there
const isOnMap = (page: Page, { x, y }: Point) =>
  page.evaluate(
    ({ x, y }) => {
      const element = document.elementFromPoint(x, y)
      return (
        !!element?.closest('.leaflet-container') &&
        !element.closest(
          '.leaflet-marker-icon, .leaflet-control, .leaflet-popup, .leaflet-tooltip',
        )
      )
    },
    { x, y },
  )

// draws a pentagon and closes it by clicking its first vertex again
const drawFilterShape = async (page: Page) => {
  await geomanButton(page, 'polygon').click()

  const box = (await map(page).boundingBox()) as Point & {
    width: number
    height: number
  }
  const at = (fx: number, fy: number): Point => ({
    x: box.x + box.width * fx,
    y: box.y + box.height * fy,
  })

  let first: Point | undefined
  let vertices = 0
  for (const [fx, fy] of [
    [0.3, 0.3],
    [0.6, 0.28],
    [0.7, 0.6],
    [0.4, 0.75],
    [0.22, 0.55],
  ]) {
    // nudge the point until the map itself is on top
    let point = at(fx, fy)
    for (let n = 1; n < 12 && !(await isOnMap(page, point)); n++) {
      point = at(fx + ((n % 3) - 1) * 0.03, fy + (Math.floor(n / 3) - 1) * 0.03)
    }
    await page.mouse.click(point.x, point.y)
    vertices++
    // the cursor marker counts as a handle too
    await expect(handles(page)).toHaveCount(vertices + 1)
    first ??= point
  }

  await page.mouse.click(first!.x, first!.y)
  await expect(map(page)).toHaveClass(/filter-shape-drawn/)
  await expect(filterShape(page)).toHaveCount(1)
}

test.describe('Karte: draw tool', () => {
  test.setTimeout(120_000)

  test('edit and removal modes touch the filter shape only', async ({
    page,
  }) => {
    await page.goto(url)
    // the overlay loads after the map (its geometries take a few seconds,
    // longer in Firefox)
    await expect
      .poll(() => overlayPaths(page).count(), { timeout: 60_000 })
      .toBeGreaterThan(100)

    await drawFilterShape(page)
    const overlayBefore = await overlayPaths(page).count()

    // "Filter-Umriss ändern": handles on the filter shape only
    await geomanButton(page, 'edit').click()
    await expect(handles(page)).toHaveCount(10, { timeout: 30_000 })
    expect(await overlayPaths(page).count()).toBe(overlayBefore)

    // its corners can still be dragged
    const pathBefore = await filterShape(page).getAttribute('d')
    const corner = (await cornerHandles(page).first().boundingBox()) as Point &
      Pick<DOMRect, 'width' | 'height'>
    await page.mouse.move(
      corner.x + corner.width / 2,
      corner.y + corner.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
      corner.x + corner.width / 2 + 40,
      corner.y + corner.height / 2 + 25,
      {
        steps: 10,
      },
    )
    await page.mouse.up()
    await expect(filterShape(page)).not.toHaveAttribute('d', pathBefore!)
    expect(await overlayPaths(page).count()).toBe(overlayBefore)

    await geomanButton(page, 'edit').click()
    await expect(handles(page)).toHaveCount(0)

    // "Filter-Umriss löschen": an overlay polygon survives a click …
    await geomanButton(page, 'delete').click()
    await expect(map(page)).toHaveClass(/geoman-active/)
    await overlayPaths(page).first().dispatchEvent('click')
    expect(await overlayPaths(page).count()).toBe(overlayBefore)
    await expect(filterShape(page)).toHaveCount(1)

    // … the filter shape does not
    await filterShape(page).dispatchEvent('click')
    await expect(filterShape(page)).toHaveCount(0)
    await expect(map(page)).not.toHaveClass(/filter-shape-drawn/)
  })
})
