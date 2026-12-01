import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { api, errorMessage } from '../lib/api'
import { cities, conditions } from '../lib/options'
import type { Category, Listing, Paginated } from '../types'

const selectClass =
  'w-full bg-surface-container-lowest border border-surface-variant rounded px-space-sm py-space-sm font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container'

// All filters live in the address bar, so a filtered page can be shared or refreshed.
export default function ExplorePage() {
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()

  const [categories, setCategories] = useState<Category[]>([])
  const [result, setResult] = useState<Paginated<Listing> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Price boxes are typed first and applied with the button, not on every key.
  const [minPrice, setMinPrice] = useState(params.get('min_price') ?? '')
  const [maxPrice, setMaxPrice] = useState(params.get('max_price') ?? '')
  const [search, setSearch] = useState(params.get('q') ?? '')

  // Category names come translated from Laravel, so load them again when the language changes.
  useEffect(() => {
    api.get('/categories').then((response) => setCategories(response.data.data))
  }, [i18n.language])

  useEffect(() => {
    setLoading(true)
    setError('')

    api
      .get('/listings', { params: Object.fromEntries(params) })
      .then((response) => setResult(response.data))
      .catch((failure) => {
        // Do not leave old results on screen. They would not match the filters.
        setResult(null)
        setError(errorMessage(failure))
      })
      .finally(() => setLoading(false))

    setSearch(params.get('q') ?? '')
  }, [params, i18n.language])

  function setFilter(name: string, value: string) {
    const next = new URLSearchParams(params)

    if (value) {
      next.set(name, value)
    } else {
      next.delete(name)
    }

    // Any filter change starts again from page 1.
    next.delete('page')
    setParams(next)
  }

  function applyPrice(event: FormEvent) {
    event.preventDefault()

    const next = new URLSearchParams(params)
    minPrice ? next.set('min_price', minPrice) : next.delete('min_price')
    maxPrice ? next.set('max_price', maxPrice) : next.delete('max_price')
    next.delete('page')
    setParams(next)
  }

  function applySearch(event: FormEvent) {
    event.preventDefault()
    setFilter('q', search.trim())
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    setParams(next)
    window.scrollTo({ top: 0 })
  }

  function clearAll() {
    setMinPrice('')
    setMaxPrice('')
    setSearch('')
    setParams(new URLSearchParams())
  }

  const activeCategory = categories.find((category) => category.slug === params.get('category'))
  const hasFilters = Array.from(params.keys()).some((key) => key !== 'page' && key !== 'sort')

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1400px] mx-auto">
        <div className="mb-space-lg">
          <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
            {t('explore.eyebrow')}
          </span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight">
            {activeCategory ? activeCategory.name : t('explore.allListings')}
          </h1>
        </div>

        <form onSubmit={applySearch} className="flex gap-space-sm mb-space-md max-w-2xl">
          <div className="flex-1 flex items-center gap-space-sm px-space-md bg-surface-container-lowest border border-surface-variant rounded focus-within:border-primary-container">
            <span className="material-symbols-outlined text-outline text-[18px]">search</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full py-3 bg-transparent font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none"
              placeholder={t('explore.searchPlaceholder')}
            />
          </div>
          <button
            type="submit"
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg rounded hover:bg-primary transition-colors"
          >
            {t('explore.search')}
          </button>
        </form>

        <div className="flex flex-wrap gap-space-sm mb-space-xl">
          <button
            type="button"
            onClick={() => setFilter('category', '')}
            className={`px-space-md py-space-xs rounded border font-label-md text-label-md ${
              !activeCategory
                ? 'bg-primary-container border-primary-container text-on-primary'
                : 'bg-surface-container-lowest border-surface-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t('explore.all')}
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setFilter('category', category.slug)}
              className={`px-space-md py-space-xs rounded border font-label-md text-label-md ${
                activeCategory?.id === category.id
                  ? 'bg-primary-container border-primary-container text-on-primary'
                  : 'bg-surface-container-lowest border-surface-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop">
          <aside className="lg:col-span-3 flex flex-col gap-space-lg">
            <div className="flex flex-col gap-space-xs">
              <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">{t('explore.location')}</label>
              <select
                value={params.get('city') ?? ''}
                onChange={(event) => setFilter('city', event.target.value)}
                className={selectClass}
              >
                <option value="">{t('explore.allEthiopia')}</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {t(`cities.${city}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-space-xs">
              <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">{t('explore.condition')}</label>
              <select
                value={params.get('condition') ?? ''}
                onChange={(event) => setFilter('condition', event.target.value)}
                className={selectClass}
              >
                <option value="">{t('explore.anyCondition')}</option>
                {conditions.map((condition) => (
                  <option key={condition} value={condition}>
                    {t(`conditions.${condition}`)}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={applyPrice} className="flex flex-col gap-space-xs">
              <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">{t('explore.price')}</label>
              <div className="flex gap-space-sm">
                <input
                  type="number"
                  min={0}
                  placeholder={t('explore.min')}
                  value={minPrice}
                  onChange={(event) => setMinPrice(event.target.value)}
                  className={selectClass}
                />
                <input
                  type="number"
                  min={0}
                  placeholder={t('explore.max')}
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)}
                  className={selectClass}
                />
              </div>
              <button
                type="submit"
                className="mt-space-xs border border-on-surface text-on-surface font-label-md text-label-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors"
              >
                {t('explore.applyPrice')}
              </button>
            </form>

            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="self-start font-label-md text-label-md text-on-surface-variant underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
              >
                {t('explore.clearFilters')}
              </button>
            )}
          </aside>

          <div className="lg:col-span-9">
            <div className="flex items-center justify-between mb-space-md">
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {result ? t('explore.count', { count: result.meta.total }) : ' '}
              </p>
              <select
                value={params.get('sort') ?? 'newest'}
                onChange={(event) => setFilter('sort', event.target.value === 'newest' ? '' : event.target.value)}
                className="bg-surface-container-lowest border border-surface-variant rounded px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container"
              >
                <option value="newest">{t('explore.newest')}</option>
                <option value="price_asc">{t('explore.priceLowHigh')}</option>
                <option value="price_desc">{t('explore.priceHighLow')}</option>
              </select>
            </div>

            {error && <p className="font-body-md text-body-md text-error">{error}</p>}

            {loading && !result && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

            {result && result.data.length === 0 && !loading && (
              <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
                <span className="material-symbols-outlined text-outline text-[32px] mb-space-sm">search_off</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">
                  {t('explore.noResultsTitle')}
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
                  {t('explore.noResultsText')}
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
                >
                  {t('explore.clearFilters')}
                </button>
              </div>
            )}

            <div
              className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter ${loading ? 'opacity-60' : ''}`}
            >
              {result?.data.map((listing) => (
                <ProductCard key={listing.id} listing={listing} />
              ))}
            </div>

            {result && result.meta.last_page > 1 && (
              <div className="flex items-center justify-center gap-space-md mt-space-xl">
                <button
                  type="button"
                  disabled={result.meta.current_page === 1}
                  onClick={() => goToPage(result.meta.current_page - 1)}
                  className="font-label-md text-label-md text-on-surface disabled:text-outline"
                >
                  {t('explore.previous')}
                </button>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {t('explore.page', { current: result.meta.current_page, last: result.meta.last_page })}
                </span>
                <button
                  type="button"
                  disabled={result.meta.current_page === result.meta.last_page}
                  onClick={() => goToPage(result.meta.current_page + 1)}
                  className="font-label-md text-label-md text-on-surface disabled:text-outline"
                >
                  {t('explore.next')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
