import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { api } from '../lib/api'
import type { Category, Listing } from '../types'

// The approved Stitch homepage (design/homepage.html), now with live data.
// Layout, classes and wording stay the same as the design.
export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/listings', { params: { per_page: 6 } })])
      .then(([categoryResponse, listingResponse]) => {
        setCategories(categoryResponse.data.data)
        setListings(listingResponse.data.data)
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="flex flex-col w-full">
      {/* 1. Hero */}
      <section className="w-full px-margin md:px-margin-desktop py-space-xl lg:py-24">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-center">
          <div className="lg:col-span-6 flex flex-col justify-center pr-0 lg:pr-space-lg">
            <h1 className="font-display-hero text-[44px] lg:text-display-hero text-on-surface font-light tracking-tight leading-[1.08] mb-space-md">
              Good things deserve another life.
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant font-light max-w-xl mb-space-xl leading-relaxed">
              Discover pre-loved finds. Give unused things a new home. Ethiopia’s authenticated destination for
              design artifacts, precision tools, and treasured estates.
            </p>
          </div>

          <div className="lg:col-span-6 relative mt-space-lg lg:mt-0">
            <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] bg-surface-container-low rounded-lg overflow-hidden shadow-xl group">
              <img
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                src="/images/hero-interior.png"
                alt="A warm, sunlit Addis Ababa apartment with a classic mid-century lounge chair and wooden table"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories */}
      <section className="w-full px-margin md:px-margin-desktop py-space-xl bg-surface-container-low">
        <div className="max-w-[1400px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-space-lg">
            <div>
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
                Systematic Classification
              </span>
              <h2 className="font-headline-md text-headline-md text-on-surface font-light tracking-tight">
                Curated Categories
              </h2>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mt-space-xs sm:mt-0">
              Six meticulously inspected domains. Each listing passes direct physical or verified provenance
              inspection before entering the exchange.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-space-md">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                to={`/explore?category=${category.slug}`}
                className="group flex flex-col justify-between p-space-md bg-surface-container-lowest rounded hover:bg-surface-container-highest transition-all duration-300 shadow-sm h-48"
              >
                <div className="flex items-start justify-between">
                  <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors text-[28px]">
                    {category.icon}
                  </span>
                  <span className="font-label-caps text-label-caps text-outline">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-medium group-hover:text-primary transition-colors mb-0.5">
                    {category.name}
                  </h3>
                  <span className="font-body-sm text-body-sm text-on-surface-variant block">
                    {category.listing_count} {category.listing_count === 1 ? 'Listing' : 'Listings'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Fresh Finds */}
      <section className="w-full px-margin md:px-margin-desktop py-space-xl lg:py-24">
        <div className="max-w-[1400px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-space-xl">
            <div className="space-y-space-xs">
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block">
                Ethiopia National Registry
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight">
                Fresh Finds
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-lg">
                Recently verified and listed across Ethiopia — Addis Ababa, Hawassa, Bahir Dar, Dire Dawa, and
                beyond.
              </p>
            </div>
            <div className="mt-space-md md:mt-0">
              <Link
                to="/explore"
                className="inline-flex items-center gap-space-xs font-label-md text-label-md text-on-surface hover:text-primary transition-colors group"
              >
                <span className="underline underline-offset-4 decoration-outline-variant group-hover:decoration-primary">
                  View all archive
                </span>
                <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>

          {loading && <p className="font-body-md text-body-md text-on-surface-variant">Loading fresh finds...</p>}

          {failed && (
            <p className="font-body-md text-body-md text-error">
              We could not load the listings right now. Refresh the page to try again.
            </p>
          )}

          {!loading && !failed && listings.length === 0 && (
            <p className="font-body-md text-body-md text-on-surface-variant">No listings have been published yet.</p>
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
                  The RELOOP Provenance Standard
                </span>
              </div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-1">
                Every listed item across Ethiopia undergoes physical in-person inspection.
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                From mechanical movement testing of vintage rangefinders to title validation of motor vehicles, our
                concierge protocol ensures you receive authentic pieces in certified condition nationwide.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
