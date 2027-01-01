import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import OrderActions from '../components/OrderActions'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Order } from '../types'

// Orders the customer placed (Buying) and orders other people placed with them (Selling).
export default function OrdersPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('as') === 'selling' ? 'selling' : 'buying'

  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState('')

  // The order number of an in-person order the buyer just placed from the cart.
  const placed: string | undefined = location.state?.placed

  useEffect(() => {
    api
      .get('/orders', { params: { as: tab } })
      .then((response) => setOrders(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [tab])

  // Puts the changed order back in its place in the list.
  function handleChange(updated: Order) {
    setOrders((current) => current?.map((order) => (order.id === updated.id ? updated : order)) ?? null)
  }

  function showTab(name: 'buying' | 'selling') {
    setOrders(null)
    setParams(name === 'selling' ? { as: 'selling' } : {})
  }

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1000px] mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('orders.eyebrow')}
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-lg">
          {t('orders.title')}
        </h1>

        {placed && tab === 'buying' && (
          <p className="bg-surface-container-low rounded-lg p-space-md font-body-md text-body-md text-on-surface mb-space-lg">
            {t('orders.placed', { number: placed })}
          </p>
        )}

        <div className="flex gap-space-md border-b border-surface-variant mb-space-lg">
          {(['buying', 'selling'] as const).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => showTab(name)}
              className={`pb-space-sm font-label-md text-label-md border-b-2 -mb-px transition-colors ${
                tab === name
                  ? 'border-primary-container text-on-surface'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t(`orders.tabs.${name}`)}
            </button>
          ))}
        </div>

        {error && <p className="font-body-md text-body-md text-error">{error}</p>}
        {!orders && !error && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

        {orders?.length === 0 && (
          <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
            <p className="font-body-md text-body-md text-on-surface-variant mb-space-md">{t(`orders.empty.${tab}`)}</p>
            {tab === 'buying' && (
              <Link
                to="/explore"
                className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
              >
                {t('common.exploreListings')}
              </Link>
            )}
          </div>
        )}

        <div className="flex flex-col gap-space-md">
          {orders?.map((order) => (
            <OrderCard key={order.id} order={order} selling={tab === 'selling'} onChange={handleChange} />
          ))}
        </div>
      </div>
    </section>
  )
}

type CardProps = {
  order: Order
  selling: boolean
  onChange: (order: Order) => void
}

function OrderCard({ order, selling, onChange }: CardProps) {
  const { t } = useTranslation()
  const paidOnline = order.payment_method === 'online'
  const cancelled = order.status === 'cancelled'

  return (
    <div className="bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden">
      <div className="px-space-md py-space-sm border-b border-surface-variant flex flex-wrap items-center justify-between gap-space-sm">
        <div>
          <span className="font-label-md text-label-md text-on-surface">{order.order_number}</span>
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            {' · '}
            {formatDate(order.created_at)}
            {' · '}
            {selling ? t('orders.boughtBy', { name: order.buyer.name }) : t('cart.soldBy', { name: order.seller.name })}
          </span>
        </div>

        {order.status === 'completed' && (
          <span className="ml-auto font-label-caps text-label-caps uppercase tracking-wider px-space-sm py-1 rounded border border-primary-container/40 text-primary-container">
            {t('orders.completed')}
          </span>
        )}

        {/* A sale the seller undid stays in the list, so nobody wonders where it went. */}
        {cancelled && (
          <span className="font-label-caps text-label-caps uppercase tracking-wider px-space-sm py-1 rounded border border-error/40 text-error">
            {t('orders.cancelled')}
          </span>
        )}

        {/* Paid online is shown in the brand green, pay in person in a quiet grey. */}
        {!cancelled && (
          <span
            className={`inline-flex items-center gap-1 font-label-caps text-label-caps uppercase tracking-wider px-space-sm py-1 rounded ${
              paidOnline ? 'bg-primary-container text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">{paidOnline ? 'verified' : 'handshake'}</span>
            {paidOnline ? t('orders.paidOnline') : t('orders.payInPerson')}
          </span>
        )}
      </div>

      <div className="px-space-md py-space-sm">
        {order.items.map((item) => (
          <div key={item.listing_id} className="flex justify-between gap-space-md py-1 font-body-md text-body-md text-on-surface">
            <span>
              {item.quantity > 1 ? `${item.quantity} x ` : ''}
              {item.title}
            </span>
            <span className="whitespace-nowrap">
              {formatPrice(item.price * item.quantity)} {t('common.currency')}
            </span>
          </div>
        ))}

        {order.buyer_note && (
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
            {t('orders.note')}: {order.buyer_note}
          </p>
        )}
      </div>

      <div className="px-space-md py-space-sm bg-surface-container-low flex flex-col gap-1">
        <div className="flex justify-between font-label-md text-label-md text-on-surface">
          <span>{t('orders.total')}</span>
          <span>
            {formatPrice(order.total)} {t('common.currency')}
          </span>
        </div>

        {/* The seller sees Reloop's 1% and what reaches their account. */}
        {selling && paidOnline && (
          <>
            <div className="flex justify-between font-body-sm text-body-sm text-on-surface-variant">
              <span>{t('orders.commission')}</span>
              <span>
                - {formatPrice(order.commission)} {t('common.currency')}
              </span>
            </div>
            <div className="flex justify-between font-label-md text-label-md text-primary-container">
              <span>{t('orders.youReceive')}</span>
              <span>
                {formatPrice(order.seller_receives)} {t('common.currency')}
              </span>
            </div>
          </>
        )}
      </div>

      <OrderActions order={order} selling={selling} onChange={onChange} />
    </div>
  )
}
