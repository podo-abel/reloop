import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import WideTable from '../components/WideTable'
import { workerNav } from '../components/workerNav'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Listing } from '../types'

type Overview = {
  stats: { pending: number; approved_today: number; rejected_today: number; total_reviewed: number; open_reports: number }
  queue: Listing[]
}

export default function WorkerOverviewPage() {
  const { t } = useTranslation()
  const [overview, setOverview] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  // The review page sends a short message back here after a decision.
  const location = useLocation()
  const [notice, setNotice] = useState<string>(location.state?.notice ?? '')

  useEffect(() => {
    api
      .get('/worker/overview')
      .then((response) => setOverview(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  return (
    <DashboardLayout area="Product moderation" nav={workerNav}>
      <PageHeader
        eyebrow="Worker dashboard"
        title="Review queue"
        intro="Listings waiting for review. You check the photos and details sellers submit online."
      />

      {notice && (
        <div className="flex items-center justify-between gap-space-md bg-surface-container-low rounded px-space-md py-space-sm mb-space-lg">
          <p className="font-body-md text-body-md text-on-surface">{notice}</p>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="text-outline hover:text-on-surface">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!overview && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {overview && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-space-md mb-space-xl">
            <StatCard label="Pending review" value={overview.stats.pending} />
            <StatCard label="Approved today" value={overview.stats.approved_today} />
            <StatCard label="Rejected today" value={overview.stats.rejected_today} />
            <StatCard label="Total reviewed" value={overview.stats.total_reviewed} />

            {/* A link, so the worker can go straight to the reports. */}
            <Link to="/worker/reports" className="rounded hover:ring-1 hover:ring-primary-container transition-shadow">
              <StatCard label={t('workerReports.openReports')} value={overview.stats.open_reports} />
            </Link>
          </div>

          <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-md">Review queue</h2>

          {overview.queue.length === 0 ? (
            <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-xl text-center">
              <p className="font-body-md text-body-md text-on-surface-variant">
                Nothing to review. New submissions will show up here.
              </p>
            </div>
          ) : (
            <div className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
              <WideTable>
                <table className="w-full min-w-[720px] text-left">
                  <thead className="border-b border-surface-variant">
                    <tr className="font-label-caps text-label-caps text-outline uppercase">
                      <th className="px-space-md py-space-sm font-semibold">Product</th>
                      <th className="px-space-md py-space-sm font-semibold">Seller</th>
                      <th className="px-space-md py-space-sm font-semibold">Category</th>
                      <th className="px-space-md py-space-sm font-semibold text-right">Price</th>
                      <th className="px-space-md py-space-sm font-semibold">Submitted</th>
                      <th className="px-space-md py-space-sm" />
                    </tr>
                  </thead>
                  <tbody className="font-body-sm text-body-sm text-on-surface">
                    {overview.queue.map((listing) => (
                      <tr
                        key={listing.id}
                        onClick={() => navigate(`/worker/listings/${listing.id}`)}
                        className="border-b border-surface-variant last:border-b-0 cursor-pointer hover:bg-surface-container-low transition-colors"
                      >
                        <td className="px-space-md py-space-sm">
                          <div className="flex items-center gap-space-sm">
                            <div className="w-12 h-12 rounded bg-surface-container-low flex items-center justify-center overflow-hidden shrink-0">
                              {listing.cover_image_url ? (
                                <img src={listing.cover_image_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <span className="material-symbols-outlined text-outline text-[20px]">image</span>
                              )}
                            </div>
                            <span className="font-medium">{listing.title}</span>
                          </div>
                        </td>
                        <td className="px-space-md py-space-sm">{listing.seller?.name}</td>
                        <td className="px-space-md py-space-sm">{listing.category?.name}</td>
                        <td className="px-space-md py-space-sm text-right">{formatPrice(listing.price)} ETB</td>
                        <td className="px-space-md py-space-sm text-on-surface-variant">
                          {formatDate(listing.submitted_at)}
                        </td>
                        <td className="px-space-md py-space-sm text-right">
                          <Link
                            to={`/worker/listings/${listing.id}`}
                            className="font-label-md text-label-md text-primary-container underline underline-offset-4"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </WideTable>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}
