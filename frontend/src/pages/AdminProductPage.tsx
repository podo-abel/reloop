import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import Modal from '../components/Modal'
import { adminNav } from '../components/adminNav'
import { decisionLabels, listingStatusLabels } from '../lib/adminLabels'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Listing } from '../types'

// One listing for the admin: all photos, the details, what the staff decided, and "Remove".
export default function AdminProductPage() {
  const { id } = useParams()

  const [listing, setListing] = useState<Listing | null>(null)
  const [error, setError] = useState('')

  const [removing, setRemoving] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get(`/admin/listings/${id}`)
      .then((response) => setListing(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [id])

  async function handleRemove(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setReasonError('')

    try {
      const response = await api.post(`/admin/listings/${id}/remove`, { reason: reason.trim() })
      setListing(response.data.data)
      setRemoving(false)
    } catch (failure) {
      setReasonError(fieldErrors(failure).reason ?? errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <Link
        to="/admin/products"
        className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant hover:text-on-surface mb-space-md"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        All products
      </Link>

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!listing && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {listing && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-space-xl">
          {/* Every photo. A click opens the full size in a new tab. */}
          <div className="grid grid-cols-2 gap-space-sm content-start">
            {listing.images?.map((photo, index) => (
              <a
                key={photo.id}
                href={photo.url}
                target="_blank"
                rel="noreferrer"
                className={`rounded overflow-hidden bg-surface-container-low ${index === 0 ? 'col-span-2' : ''}`}
              >
                <img src={photo.url} alt={`${listing.title}, photo ${index + 1}`} className="w-full h-full object-cover" />
              </a>
            ))}
            {listing.images?.length === 0 && (
              <p className="col-span-2 rounded bg-surface-container-low p-space-xl text-center font-body-sm text-body-sm text-on-surface-variant">
                No photos
              </p>
            )}
          </div>

          <div className="space-y-space-lg">
            <div>
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider">
                {listing.category?.parent ? `${listing.category.parent.name} / ` : ''}
                {listing.category?.name}
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface font-medium mt-space-xs">{listing.title}</h1>
              {listing.status === 'approved' && (
                <Link
                  to={`/listings/${listing.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-label-md text-label-md text-primary-container underline underline-offset-4 mt-space-xs"
                >
                  See the public page
                  <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                </Link>
              )}
            </div>

            {!!listing.open_reports_count && (
              <p className="rounded p-space-md border-l-4 border-error bg-error/5 font-body-sm text-body-sm text-on-surface">
                Open reports about this listing: {listing.open_reports_count}. A worker handles them on the Reports page.
                Removing the listing closes them too.
              </p>
            )}

            <dl className="grid grid-cols-2 gap-space-md border-y border-surface-variant py-space-md">
              <Detail label="Status" value={listingStatusLabels[listing.status]} />
              <Detail label="Price" value={`${formatPrice(listing.price)} ETB, ${listing.negotiable ? 'negotiable' : 'fixed'}`} />
              <Detail label="Left to sell" value={String(listing.quantity)} />
              <Detail label="Condition" value={listing.condition_label} />
              <Detail label="Location" value={listing.area ? `${listing.area}, ${listing.city}` : listing.city} />
              <Detail label="First listed" value={formatDate(listing.published_at) || 'Never public'} />
              <Detail label="Seller" value={listing.seller?.name ?? ''} />
              <Detail label="Member since" value={formatDate(listing.seller?.member_since ?? null)} />
            </dl>

            <div>
              <h2 className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-xs">Description</h2>
              <p className="font-body-md text-body-md text-on-surface whitespace-pre-line break-words">{listing.description}</p>
            </div>

            <div>
              <h2 className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-xs">Staff decisions</h2>
              {listing.decisions?.length === 0 && (
                <p className="font-body-sm text-body-sm text-on-surface-variant">None yet.</p>
              )}
              <ul className="space-y-space-sm">
                {listing.decisions?.map((decision) => (
                  <li key={decision.id} className="font-body-sm text-body-sm text-on-surface">
                    {decisionLabels[decision.decision]} by {decision.moderator ?? 'unknown'}, {formatDate(decision.decided_at)}
                    {decision.reason && <span className="block text-on-surface-variant">{decision.reason}</span>}
                  </li>
                ))}
              </ul>
            </div>

            {listing.status !== 'removed' && (
              <button
                type="button"
                onClick={() => {
                  setReason('')
                  setReasonError('')
                  setRemoving(true)
                }}
                className="inline-flex items-center gap-space-xs border border-error text-error font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-error-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">block</span>
                Remove this listing
              </button>
            )}
          </div>
        </div>
      )}

      {removing && (
        <Modal title="Remove this listing?" onClose={() => setRemoving(false)}>
          <form onSubmit={handleRemove} className="flex flex-col gap-space-md">
            <p className="font-body-md text-body-md text-on-surface-variant">
              Buyers will no longer see it, and the seller cannot send it for review again. This cannot be undone.
            </p>

            <div className="flex flex-col gap-space-xs">
              <label htmlFor="remove-reason" className="font-label-caps text-label-caps text-on-surface-variant uppercase">
                Reason (the seller sees this)
              </label>
              <textarea
                id="remove-reason"
                rows={3}
                maxLength={1000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="w-full bg-surface-container-lowest border border-surface-variant rounded px-space-md py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container resize-y"
              />
              {reasonError && <p className="font-body-sm text-body-sm text-error">{reasonError}</p>}
            </div>

            <div className="flex justify-end gap-space-sm">
              <button
                type="button"
                onClick={() => setRemoving(false)}
                className="border border-on-surface text-on-surface font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || reason.trim() === ''}
                className="bg-error text-on-error font-label-md text-label-md px-space-md py-space-sm rounded hover:opacity-90 transition-colors disabled:opacity-60"
              >
                Remove
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardLayout>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-label-caps text-label-caps text-on-surface-variant uppercase">{label}</dt>
      <dd className="font-body-md text-body-md text-on-surface mt-1">{value}</dd>
    </div>
  )
}
