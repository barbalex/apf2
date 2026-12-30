// driven by xlsx-csp.spec.ts, which sends this page's document with the
// production Content-Security-Policy. Loaded by xlsx-csp.harness.html
// through the vite dev server; nothing else imports it.
import { exportXlsx } from '../../src/modules/exportXlsx.ts'
import { notificationsAtom, store } from '../../src/store/index.ts'

declare global {
  interface Window {
    __exportHarness: {
      exportXlsx: (rows: Record<string, unknown>[]) => Promise<void>
      /** every blob the page handed to a url, as file-saver and fflate do */
      blobs: () => { size: number; type: string }[]
      /** the first bytes of the last exported file, to tell a zip from junk */
      headOfFile: () => Promise<string | undefined>
      violations: () => string[]
      notifications: () => { message: string; variant: string | undefined }[]
    }
  }
}

const blobs: { blob: Blob; type: string }[] = []
const createObjectUrl = URL.createObjectURL.bind(URL)
URL.createObjectURL = (blob: Blob | MediaSource) => {
  if (blob instanceof Blob) blobs.push({ blob, type: blob.type })
  return createObjectUrl(blob as Blob)
}

const violations: string[] = []
document.addEventListener('securitypolicyviolation', (event) => {
  violations.push(`${event.violatedDirective} ${event.blockedURI}`)
})

const fileBlobs = () =>
  blobs.filter((b) => b.type === 'application/octet-stream')

window.__exportHarness = {
  exportXlsx: (rows) => exportXlsx({ fileName: 'Populationen', data: rows }),
  blobs: () => blobs.map(({ blob, type }) => ({ size: blob.size, type })),
  headOfFile: async () => {
    const file = fileBlobs().at(-1)?.blob
    if (!file) return undefined
    const bytes = new Uint8Array(await file.slice(0, 4).arrayBuffer())
    return String.fromCharCode(...bytes)
  },
  violations: () => [...violations],
  notifications: () =>
    store.get(notificationsAtom).map((note) => ({
      message: note.message,
      variant: note.options?.variant,
    })),
}
