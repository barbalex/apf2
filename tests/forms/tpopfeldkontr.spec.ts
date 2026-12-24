import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// Issue 851: "Lebensraum nach Delarze" and "Umgebung nach Delarze" on a
// Feld-Kontrolle offer the list apflora.ae_lr_delarze. It was a foreign
// table on the ae database of arteigenschaften.ch - once that was not
// reachable, the whole form failed with
// "could not connect to server "ae_server"".
// The list is a local table now, and it is loaded apart from the data of the
// form: a list that fails costs the dropdowns their options, not the user
// the form.
// Kontrolle 017d3476-6177-79d7-8a53-6d57fbc823b2 has
// "1.1: Stehende Gewässer" and "1.1.1: Armleuchteralgenrasen" stored.

const kontrUrl =
  '/Daten/Projekte/017d3474-6b07-7c56-86ef-84b0af1de903/Arten/017d3472-d75d-735d-8197-b6db29e70db3/Populationen/017d3475-0435-7687-8ce1-7d3ebde68fcb/Teil-Populationen/017d3475-b837-71bb-8838-9543cc6f0e61/Feld-Kontrollen/017d3476-6177-79d7-8a53-6d57fbc823b2/Biotop'

const LEBENSRAUM = 'Lebensraum nach Delarze'
const UMGEBUNG = 'Umgebung nach Delarze'
// an option of the list that this Kontrolle does not store
const NICHT_GESPEICHERT = /1\.1\.0\.1: Tiefgründiges Gewässer/

// the dropdown behind a field label
const select = (page: Page, label: string) =>
  page
    .getByText(label, { exact: true })
    .locator('xpath=following-sibling::div[1]')

test.describe('Feld-Kontrolle, Biotop', () => {
  test('offers the Delarze list (#851)', async ({ page }) => {
    await page.goto(kontrUrl)
    await page.waitForLoadState('networkidle')

    await expect(page.locator('[data-id=form-title]')).toContainText('Biotop')
    // what is stored is shown
    await expect(select(page, LEBENSRAUM)).toContainText(
      '1.1: Stehende Gewässer',
    )
    await expect(select(page, UMGEBUNG)).toContainText(
      '1.1.1: Armleuchteralgenrasen',
    )

    // and the list is there to choose from. Nothing is changed
    await select(page, LEBENSRAUM).click()
    await page.keyboard.type('Tiefgründiges')
    await expect(
      page.getByRole('option', { name: NICHT_GESPEICHERT }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('opens when the list can not be read (#851)', async ({ page }) => {
    await page.route('**/ae_lr_delarze*', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'could not connect to server "ae_server"',
        }),
      }),
    )
    await page.goto(kontrUrl)
    await page.waitForLoadState('networkidle')

    // the form opens
    await expect(page.locator('[data-id=form-title]')).toContainText('Biotop')
    await expect(
      page.getByText('Sorry, ein Fehler ist aufgetreten'),
    ).toHaveCount(0)

    // what is stored stays visible ...
    await expect(select(page, LEBENSRAUM)).toContainText(
      '1.1: Stehende Gewässer',
    )
    // ... but there is nothing else to choose from
    await select(page, LEBENSRAUM).click()
    await page.keyboard.type('Tiefgründiges')
    await expect(
      page.getByRole('option', { name: NICHT_GESPEICHERT }),
    ).toHaveCount(0)
    await page.keyboard.press('Escape')
  })
})
