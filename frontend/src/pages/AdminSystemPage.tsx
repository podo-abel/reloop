import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import axios from 'axios'
import DashboardLayout from '../components/DashboardLayout'
import FormField from '../components/FormField'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import { adminNav } from '../components/adminNav'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatMessageTime } from '../lib/format'

type LogEntry = {
  time: string
  level: string
  message: string
  details: string
}

type SystemInfo = {
  maintenance: boolean
  errors: LogEntry[]
}

const buttonClass =
  'border border-on-surface text-on-surface font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors disabled:opacity-60'

// The maintenance work of the admin.
export default function AdminSystemPage() {
  const [system, setSystem] = useState<SystemInfo | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState<'maintenance' | 'backup' | null>(null)

  useEffect(() => {
    api
      .get('/admin/system')
      .then((response) => setSystem(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  // Runs one action, then shows what happened.
  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      await action()
      setNotice(done)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
      setAsking(null)
    }
  }

  function setMaintenance(on: boolean) {
    return run(
      async () => {
        await api.put('/admin/system/maintenance', { on })
        setSystem((current) => current && { ...current, maintenance: on })
      },
      on ? 'Maintenance mode is on. Visitors see the "back soon" page.' : 'Maintenance mode is off. The website is open again.',
    )
  }

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <PageHeader eyebrow="Admin dashboard" title="System" intro="Maintenance mode, backups, the cache and the error log." />

      {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
      {notice && (
        <p role="status" className="font-body-md text-body-md text-primary-container mb-space-md">
          {notice}
        </p>
      )}
      {!system && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {system && (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-space-md mb-space-xl">
            <Tool
              title="Maintenance mode"
              text={
                system.maintenance
                  ? 'On. Visitors and customers see a "back soon" page. Staff can still work.'
                  : 'Off. The website is open for everyone.'
              }
              warning={system.maintenance}
            >
              <button
                type="button"
                disabled={busy}
                onClick={() => (system.maintenance ? setMaintenance(false) : setAsking('maintenance'))}
                className={buttonClass}
              >
                {system.maintenance ? 'Turn off' : 'Turn on'}
              </button>
            </Tool>

            <Tool
              title="Database backup"
              text="Downloads a copy of the whole database as one file. Photos are not in it. Keep the file safe, because it has everyone's data."
            >
              <button type="button" disabled={busy} onClick={() => setAsking('backup')} className={buttonClass}>
                Download backup
              </button>
            </Tool>

            <Tool
              title="Cache"
              text="Reloop keeps copies of some data to be faster. Clear them if the website shows old information. Nothing important is lost."
            >
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => api.post('/admin/system/clear-cache'), 'The cache is cleared.')}
                className={buttonClass}
              >
                Clear cache
              </button>
            </Tool>
          </div>

          <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">Error log</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
            The newest 50 errors and warnings. Send these to a developer when something is broken.
          </p>
          <ErrorList entries={system.errors} />
        </>
      )}

      {asking === 'maintenance' && (
        <Modal title="Turn on maintenance mode?" onClose={() => setAsking(null)}>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
            The website closes for all visitors and customers until you turn it off again. Staff can still sign in and work.
          </p>
          <div className="flex justify-end gap-space-sm">
            <button type="button" onClick={() => setAsking(null)} className={buttonClass}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setMaintenance(true)}
              className="bg-error text-on-error font-label-md text-label-md px-space-md py-space-sm rounded hover:opacity-90 disabled:opacity-60"
            >
              Close the website
            </button>
          </div>
        </Modal>
      )}

      {asking === 'backup' && (
        <BackupModal
          onClose={() => setAsking(null)}
          onDone={() => {
            setAsking(null)
            setError('')
            setNotice('The backup is downloaded.')
          }}
        />
      )}
    </DashboardLayout>
  )
}

function Tool({ title, text, warning = false, children }: { title: string; text: string; warning?: boolean; children: ReactNode }) {
  return (
    <section
      className={`bg-surface-container-lowest border rounded p-space-md flex flex-col items-start ${
        warning ? 'border-error' : 'border-surface-variant'
      }`}
    >
      <h2 className="font-label-md text-label-md text-on-surface mb-space-xs">{title}</h2>
      <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md flex-1">{text}</p>
      {children}
    </section>
  )
}

function ErrorList({ entries }: { entries: LogEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="bg-surface-container-lowest border border-surface-variant rounded p-space-lg font-body-md text-body-md text-on-surface-variant">
        No errors. Everything looks fine.
      </p>
    )
  }

  return (
    <ul className="bg-surface-container-lowest border border-surface-variant rounded">
      {entries.map((entry, index) => (
        <li key={index} className="px-space-md py-space-sm border-b border-surface-variant last:border-b-0 font-body-sm text-body-sm">
          <span className={`font-label-caps text-label-caps uppercase ${entry.level === 'warning' ? 'text-secondary' : 'text-error'}`}>
            {entry.level}
          </span>
          <span className="text-on-surface-variant ml-space-sm">{formatMessageTime(entry.time)}</span>
          <p className="text-on-surface break-words mt-0.5">{entry.message}</p>
          {entry.details && <p className="text-on-surface-variant break-all">{entry.details}</p>}
        </li>
      ))}
    </ul>
  )
}

// Asks for the admin's password, then saves the file.
function BackupModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem('')

    try {
      const response = await api.post('/admin/system/backup', { password }, { responseType: 'blob' })
      const name = /filename="?([^";]+)/.exec(response.headers['content-disposition'] ?? '')?.[1]

      saveFile(response.data, name ?? 'reloop-backup.sql')
      onDone()
    } catch (failure) {
      // We asked for a file, so the error message arrives as a file too.
      if (axios.isAxiosError(failure) && failure.response?.data instanceof Blob) {
        failure.response.data = await failure.response.data.text().then(JSON.parse).catch(() => null)
      }

      setProblem(fieldErrors(failure).password ?? errorMessage(failure))
      setBusy(false)
    }
  }

  return (
    <Modal title="Download a backup" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
        <p className="font-body-md text-body-md text-on-surface-variant">
          The file has the data of every user. Type your password to show it is really you.
        </p>
        <FormField
          id="backup-password"
          label="Your password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={problem}
        />
        <div className="flex justify-end gap-space-sm">
          <button type="button" onClick={onClose} className={buttonClass}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || password === ''}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors disabled:opacity-60"
          >
            {busy ? 'Making the backup...' : 'Download'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// A browser only saves a file through a link, so we make one and click it.
function saveFile(file: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}
