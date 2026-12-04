import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import { workerNav } from '../components/workerNav'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Listing } from '../types'

type Decision = 'approved' | 'rejected' | 'changes_requested'

const decisionLabels: Record<string, string> = {
  approved: 'Approved',
  rejected: 'Rejected',
  changes_requested: 'Changes requested',
}

// One listing in full, as the seller wrote it, with the buttons to decide.
export default function WorkerReviewPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [listing, setListing] = useState<Listing | null>(null)
  const [shownPhoto, setShownPhoto] = useState(0)
  const [error, setError] = useState('')

  // Reject and request changes open a reason box first. Approve does not need one.
  const [choice, setChoice] = useState<Decision | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get(`/worker/listings/${id}`)
      .then((response) => setListing(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [id])

  async function sendDecision(decision: Decision) {
    setBusy(true)
    setReasonError('')

    try {
      await api.post(`/worker/listings/${id}/decision`, {
        decision,
        reason: decision === 'approved' ? null : reason.trim(),
      })

      const done = decision === 'approved' ? 'approved and is now live' : decision === 'rejected' ? 'rejected' : 'sent back for changes'
      navigate('/worker', { state: { notice: `"${listing?.title}" was ${done}.` } })
    } catch (failure) {
      const errors = fieldErrors(failure)

      if (errors.reason) {
        setReasonError(errors.reason)
      } else {
        setError(errorMessage(failure))
      }

      setBusy(false)
    }
  }

  function handleReasonSubmit(event: FormEvent) {
    event.preventDefault()

    if (choice) {
      sendDecision(choice)
    }
  }

  function openReasonBox(decision: Decision) {
    setChoice(decision)
    setReason('')
    setReasonError('')
  }

  const photos = listing?.images ?? []
  const isWaiting = listing?.status === 'pending_review'

  return (
    <DashboardLayout area="Product moderation" nav={workerNav}>
      <Link
        to="/worker"
        className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant hover:text-on-surface mb-space-md"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Back to the queue
      </Link>

      {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
      {!listing && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {listing && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-xl">
          {/* Every photo the seller uploaded. Click a small one to see it big. */}
          <div className="xl:col-span-7">
            <div className="aspect-[4/3] bg-surface-container-low rounded-lg overflow-hidden flex items-center justify-center">
              {photos.length > 0 ? (
                <img
                  src={photos[shownPhoto].url}
                  alt={`Photo ${shownPhoto + 1} of ${photos.length}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="material-symbols-outlined text-outline text-[64px]">image</span>
              )}
            </div>

            {photos.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-space-sm mt-space-sm">
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setShownPhoto(index)}
                    aria-label={`Show photo ${index + 1}`}
                    className={`aspect-square rounded overflow-hidden border-2 transition-colors ${
                      index === shownPhoto ? 'border-primary-container' : 'border-transparent hover:border-outline-variant'
                    }`}
                  >
                    <img src={photo.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-sm">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
            </p>
          </div>

          <div className="xl:col-span-5 space-y-space-lg">
            <div>
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider">
                {listing.category?.parent ? `${listing.category.parent.name} / ` : ''}
                {listing.category?.name}
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface font-medium mt-space-xs">{listing.title}</h1>
            </div>

            <div className="flex items-baseline flex-wrap gap-x-space-md gap-y-1">
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                {formatPrice(listing.price)} ETB
              </span>
              <span className="font-label-md text-label-md text-on-surface-variant">
                {listing.negotiable ? 'Negotiable' : 'Fixed price'}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-space-md border-y border-surface-variant py-space-md">
              <Detail label="Condition" value={listing.condition_label} />
              <Detail label="Quantity" value={String(listing.quantity)} />
              <Detail label="Location" value={listing.area ? `${listing.area}, ${listing.city}` : listing.city} />
              <Detail label="Sent for review" value={formatDate(listing.submitted_at)} />
              <Detail label="Seller" value={listing.seller?.name ?? ''} />
              <Detail label="Member since" value={formatDate(listing.seller?.member_since ?? null)} />
            </dl>

            <div>
              <h2 className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-xs">Description</h2>
              {/* Keep the seller's line breaks. */}
              <p className="font-body-md text-body-md text-on-surface whitespace-pre-line">{listing.description}</p>
            </div>

            {/* If this was sent back before, show what was asked, so the worker can check it was fixed. */}
            {listing.review && listing.review.decision !== 'approved' && (
              <div className="bg-surface-container-low rounded p-space-md">
                <p className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-xs">
                  Last decision: {decisionLabels[listing.review.decision]} on {formatDate(listing.review.decided_at)}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface">{listing.review.reason}</p>
              </div>
            )}

            {isWaiting ? (
              <div className="border-t border-surface-variant pt-space-lg">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">Your decision</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
                  Check that the photos, price and description match a real item that is allowed on Reloop.
                </p>

                <div className="flex flex-wrap gap-space-sm">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => sendDecision('approved')}
                    className="inline-flex items-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]">check</span>
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openReasonBox('changes_requested')}
                    className={`inline-flex items-center gap-space-xs border font-label-md text-label-md px-space-md py-space-sm rounded transition-colors disabled:opacity-60 ${
                      choice === 'changes_requested'
                        ? 'border-on-surface bg-on-surface text-background'
                        : 'border-on-surface text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">edit_note</span>
                    Request changes
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openReasonBox('rejected')}
                    className={`inline-flex items-center gap-space-xs border font-label-md text-label-md px-space-md py-space-sm rounded transition-colors disabled:opacity-60 ${
                      choice === 'rejected'
                        ? 'border-error bg-error text-on-error'
                        : 'border-error text-error hover:bg-error-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                    Reject
                  </button>
                </div>

                {choice && (
                  <form onSubmit={handleReasonSubmit} className="mt-space-md flex flex-col gap-space-sm">
                    <label htmlFor="reason" className="font-label-caps text-label-caps text-on-surface-variant uppercase">
                      {choice === 'rejected' ? 'Why is it rejected?' : 'What should the seller change?'}
                    </label>
                    <textarea
                      id="reason"
                      rows={4}
                      autoFocus
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={1000}
                      placeholder={
                        choice === 'rejected'
                          ? 'For example: this item is not allowed on Reloop.'
                          : 'For example: please add a clear photo of the back.'
                      }
                      className={`w-full bg-surface-container-lowest border rounded px-space-md py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container resize-y ${
                        reasonError ? 'border-error' : 'border-surface-variant'
                      }`}
                    />
                    {reasonError && <p className="font-body-sm text-body-sm text-error">{reasonError}</p>}
                    <p className="font-body-sm text-body-sm text-on-surface-variant">The seller will see this message.</p>

                    <div className="flex gap-space-sm">
                      <button
                        type="submit"
                        disabled={busy || reason.trim() === ''}
                        className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors disabled:opacity-60"
                      >
                        {choice === 'rejected' ? 'Reject listing' : 'Send back to seller'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setChoice(null)}
                        className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-space-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <p className="bg-surface-container-low rounded p-space-md font-body-md text-body-md text-on-surface-variant">
                This listing is not waiting for review. Its status is "{decisionLabels[listing.status] ?? listing.status}".
              </p>
            )}
          </div>
        </div>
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
