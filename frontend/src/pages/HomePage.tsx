import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { api } from '../lib/api'
import type { Listing } from '../types'

// The approved Stitch homepage (design/homepage.html), now with live data.
// Layout and classes stay the same as the design. The categories section was
// removed on 2026-11-27 because the Categories menu in the top bar does the same job.
export default function HomePage() {
  const { t, i18n } = useTranslation()
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api
      .get('/listings', { params: { per_page: 6 } })
      .then((response) => setListings(response.data.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [i18n.language])

  return (
    <div className="flex flex-col w-full">
      {/* 1. Hero */}
      <section className="w-full px-margin md:px-margin-desktop py-space-xl lg:py-24">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-center">
          <div className="lg:col-span-6 flex flex-col justify-center pr-0 lg:pr-space-lg">
            <h1 className="font-display-hero text-[44px] lg:text-display-hero text-on-surface font-light tracking-tight leading-[1.08] mb-space-md">
              {t('home.heroTitle')}
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant font-light max-w-xl mb-space-xl leading-relaxed">
              {t('home.heroText')}
            </p>
          </div>

          <div className="lg:col-span-6 relative mt-space-lg lg:mt-0">
            <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] bg-surface-container-low rounded-lg overflow-hidden shadow-xl group">
              <img
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                src="/images/hero-interior.png"
                alt={t('home.heroImageAlt')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Fresh Finds. No top padding, because the hero above already has bottom padding. */}
      <section className="w-full px-margin md:px-margin-desktop pb-space-xl lg:pb-24">
        <div className="max-w-[1400px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-space-xl">
            <div className="space-y-space-xs">
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block">
                {t('home.registry')}
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight">
                {t('home.freshFinds')}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-lg">
                {t('home.freshFindsText')}
              </p>
            </div>
            <div className="mt-space-md md:mt-0">
              <Link
                to="/explore"
                className="inline-flex items-center gap-space-xs font-label-md text-label-md text-on-surface hover:text-primary transition-colors group"
              >
                <span className="underline underline-offset-4 decoration-outline-variant group-hover:decoration-primary">
                  {t('home.viewAll')}
                </span>
                <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>

          {loading && <p className="font-body-md text-body-md text-on-surface-variant">{t('home.loading')}</p>}

          {failed && (
            <p className="font-body-md text-body-md text-error">
              {t('home.loadFailed')}
            </p>
          )}

          {!loading && !failed && listings.length === 0 && (
            <p className="font-body-md text-body-md text-on-surface-variant">{t('home.empty')}</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-desktop">
            {listings.map((listing) => (
              <ProductCard key={listing.id} listing={listing} />
            ))}
          </div>

          <div className="mt-space-xl p-space-lg lg:p-space-xl bg-surface-container-low rounded-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-lg">
            <div className="max-w-2xl">
              <div className="flex items-center gap-space-xs mb-space-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">verified_user</span>
                <span className="font-label-caps text-label-caps text-primary tracking-widest uppercase font-semibold">
                  {t('home.checkTitle')}
                </span>
              </div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-1">
                {t('home.checkText')}
              </h3>
             
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
