import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import { useShop } from '../shop/ShopContext'

type PaymentResult = {
  tx_ref: string
  status: 'pending' | 'paid' | 'failed'
  amount: number
  orders: {
    order_number: string
    seller: { id: number; name: string }
    total: number
  }[]
}

// Chapa can take a few seconds to confirm, so a pending payment is checked
// again every 3 seconds, for up to a minute.
const CHECK_EVERY_MS = 3000
const MAX_CHECKS = 20

// Chapa sends the buyer back here after paying. Laravel asks Chapa
// for the real result; this page only shows it.
export default function CheckoutReturnPage() {
  const { t } = useTranslation()
  const { refreshCart } = useShop()
  const [params] = useSearchParams()
  const txRef = params.get('tx_ref')
  const [payment, setPayment] = useState<PaymentResult | null>(null)
  const [error, setError] = useState('')
  const [gaveUp, setGaveUp] = useState(false)

  useEffect(() => {
    if (!txRef) {
      return
    }

    let checks = 0
    let timer: number | undefined
    let stopped = false

    function check() {
      checks++

      api
        .get(`/payments/${encodeURIComponent(txRef!)}`)
        .then((response) => {
          if (stopped) return
          const result: PaymentResult = response.data.data
          setPayment(result)

          if (result.status === 'paid') {
            // The bought items left the cart, so the number on the cart icon changes.
            refreshCart()
          } else if (result.status === 'pending') {
            if (checks < MAX_CHECKS) {
              timer = window.setTimeout(check, CHECK_EVERY_MS)
            } else {
              setGaveUp(true)
            }
          }
        })
        .catch((failure) => {
          if (!stopped) setError(errorMessage(failure))
        })
    }

    check()

    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [txRef, refreshCart])

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[640px] mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('checkout.eyebrow')}
        </span>

        {(!txRef || error) && (
          <>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-md">
              {t('checkout.unknownTitle')}
            </h1>
            <p className="font-body-md text-body-md text-error mb-space-lg">{error || t('checkout.unknownText')}</p>
            <Link to="/cart" className="font-label-md text-label-md text-on-surface underline underline-offset-4">
              {t('checkout.backToCart')}
            </Link>
          </>
        )}

        {txRef && !error && (!payment || payment.status === 'pending') && (
          <>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-md">
              {gaveUp ? t('checkout.slowTitle') : t('checkout.checkingTitle')}
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
              {gaveUp ? t('checkout.slowText') : t('checkout.checkingText')}
            </p>
            {gaveUp && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="font-label-md text-label-md text-on-surface underline underline-offset-4"
              >
                {t('checkout.checkAgain')}
              </button>
            )}
          </>
        )}

        {payment?.status === 'paid' && (
          <>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-xs">
              {t('checkout.paidTitle')}
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
              {t('checkout.paidText', { amount: formatPrice(payment.amount) })}
            </p>

            <div className="bg-surface-container-lowest border border-surface-variant rounded-lg mb-space-lg">
              {payment.orders.map((order) => (
                <div
                  key={order.order_number}
                  className="flex justify-between gap-space-md px-space-md py-space-md border-b border-surface-variant last:border-b-0"
                >
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{order.order_number}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {t('cart.soldBy', { name: order.seller.name })}
                    </p>
                  </div>
                  <p className="font-label-md text-label-md text-on-surface whitespace-nowrap">
                    {formatPrice(order.total)} {t('common.currency')}
                  </p>
                </div>
              ))}
            </div>

            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-lg">{t('checkout.nextSteps')}</p>
            <Link
              to="/orders"
              className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              {t('checkout.seeOrders')}
            </Link>
          </>
        )}

        {payment?.status === 'failed' && (
          <>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-xs">
              {t('checkout.failedTitle')}
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">{t('checkout.failedText')}</p>
            <Link
              to="/cart"
              className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              {t('checkout.backToCart')}
            </Link>
          </>
        )}
      </div>
    </section>
  )
}
