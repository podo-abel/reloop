import { useEffect, useState } from 'react'
import ActivityList from '../components/ActivityList'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { adminNav } from '../components/adminNav'
import { api, errorMessage } from '../lib/api'
import type { ActivityEntry, Paginated } from '../types'

const groups = [
  { value: '', label: 'Everything' },
  { value: 'auth', label: 'Sign-ins' },
  { value: 'user', label: 'Account changes' },
  { value: 'listing', label: 'Moderation' },
  { value: 'report', label: 'Reports' },
  { value: 'order', label: 'Orders' },
  { value: 'rating', label: 'Ratings' },
  { value: 'category', label: 'Categories' },
  { value: 'system', label: 'System' },
]

export default function AdminActivityPage() {
  const [result, setResult] = useState<Paginated<ActivityEntry> | null>(null)
  const [error, setError] = useState('')
  const [group, setGroup] = useState('')
  const [onlyFailed, setOnlyFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const params = {
      group: group || undefined,
      action: onlyFailed ? 'auth.login_failed' : undefined,
      q: search || undefined,
      page,
    }

    api
      .get('/admin/activity', { params })
      .then((response) => setResult(response.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [group, onlyFailed, search, page])

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <PageHeader
        eyebrow="Admin dashboard"
        title="Activity log"
        intro="Who did what, and when. Sign-ins, failed sign-ins, account changes, moderation decisions, reports, orders, ratings and categories are all recorded here."
      />

      <div className="flex flex-wrap items-center gap-space-sm mb-space-md">
        {groups.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              setGroup(option.value)
              setOnlyFailed(false)
              setPage(1)
            }}
            className={`px-space-md py-space-xs rounded border font-label-md text-label-md ${
              group === option.value && !onlyFailed
                ? 'bg-primary-container border-primary-container text-on-primary'
                : 'bg-surface-container-lowest border-surface-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {option.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            setOnlyFailed(true)
            setGroup('')
            setPage(1)
          }}
          className={`px-space-md py-space-xs rounded border font-label-md text-label-md ${
            onlyFailed
              ? 'bg-error border-error text-on-error'
              : 'bg-surface-container-lowest border-surface-variant text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Failed sign-ins
        </button>

        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search, for example a name"
          className="w-full sm:w-64 sm:ml-auto bg-surface-container-lowest border border-surface-variant rounded px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container"
        />
      </div>

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!result && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {result && (
        <>
          <ActivityList entries={result.data} showIp />

          {result.meta.last_page > 1 && (
            <div className="flex items-center justify-center gap-space-md mt-space-md font-body-sm text-body-sm">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="disabled:text-outline">
                Newer
              </button>
              <span className="text-on-surface-variant">
                Page {result.meta.current_page} of {result.meta.last_page}
              </span>
              <button
                type="button"
                disabled={page === result.meta.last_page}
                onClick={() => setPage(page + 1)}
                className="disabled:text-outline"
              >
                Older
              </button>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}
