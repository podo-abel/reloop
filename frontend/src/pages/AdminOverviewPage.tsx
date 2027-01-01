import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ActivityList from '../components/ActivityList'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import WideTable from '../components/WideTable'
import { adminNav } from '../components/adminNav'
import { api, errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import type { ActivityEntry, User } from '../types'

type Overview = {
  stats: {
    users: number
    sellers: number
    workers: number
    listings: number
    published: number
    pending: number
    orders: number
  }
  recent_users: User[]
  recent_activity: ActivityEntry[]
}

const roleLabels: Record<User['role'], string> = {
  customer: 'Customer',
  worker: 'Worker',
  admin: 'Admin',
}

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((response) => setOverview(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <PageHeader eyebrow="Admin dashboard" title="Overview" intro="A live summary of the Reloop marketplace." />

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!overview && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {overview && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-md mb-space-xl">
            <StatCard label="Customers" value={overview.stats.users} />
            <StatCard label="Sellers" value={overview.stats.sellers} />
            <StatCard label="Workers" value={overview.stats.workers} />
            <StatCard label="Orders" value={overview.stats.orders} />
            <StatCard label="All listings" value={overview.stats.listings} />
            <StatCard label="Published" value={overview.stats.published} />
            <StatCard label="Pending review" value={overview.stats.pending} />
          </div>

          <div className="flex items-end justify-between mb-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium">Recent activity</h2>
            <Link
              to="/admin/activity"
              className="font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
            >
              See all activity
            </Link>
          </div>

          <div className="mb-space-xl">
            <ActivityList entries={overview.recent_activity} />
          </div>

          <div className="flex items-end justify-between mb-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium">Newest accounts</h2>
            <Link
              to="/admin/users"
              className="font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
            >
              Manage users
            </Link>
          </div>

          <div className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
            <WideTable>
              <table className="w-full min-w-[720px] text-left">
                <thead className="border-b border-surface-variant">
                  <tr className="font-label-caps text-label-caps text-outline uppercase">
                    <th className="px-space-md py-space-sm font-semibold">Name</th>
                    <th className="px-space-md py-space-sm font-semibold">Email</th>
                    <th className="px-space-md py-space-sm font-semibold">Role</th>
                    <th className="px-space-md py-space-sm font-semibold">Status</th>
                    <th className="px-space-md py-space-sm font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody className="font-body-sm text-body-sm text-on-surface">
                  {overview.recent_users.map((person) => (
                    <tr key={person.id} className="border-b border-surface-variant last:border-b-0">
                      <td className="px-space-md py-space-sm font-medium">{person.name}</td>
                      <td className="px-space-md py-space-sm text-on-surface-variant">{person.email}</td>
                      <td className="px-space-md py-space-sm">{roleLabels[person.role]}</td>
                      <td className="px-space-md py-space-sm">
                        <span
                          className={`font-label-caps text-label-caps uppercase ${
                            person.status === 'active' ? 'text-primary-container' : 'text-error'
                          }`}
                        >
                          {person.status}
                        </span>
                      </td>
                      <td className="px-space-md py-space-sm text-on-surface-variant">{formatDate(person.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </WideTable>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
