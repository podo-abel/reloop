import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ColumnChart from '../components/ColumnChart'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { adminNav } from '../components/adminNav'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'

type Period = '30d' | '12m'
type Total = { now: number; before: number }

type Statistics = {
  period: Period
  totals: {
    sales_amount: Total
    sales: Total
    commission: Total
    customers: Total
    listings: Total
  }
  series: {
    date: string
    sales_amount: number
    sales: number
    commission: number
    customers: number
    listings: number
  }[]
  categories: { name: string; amount: number; items: number }[]
  review: { waiting: number; oldest_submitted_at: string | null }
}

const periods: { value: Period; label: string }[] = [
  { value: '30d', label: 'Last 30 days' },
  { value: '12m', label: 'Last 12 months' },
]

// "2027-01-05" becomes "5 Jan", or "Jan 2027" when each row is a month.
function dateLabel(date: string, period: Period): string {
  return new Date(date).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    month: 'short',
    ...(period === '12m' ? { year: 'numeric' } : { day: 'numeric' }),
  })
}

export default function AdminStatisticsPage() {
  const [period, setPeriod] = useState<Period>('30d')
  const [statistics, setStatistics] = useState<Statistics | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // An older, slower answer must not replace a newer one.
    let outdated = false

    api
      .get('/admin/statistics', { params: { period } })
      .then((response) => {
        if (!outdated) {
          setStatistics(response.data.data)
          setError('')
        }
      })
      .catch((failure) => !outdated && setError(errorMessage(failure)))

    return () => {
      outdated = true
    }
  }, [period])

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <PageHeader
        eyebrow="Admin dashboard"
        title="Statistics"
        intro="How Reloop is doing over time. A sale counts once it is paid online, marked as sold, or received by the buyer."
      />

      <div className="flex gap-space-sm mb-space-lg">
        {periods.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={period === option.value}
            onClick={() => setPeriod(option.value)}
            className={`border rounded px-space-md py-space-sm font-label-md text-label-md transition-colors ${
              period === option.value
                ? 'border-primary-container bg-primary-container text-on-primary'
                : 'border-surface-variant text-on-surface hover:bg-surface-container-low'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
      {!statistics && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {/* The old numbers stay, a little faded, until the new ones arrive. */}
      {statistics && (
        <div className={`transition-opacity ${statistics.period === period ? '' : 'opacity-50'}`}>
          <Results statistics={statistics} />
        </div>
      )}
    </DashboardLayout>
  )
}

function Results({ statistics }: { statistics: Statistics }) {
  const { period, totals, series, categories, review } = statistics

  const labelEvery = period === '12m' ? 1 : 7
  const points = (field: 'sales_amount' | 'commission' | 'customers' | 'listings') =>
    series.map((row) => ({ label: dateLabel(row.date, period), value: row[field] }))

  return (
    <div className="space-y-space-lg">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-space-md">
        <TotalCard label="Sold (ETB)" total={totals.sales_amount} period={period} />
        <TotalCard label="Sales" total={totals.sales} period={period} />
        <TotalCard label="Commission (ETB)" total={totals.commission} period={period} />
        <TotalCard label="New customers" total={totals.customers} period={period} />
        <TotalCard label="New listings" total={totals.listings} period={period} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-space-md">
        <ColumnChart title="Sold" unit="ETB" points={points('sales_amount')} labelEvery={labelEvery} />
        <ColumnChart title="Reloop commission" unit="ETB" points={points('commission')} labelEvery={labelEvery} />
        <ColumnChart title="New customers" points={points('customers')} labelEvery={labelEvery} />
        <ColumnChart title="New listings" points={points('listings')} labelEvery={labelEvery} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-space-md items-start">
        <TopCategories categories={categories} />

        <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-md">
          <h2 className="font-label-md text-label-md text-on-surface mb-space-md">Waiting for review now</h2>
          <p className="font-headline-md text-headline-md text-on-surface font-light">{review.waiting}</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
            {review.oldest_submitted_at
              ? `The oldest one was sent on ${formatDate(review.oldest_submitted_at)}.`
              : 'Nothing is waiting.'}
          </p>
          {review.waiting > 0 && (
            <Link
              to="/admin/products"
              className="inline-block mt-space-sm font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
            >
              See products
            </Link>
          )}
        </div>
      </div>

      <details className="bg-surface-container-lowest border border-surface-variant rounded">
        <summary className="px-space-md py-space-sm font-label-md text-label-md text-on-surface cursor-pointer">
          Show the numbers as a table
        </summary>
        <div className="overflow-x-auto border-t border-surface-variant">
          <table className="w-full text-right font-body-sm text-body-sm text-on-surface tabular-nums">
            <thead>
              <tr className="font-label-caps text-label-caps text-outline uppercase border-b border-surface-variant">
                <th className="px-space-md py-space-sm font-semibold text-left">{period === '12m' ? 'Month' : 'Day'}</th>
                <th className="px-space-md py-space-sm font-semibold">Sold (ETB)</th>
                <th className="px-space-md py-space-sm font-semibold">Sales</th>
                <th className="px-space-md py-space-sm font-semibold">Commission (ETB)</th>
                <th className="px-space-md py-space-sm font-semibold">Customers</th>
                <th className="px-space-md py-space-sm font-semibold">Listings</th>
              </tr>
            </thead>
            <tbody>
              {/* Newest first. */}
              {[...series].reverse().map((row) => (
                <tr key={row.date} className="border-b border-surface-variant last:border-b-0">
                  <td className="px-space-md py-space-sm text-left whitespace-nowrap">{dateLabel(row.date, period)}</td>
                  <td className="px-space-md py-space-sm">{formatPrice(row.sales_amount)}</td>
                  <td className="px-space-md py-space-sm">{row.sales}</td>
                  <td className="px-space-md py-space-sm">{formatPrice(row.commission)}</td>
                  <td className="px-space-md py-space-sm">{row.customers}</td>
                  <td className="px-space-md py-space-sm">{row.listings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}

// One big number, with the same number from the time before under it.
function TotalCard({ label, total, period }: { label: string; total: Total; period: Period }) {
  return (
    <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-md">
      <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider block mb-space-sm">{label}</span>
      <span className="font-headline-sm text-headline-sm text-on-surface">{formatPrice(total.now)}</span>
      <span className="block font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
        {period === '12m' ? 'Year before' : '30 days before'}: {formatPrice(total.before)}
      </span>
    </div>
  )
}

function TopCategories({ categories }: { categories: Statistics['categories'] }) {
  // The list is sorted, so the first one is the longest bar.
  const highest = categories[0]?.amount ?? 0

  return (
    <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-md">
      <h2 className="font-label-md text-label-md text-on-surface mb-space-md">
        Best selling categories <span className="text-on-surface-variant">(ETB)</span>
      </h2>

      {categories.length === 0 && (
        <p className="font-body-sm text-body-sm text-on-surface-variant">Nothing was sold in this period.</p>
      )}

      <ul className="space-y-space-md">
        {categories.map((category) => (
          <li key={category.name}>
            <div className="flex justify-between gap-space-md font-body-sm text-body-sm text-on-surface mb-1">
              <span>
                {category.name}
                <span className="text-on-surface-variant">
                  , {category.items} {category.items === 1 ? 'item' : 'items'}
                </span>
              </span>
              <span className="tabular-nums">{formatPrice(category.amount)}</span>
            </div>
            <div
              className="h-2 rounded-r-[4px] bg-primary-container"
              style={{ width: `${highest ? (category.amount / highest) * 100 : 0}%`, minWidth: 2 }}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
