import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Listing } from '../types'
import { ReviewNote } from './SellPage'

// The tabs at the top. Each one shows listings with these statuses.
const tabs: { key: string; statuses: string[] }[] = [
  { key: 'all', statuses: [] },
  { key: 'live', statuses: ['approved'] },
  { key: 'waiting', statuses: ['pending_review'] },
  { key: 'attention', statuses: ['changes_requested', 'rejected', 'removed'] },
  { key: 'drafts', statuses: ['draft', 'taken_down'] },
  { key: 'sold', statuses: ['sold'] },
]

// Colors for the status label on each listing.
const statusStyles: Record<string, string> = {
  draft: 'bg-surface-container-high text-on-surface-variant',
  pending_review: 'bg-secondary-container text-on-secondary-container',
  approved: 'bg-primary-container text-on-primary',
  changes_requested: 'bg-tertiary-container text-on-tertiary-container',
  rejected: 'bg-error-container text-on-error-container',
  sold: 'bg-surface-container-high text-on-surface',
  taken_down: 'bg-surface-container-high text-on-surface-variant',
  removed: 'bg-surface-container-high text-on-surface-variant',
}

// The seller's own listings, with their status and what they can do next.
export default function MyListingsPage() {
  const { t, i18n } = useTranslation()
  const location = useLocation()

  const [listings, setListings] = useState<Listing[] | null>(null)
  const [tab, setTab] = useState('all')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState('')

  // A message from the edit page, like "Your changes were saved."
  const [message, setMessage] = useState((location.state as { message?: string } | null)?.message ?? '')

  function loadListings() {
    api
      .get('/my/listings')
      .then((response) => setListings(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }

  // Category names come translated from Laravel, so load again on a language change.
  useEffect(() => {
    loadListings()
  }, [i18n.language])

  async function act(listing: Listing, action: 'send-for-review' | 'take-down' | 'delete') {
    const questions = {
      'send-for-review': '',
      'take-down': t('myListings.confirmTakeDown', { title: listing.title }),
      delete: t('myListings.confirmDelete', { title: listing.title }),
    }

    if (questions[action] && !window.confirm(questions[action])) {
      return
    }

    setBusyId(listing.id)
    setError('')

    try {
      if (action === 'delete') {
        await api.delete(`/my/listings/${listing.id}`)
      } else {
        await api.post(`/my/listings/${listing.id}/${action}`)
      }

      setMessage(t(`myListings.done.${action}`))
      loadListings()
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusyId(null)
    }
  }

  const activeTab = tabs.find((item) => item.key === tab) ?? tabs[0]
  const shown = (listings ?? []).filter(
    (listing) => activeTab.statuses.length === 0 || activeTab.statuses.includes(listing.status),
  )

  function countFor(statuses: string[]): number {
    return (listings ?? []).filter((listing) => statuses.length === 0 || statuses.includes(listing.status)).length
  }

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-space-md mb-space-lg">
          <div>
            <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
              {t('myListings.eyebrow')}
            </span>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight">
              {t('myListings.title')}
            </h1>
          </div>
          <div className="flex flex-wrap gap-space-sm">
            <Link
              to="/payout"
              className="inline-flex items-center gap-space-xs border border-outline-variant text-on-surface font-label-md text-label-md px-space-lg py-3 rounded hover:border-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">account_balance</span>
              {t('payout.link')}
            </Link>
            <Link
              to="/sell"
              className="inline-flex items-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              {t('nav.sell')}
            </Link>
          </div>
        </div>

        {message && (
          <p role="status" className="font-body-md text-body-md text-on-surface bg-surface-container-low rounded p-space-md mb-space-md">
            {message}
          </p>
        )}
        {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}

        {/* Tabs scroll sideways on small phones instead of wrapping. */}
        <div className="flex gap-space-xs overflow-x-auto border-b border-surface-variant mb-space-lg">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              aria-pressed={tab === item.key}
              className={`whitespace-nowrap px-space-md py-space-sm font-label-md text-label-md border-b-2 -mb-px transition-colors ${
                tab === item.key
                  ? 'border-primary-container text-on-surface'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t(`myListings.tabs.${item.key}`)} ({countFor(item.statuses)})
            </button>
          ))}
        </div>

        {!listings && !error && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

        {listings && shown.length === 0 && (
          <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
            <p className="font-body-md text-body-md text-on-surface-variant mb-space-md">
              {listings.length === 0 ? t('myListings.emptyAll') : t('myListings.emptyTab')}
            </p>
            {listings.length === 0 && (
              <Link
                to="/sell"
                className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
              >
                {t('myListings.postFirst')}
              </Link>
            )}
          </div>
        )}

        <ul className="space-y-space-md">
          {shown.map((listing) => (
            <li key={listing.id} className="bg-surface-container-lowest rounded-lg p-space-md shadow-sm">
              <div className="flex gap-space-md">
                <div className="w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded overflow-hidden bg-surface-container-low flex items-center justify-center">
                  {listing.cover_image_url ? (
                    <img src={listing.cover_image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-outline text-[32px]">image</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-space-sm mb-1">
                    <span
                      className={`font-label-caps text-label-caps uppercase px-2 py-0.5 rounded ${statusStyles[listing.status] ?? ''}`}
                    >
                      {t(`myListings.status.${listing.status}`)}
                    </span>
                    <span className="font-label-caps text-label-caps text-outline uppercase">{listing.category?.name}</span>
                  </div>

                  <h2 className="font-headline-sm text-headline-sm text-on-surface font-normal truncate">{listing.title}</h2>
                  <p className="font-body-md text-body-md text-on-surface">
                    {formatPrice(listing.price)} {t('common.currency')}
                    {listing.quantity > 1 && (
                      <span className="text-on-surface-variant"> · {t('card.available', { count: listing.quantity })}</span>
                    )}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{statusHint(listing)}</p>
                </div>
              </div>

              {listing.review?.reason && ['rejected', 'changes_requested', 'removed'].includes(listing.status) && (
                <div className="mt-space-md">
                  <ReviewNote status={listing.status} reason={listing.review.reason} />
                </div>
              )}

              <div className="flex flex-wrap gap-space-sm mt-space-md pt-space-md border-t border-surface-variant">
                {listing.status === 'approved' && (
                  <ActionLink to={`/listings/${listing.id}`} icon="visibility" label={t('myListings.view')} />
                )}

                {['draft', 'approved', 'changes_requested', 'rejected', 'taken_down'].includes(listing.status) && (
                  <ActionLink to={`/my-listings/${listing.id}/edit`} icon="edit" label={t('myListings.edit')} />
                )}

                {['draft', 'changes_requested', 'rejected', 'taken_down'].includes(listing.status) && (
                  <ActionButton
                    icon="send"
                    label={t('myListings.sendForReview')}
                    disabled={busyId === listing.id}
                    onClick={() => act(listing, 'send-for-review')}
                  />
                )}

                {listing.status === 'approved' && (
                  <ActionButton
                    icon="visibility_off"
                    label={t('myListings.takeDown')}
                    disabled={busyId === listing.id}
                    onClick={() => act(listing, 'take-down')}
                  />
                )}

                {listing.status === 'draft' && (
                  <ActionButton
                    icon="delete"
                    label={t('myListings.delete')}
                    danger
                    disabled={busyId === listing.id}
                    onClick={() => act(listing, 'delete')}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )

  // One short line under the price, saying what is happening with the listing.
  function statusHint(listing: Listing): string {
    switch (listing.status) {
      case 'pending_review':
        return t('myListings.hint.waiting', { date: formatDate(listing.submitted_at) })
      case 'approved':
        return t('myListings.hint.live', { date: formatDate(listing.published_at) })
      case 'draft':
        return t('myListings.hint.draft')
      case 'taken_down':
        return t('myListings.hint.takenDown')
      case 'removed':
        return t('myListings.hint.removed')
      default:
        return ''
    }
  }
}

const actionClass =
  'inline-flex items-center gap-1 px-space-md py-2 rounded border font-label-md text-label-md transition-colors disabled:opacity-60'

function ActionLink({ to, icon, label }: { to: string; icon: string; label: string }) {
  return (
    <Link to={to} className={`${actionClass} border-outline-variant text-on-surface hover:border-on-surface`}>
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
      {label}
    </Link>
  )
}

type ActionButtonProps = {
  icon: string
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}

function ActionButton({ icon, label, onClick, disabled, danger }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${actionClass} ${
        danger ? 'border-error/40 text-error hover:border-error' : 'border-outline-variant text-on-surface hover:border-on-surface'
      }`}
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
      {label}
    </button>
  )
}
