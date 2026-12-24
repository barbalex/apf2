import { apiFetch } from './api.ts'
import { reportError } from './errorTelemetry.ts'
import { aeLrDelarzeSelect } from './selects.ts'

// the options of "Lebensraum nach Delarze" and "Umgebung nach Delarze" on a
// Kontrolle. tpopkontr stores them as "<label>: <einheit>".
// The list is a copy of a taxonomy of arteigenschaften.ch
// (apflora.ae_lr_delarze; scripts/fetch-lr-delarze.mjs refreshes it).
//
// Never rejects. The forms load it in Promise.all with their own data, so a
// rejected request took the whole Kontrolle down with it - which is what
// happened while the list was still read live from the ae database (#851).
// On failure the options are empty and the error goes to the telemetry (it
// does not reach an error boundary any more)
export const fetchLrDelarzeWerte = async (): Promise<
  { value: string; label: string }[]
> => {
  try {
    const nodes = await apiFetch<
      {
        label: string | null
        einheit: string | null
      }[]
    >(`/ae_lr_delarze?order=label.asc&select=${aeLrDelarzeSelect}`)
    return (nodes ?? [])
      .map(
        (node) =>
          `${node.label}: ${node.einheit ? node.einheit.replace(/  +/g, ' ') : ''}`,
      )
      .map((label) => ({ value: label, label }))
  } catch (error) {
    void reportError('manual', error)
    return []
  }
}
