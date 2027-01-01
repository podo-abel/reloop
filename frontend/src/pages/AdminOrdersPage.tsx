import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pager from '../components/Pager'
import RatingText from '../components/RatingText'
import WideTable from '../components/WideTable'
import { adminNav } from '../components/adminNav'
import { orderStatusLabels } from '../lib/adminLabels'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { AdminOrder, Paginated } from '../types'

const fieldClass =
  'bg-surface-container-lowest border border-surface-variant rounded px-space-sm py-space-sm font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container'

function paymentLabel(order: AdminOrder): string {
  if (!order.payment) {
    return 'In person'
  }

  return { pending: 'Online, not paid yet', paid: 'Online, paid', failed: 'Online, not paid' }[order.payment.status]
}

// Every order on Reloop. The admin only looks: the buyer and seller change their own orders.
export default function AdminOrdersPage() {
  const [result, setResult] = useState<Paginated<AdminOrder> | null>(null)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState<AdminOrder | null>(null)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [payment, setPayment] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    // An older, slower answer must not replace a newer one.
    let outdated = false

    api
      .get('/admin/orders', {
        params: { q: search || undefined, status: status || undefined, payment: payment || undefined, page },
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
  }, [search, status, payment, page])

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <PageHeader
        eyebrow="Admin dashboard"
        title="Orders"
        intro="Every order on Reloop, with online orders that were never paid. You can look at them here, but only the buyer and seller can change them."
      />

      <div className="flex flex-wrap gap-space-sm mb-space-md">
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search number, person or item"
          aria-label="Search number, person or item"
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
          {Object.entries(orderStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={payment}
          onChange={(event) => {
            setPayment(event.target.value)
            setPage(1)
          }}
          aria-label="Payment"
          className={fieldClass}
        >
          <option value="">Any payment</option>
          <option value="online">Online</option>
          <option value="in_person">In person</option>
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
                  <th className="px-space-md py-space-sm font-semibold">Order</th>
                  <th className="px-space-md py-space-sm font-semibold">Buyer</th>
                  <th className="px-space-md py-space-sm font-semibold">Seller</th>
                  <th className="px-space-md py-space-sm font-semibold text-right">Total (ETB)</th>
                  <th className="px-space-md py-space-sm font-semibold">Payment</th>
                  <th className="px-space-md py-space-sm font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm text-on-surface">
                {result.data.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-space-md py-space-lg text-center text-on-surface-variant">
                      No orders match these filters.
                    </td>
                  </tr>
                )}
                {result.data.map((order) => (
                  <tr key={order.id} className="border-b border-surface-variant last:border-b-0">
                    <td className="px-space-md py-space-sm whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setOpened(order)}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {order.order_number}
                      </button>
                      <span className="block text-on-surface-variant">{formatDate(order.created_at)}</span>
                    </td>
                    <td className="px-space-md py-space-sm">{order.buyer.name}</td>
                    <td className="px-space-md py-space-sm">{order.seller.name}</td>
                    <td className="px-space-md py-space-sm text-right whitespace-nowrap">{formatPrice(order.total)}</td>
                    <td className="px-space-md py-space-sm text-on-surface-variant">{paymentLabel(order)}</td>
                    <td className={`px-space-md py-space-sm ${order.status === 'cancelled' ? 'text-error' : ''}`}>
                      {orderStatusLabels[order.status] ?? order.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </WideTable>

          <Pager page={page} lastPage={result.meta.last_page} onChange={setPage} />
        </div>
      )}

      {opened && (
        <Modal title={opened.order_number} onClose={() => setOpened(null)}>
          <OrderDetails order={opened} />
        </Modal>
      )}
    </DashboardLayout>
  )
}

function OrderDetails({ order }: { order: AdminOrder }) {
  return (
    <div className="space-y-space-md font-body-sm text-body-sm text-on-surface max-h-[65vh] overflow-y-auto">
      <ul className="space-y-space-xs">
        {order.items.map((item) => (
          <li key={item.listing_id} className="flex justify-between gap-space-md">
            <Link to={`/admin/products/${item.listing_id}`} className="underline underline-offset-4">
              {item.quantity} x {item.title}
            </Link>
            <span className="whitespace-nowrap">{formatPrice(item.price * item.quantity)} ETB</span>
          </li>
        ))}
        <li className="flex justify-between border-t border-surface-variant pt-space-xs font-semibold">
          <span>Total</span>
          <span>{formatPrice(order.total)} ETB</span>
        </li>
      </ul>

      <dl className="space-y-space-xs">
        <Line label="Status" value={orderStatusLabels[order.status] ?? order.status} />
        <Line label="Buyer" value={order.buyer.name} />
        <Line label="Seller" value={order.seller.name} />
        <Line label="Ordered" value={formatDate(order.created_at)} />
        <Line label="Payment" value={paymentLabel(order)} />
        {order.sold_at && <Line label="Marked as sold" value={formatDate(order.sold_at)} />}
        {order.payment && <Line label="Payment reference" value={order.payment.reference} />}
        {order.payment?.method && <Line label="Paid with" value={order.payment.method} />}
        {order.payment?.status === 'paid' && (
          <>
            <Line label="Paid on" value={formatDate(order.payment.paid_at)} />
            <Line label="Reloop commission" value={`${formatPrice(order.payment.commission)} ETB`} />
          </>
        )}
        {order.cancellation_reason && <Line label="Why cancelled" value={order.cancellation_reason} />}
        {order.buyer_note && <Line label="Buyer's note" value={order.buyer_note} />}
      </dl>

      {order.rating && (
        <div className="border-t border-surface-variant pt-space-md">
          <RatingText rating={order.rating} />
        </div>
      )}
    </div>
  )
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-space-md">
      <dt className="text-on-surface-variant whitespace-nowrap">{label}</dt>
      <dd className="text-right break-words min-w-0">{value}</dd>
    </div>
  )
}
