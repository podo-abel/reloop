import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { api, errorMessage } from '../lib/api'
import { useShop } from '../shop/ShopContext'
import type { Listing } from '../types'

// Listings the customer saved with the heart button.
export default function SavedPage() {
  const { t, i18n } = useTranslation()
  const { savedIds } = useShop()
  const [listings, setListings] = useState<Listing[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/favorites')
      .then((response) => setListings(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [i18n.language])

  // When the heart is clicked on this page, the card disappears right away.
  const stillSaved = listings?.filter((listing) => savedIds.includes(listing.id)) ?? []

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1400px] mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('saved.eyebrow')}
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-lg">
          {t('saved.title')}
        </h1>

        {error && <p className="font-body-md text-body-md text-error">{error}</p>}
        {!listings && !error && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

        {listings && stillSaved.length === 0 && (
          <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">
              {t('saved.emptyTitle')}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
              {t('saved.emptyText')}
            </p>
            <Link
              to="/explore"
              className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              {t('common.exploreListings')}
            </Link>
          </div>
        )}

        {stillSaved.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-desktop">
            {stillSaved.map((listing) => (
              <ProductCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
