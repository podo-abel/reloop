import { useEffect, useState } from 'react'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import RatingText from '../components/RatingText'
import SellerRating from '../components/SellerRating'
import { api, errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import type { Listing, Paginated, Rating, Seller } from '../types'

// The public page of a seller: who they are, their live items and what buyers said.
export default function SellerPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams()

  const [seller, setSeller] = useState<Seller | null>(null)
  const [listings, setListings] = useState<Paginated<Listing> | null>(null)
  const [ratings, setRatings] = useState<Paginated<Rating> | null>(null)
  const [listingsPage, setListingsPage] = useState(1)
  const [ratingsPage, setRatingsPage] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get(`/sellers/${id}`)
      .then((response) => setSeller(response.data.data))
      .catch((failure) => {
        const notFound = axios.isAxiosError(failure) && failure.response?.status === 404
        setError(notFound ? t('seller.notFound') : errorMessage(failure))
      })
  }, [id, t])

  // Load again on a language change, because category names come translated from Laravel.
  useEffect(() => {
    api
      .get('/listings', { params: { seller: id, page: listingsPage } })
      .then((response) => setListings(response.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [id, listingsPage, i18n.language])

  useEffect(() => {
    api
      .get(`/sellers/${id}/ratings`, { params: { page: ratingsPage } })
      .then((response) => setRatings(response.data))
      .catch(() => {
        // A missing seller is already explained by the first request.
      })
  }, [id, ratingsPage])

  if (!seller) {
    return (
      <section className="w-full px-margin md:px-margin-desktop py-space-xl">
        <div className="max-w-[1400px] mx-auto">
          <p className={`font-body-md text-body-md ${error ? 'text-error' : 'text-on-surface-variant'}`}>
            {error || t('common.loading')}
          </p>
          {error && (
            <Link to="/explore" className="font-label-md text-label-md text-on-surface underline mt-space-md inline-block">
              {t('common.exploreListings')}
            </Link>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-center gap-space-md mb-space-xl">
          <div className="w-16 h-16 shrink-0 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-headline-md text-headline-md">
            {seller.name.charAt(0)}
          </div>
          <div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight">{seller.name}</h1>
            <div className="flex flex-wrap items-center gap-x-space-md font-body-sm text-body-sm text-on-surface-variant">
              {seller.rating ? <SellerRating rating={seller.rating} /> : <span>{t('rating.newSeller')}</span>}
              {seller.city && <span>{t(`cities.${seller.city}`, { defaultValue: seller.city })}</span>}
              <span>{t('listing.memberSince', { date: formatDate(seller.member_since) })}</span>
            </div>
          </div>
        </div>

        {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}

        <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-md">{t('seller.items')}</h2>

        {listings?.data.length === 0 && (
          <p className="font-body-md text-body-md text-on-surface-variant">{t('seller.noItems')}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-desktop">
          {listings?.data.map((listing) => (
            <ProductCard key={listing.id} listing={listing} />
          ))}
        </div>
        {listings && <PageButtons meta={listings.meta} onChange={setListingsPage} />}

        <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mt-space-xl mb-space-md">
          {t('seller.ratings')}
        </h2>

        {ratings?.data.length === 0 && (
          <p className="font-body-md text-body-md text-on-surface-variant">{t('seller.noRatings')}</p>
        )}

        <ul className="max-w-3xl divide-y divide-surface-variant">
          {ratings?.data.map((rating) => (
            <li key={rating.id} className="py-space-md">
              <RatingText rating={rating} />
            </li>
          ))}
        </ul>
        {ratings && <PageButtons meta={ratings.meta} onChange={setRatingsPage} />}
      </div>
    </section>
  )
}

function PageButtons({ meta, onChange }: { meta: Paginated<unknown>['meta']; onChange: (page: number) => void }) {
  const { t } = useTranslation()

  if (meta.last_page === 1) {
    return null
  }

  return (
    <div className="flex items-center gap-space-md mt-space-md font-label-md text-label-md text-on-surface">
      <button
        type="button"
        disabled={meta.current_page === 1}
        onClick={() => onChange(meta.current_page - 1)}
        className="underline disabled:no-underline disabled:text-outline"
      >
        {t('seller.previous')}
      </button>
      <span className="text-on-surface-variant">
        {meta.current_page} / {meta.last_page}
      </span>
      <button
        type="button"
        disabled={meta.current_page === meta.last_page}
        onClick={() => onChange(meta.current_page + 1)}
        className="underline disabled:no-underline disabled:text-outline"
      >
        {t('seller.next')}
      </button>
    </div>
  )
}
