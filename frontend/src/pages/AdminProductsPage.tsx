import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import Pager from '../components/Pager'
import WideTable from '../components/WideTable'
import { adminNav } from '../components/adminNav'
import { listingStatusLabels } from '../lib/adminLabels'
import { api, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Category, Listing, Paginated } from '../types'

const fieldClass =
  'bg-surface-container-lowest border border-surface-variant rounded px-space-sm py-space-sm font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container'

// Every listing in every status. Opening one shows the details and the remove button.
export default function AdminProductsPage() {
  const [result, setResult] = useState<Paginated<Listing> | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    api
      .get('/categories')
      .then((response) => setCategories(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  useEffect(() => {
    // An older, slower answer must not replace a newer one.
    let outdated = false

    api
      .get('/admin/listings', {
        params: { q: search || undefined, status: status || undefined, category: category || undefined, page },
      })
      .then((response) => {
        if (!outdated) {
          setResult(response.data)
          setError('')
        }
      })
      .catch((failure) => !outdated && setError(errorMessage(failure)))

    return () => {
      outdated = true
    }
  }, [search, status, category, page])

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <PageHeader
        eyebrow="Admin dashboard"
        title="Products"
        intro="Every listing on Reloop, in every status. Open one to see the details or to remove it."
      />

      <div className="flex flex-wrap gap-space-sm mb-space-md">
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search title or seller"
          aria-label="Search title or seller"
          className={`${fieldClass} w-full sm:w-72`}
        />

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          aria-label="Status"
          className={fieldClass}
        >
          <option value="">Any status</option>
          {Object.entries(listingStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(1)
          }}
          aria-label="Category"
          className={fieldClass}
        >
          <option value="">All categories</option>
          {categories.map((main) => (
            <option key={main.id} value={main.id}>
              {main.name}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
      {!result && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {result && (
        <div className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
          <WideTable>
            <table className="w-full min-w-[720px] text-left">
              <thead className="border-b border-surface-variant">
                <tr className="font-label-caps text-label-caps text-outline uppercase">
                  <th className="px-space-md py-space-sm font-semibold">Product</th>
                  <th className="px-space-md py-space-sm font-semibold">Seller</th>
                  <th className="px-space-md py-space-sm font-semibold text-right">Price (ETB)</th>
                  <th className="px-space-md py-space-sm font-semibold text-right">Left</th>
                  <th className="px-space-md py-space-sm font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm text-on-surface">
                {result.data.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-space-md py-space-lg text-center text-on-surface-variant">
                      No products match these filters.
                    </td>
                  </tr>
                )}
                {result.data.map((listing) => (
                  <tr key={listing.id} className="border-b border-surface-variant last:border-b-0">
                    <td className="px-space-md py-space-sm">
                      <div className="flex items-center gap-space-sm">
                        <div className="w-10 h-10 shrink-0 rounded overflow-hidden bg-surface-container-low flex items-center justify-center">
                          {listing.cover_image_url ? (
                            <img src={listing.cover_image_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="material-symbols-outlined text-outline text-[20px]">image</span>
                          )}
                        </div>
                        <div>
                          <Link to={`/admin/products/${listing.id}`} className="font-medium underline-offset-4 hover:underline">
                            {listing.title}
                          </Link>
                          <span className="block text-on-surface-variant">{listing.category?.name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-space-md py-space-sm text-on-surface-variant">{listing.seller?.name}</td>
                    <td className="px-space-md py-space-sm text-right whitespace-nowrap">{formatPrice(listing.price)}</td>
                    <td className="px-space-md py-space-sm text-right">{listing.quantity}</td>
                    <td className="px-space-md py-space-sm">
                      {listingStatusLabels[listing.status]}
                      {!!listing.open_reports_count && (
                        <span className="block text-error">
                          {listing.open_reports_count} open {listing.open_reports_count === 1 ? 'report' : 'reports'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </WideTable>

          <Pager page={page} lastPage={result.meta.last_page} onChange={setPage} />
        </div>
      )}
    </DashboardLayout>
  )
}
