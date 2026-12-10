import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useAtomValue } from 'jotai'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'

import { isPrintAtom } from '../../store/index.ts'
import { version as appVersion } from '../../../package.json'
import {
  isAppUpdateRunning,
  reloadAfterUpdate,
} from '../../modules/reloadAfterUpdate.ts'
import { reportError } from '../../modules/errorTelemetry.ts'

import styles from './index.module.css'

const DISMISSED_KEY = 'versionCheckDismissedVersion'
const UPDATE_PENDING_KEY = 'versionCheckUpdatePending'
const RECHECK_INTERVAL_MS = 15 * 60 * 1000
// the update handshake gives up after this many reloads or this
// much time — a stubborn service worker must not be able to trap the
// app in a reload loop
const MAX_UPDATE_ATTEMPTS = 3
const GIVE_UP_AFTER_MS = 5 * 60 * 1000

interface PendingUpdate {
  target: string
  attempts: number
  startedAt: number
}

const readPendingUpdate = (): PendingUpdate | null => {
  try {
    const raw = localStorage.getItem(UPDATE_PENDING_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PendingUpdate>
    if (typeof parsed.target !== 'string') return null
    return {
      target: parsed.target,
      attempts: typeof parsed.attempts === 'number' ? parsed.attempts : 0,
      startedAt:
        typeof parsed.startedAt === 'number' ? parsed.startedAt : Date.now(),
    }
  } catch {
    return null
  }
}

const writePendingUpdate = (pending: PendingUpdate) => {
  localStorage.setItem(UPDATE_PENDING_KEY, JSON.stringify(pending))
}

const clearPendingUpdate = () => {
  try {
    localStorage.removeItem(UPDATE_PENDING_KEY)
  } catch (error) {
    console.warn('Cannot clear pending app update', error)
  }
}

const reportUpdateError = (error: unknown) => {
  console.error('App update failed', error)
  void reportError('manual', error)
}

// true while a started update still needs this bundle to act on it:
// the running bundle is not the target yet and the handshake has
// neither exhausted its attempts nor timed out
const isUpdateInFlight = (pending: PendingUpdate | null): boolean =>
  pending !== null &&
  pending.target !== appVersion &&
  pending.attempts < MAX_UPDATE_ATTEMPTS &&
  Date.now() - pending.startedAt <= GIVE_UP_AFTER_MS

/**
 * The service worker can keep a stale bundle running for days
 * (registerType: 'autoUpdate' only swaps in after a reload). This
 * banner compares the running version against /version.json (emitted
 * by vite.config.ts, never cached by sw or Vercel) and offers a
 * cache-clearing reload. Stale clients otherwise fail silently, e.g.
 * calls to long-removed api endpoints (#836).
 *
 * Cleanup and navigation have watchdogs: a failed navigation can leave
 * this document alive without mounting a new bundle. Retry once, then
 * show an actionable error instead of an endless progress bar. If the
 * navigation succeeds but still loads a stale bundle, the persisted
 * handshake resumes, bounded by MAX_UPDATE_ATTEMPTS.
 *
 * A dismissed banner only hides it for as long as this bundle runs —
 * stale clients also degrade the shared api for everyone (#836, #837),
 * so the update is forced as soon as the user leaves the app: hiding
 * the tab blurs (and thereby saves) the focused field, nothing typed
 * is lost in the reload.
 */
export const VersionCheck = () => {
  // atom only: this component renders outside the router, where the
  // route-aware useIsPrint hook cannot be used; the banner itself is
  // hidden on paper via @media print
  const isPrint = useAtomValue(isPrintAtom)
  const [initialPending] = useState(readPendingUpdate)
  const [availableVersion, setAvailableVersion] = useState<string | null>(
    initialPending && initialPending.target !== appVersion ?
      initialPending.target
    : null,
  )
  const pendingVersionRef = useRef<string | null>(null)
  const cancelReloadRef = useRef<(() => void) | null>(null)
  const [updateFailed, setUpdateFailed] = useState(
    () =>
      initialPending !== null &&
      initialPending.target !== appVersion &&
      !isUpdateInFlight(initialPending),
  )
  const updateFailedRef = useRef(updateFailed)
  // "später" hides the banner for as long as this bundle runs; the next
  // version starts fresh
  const [dismissed, setDismissed] = useState(
    () => !updateFailed && localStorage.getItem(DISMISSED_KEY) === appVersion,
  )
  // an update started by this or a previous (stale) bundle is in
  // flight; carried across reloads via localStorage
  const [updating, setUpdating] = useState(() =>
    isUpdateInFlight(initialPending),
  )

  const onUpdateError = (error: unknown) => {
    reportUpdateError(error)
    cancelReloadRef.current = null
    updateFailedRef.current = true
    setUpdateFailed(true)
    setUpdating(false)
    setDismissed(false)
    clearPendingUpdate()
  }

  const resumeUpdate = (pending: PendingUpdate) => {
    cancelReloadRef.current = reloadAfterUpdate({
      beforeReload: () => {
        if (!isUpdateInFlight(pending)) {
          throw new Error('App update: reload limit reached')
        }
        pending = { ...pending, attempts: pending.attempts + 1 }
        writePendingUpdate(pending)
      },
      onError: onUpdateError,
    })
  }

  const update = (target: string) => {
    if (isAppUpdateRunning()) return
    const pending = { target, attempts: 0, startedAt: Date.now() }
    setUpdating(true)
    setUpdateFailed(false)
    updateFailedRef.current = false
    try {
      writePendingUpdate(pending)
      resumeUpdate(pending)
    } catch (error) {
      onUpdateError(error)
    }
  }

  // finish an update a previous bundle started: either the reload
  // already landed on the target bundle (or the handshake gave up) —
  // only the flag needs dropping — or this bundle is still stale and
  // the interrupted cleanup is completed before reloading again
  const resumePendingUpdate = useEffectEvent(() => {
    const pending = readPendingUpdate()
    if (pending) {
      if (pending.target === appVersion) {
        clearPendingUpdate()
      } else {
        if (isUpdateInFlight(pending)) {
          resumeUpdate(pending)
        } else {
          reportUpdateError(new Error('App update: reload limit reached'))
          clearPendingUpdate()
        }
      }
    }
  })

  useEffect(() => {
    resumePendingUpdate()
    return () => {
      cancelReloadRef.current?.()
      cancelReloadRef.current = null
    }
  }, [])

  const updateOnHidden = useEffectEvent(() => {
    if (pendingVersionRef.current && !updateFailedRef.current) {
      update(pendingVersionRef.current)
    }
  })

  useEffect(() => {
    let active = true
    const check = async () => {
      try {
        const res = await fetch('/version.json', { cache: 'no-store' })
        if (!res.ok || !active) return
        const data = (await res.json()) as { version?: string | undefined }
        if (data.version && data.version !== appVersion) {
          pendingVersionRef.current = data.version
          setAvailableVersion(data.version)
        }
      } catch {
        // dev server has no version.json, electron/offline fetches fail:
        // nothing to compare
      }
    }
    void check()
    const interval = setInterval(() => void check(), RECHECK_INTERVAL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void check()
      } else {
        updateOnHidden()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  if (isPrint) return null

  if (updating) {
    return (
      <div
        className={styles.banner}
        role="status"
      >
        <div className={styles.text}>{`App wird aktualisiert …`}</div>
        <LinearProgress
          className={styles.progress}
          color="inherit"
        />
      </div>
    )
  }

  if (!availableVersion || dismissed) return null

  return (
    <div
      className={styles.banner}
      role="alert"
    >
      <div className={styles.text}>
        {updateFailed ?
          'Die App konnte nicht aktualisiert werden. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.'
        : `Eine neue Version (${availableVersion}) von apflora ist verfügbar. Die laufende Version (${appVersion}) ist veraltet und kann Fehler verursachen.`
        }
      </div>
      <div className={styles.actions}>
        <Button
          className={styles.button}
          variant="outlined"
          size="small"
          onClick={() => {
            update(availableVersion)
          }}
        >
          {updateFailed ? 'Erneut versuchen' : 'App aktualisieren'}
        </Button>
        <Button
          className={styles.button}
          size="small"
          onClick={() => {
            localStorage.setItem(DISMISSED_KEY, appVersion)
            setDismissed(true)
          }}
        >
          später
        </Button>
      </div>
    </div>
  )
}
