import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import { useShop } from '../shop/ShopContext'
import type { CartLine } from '../types'

type CartGroup = {
  // Sellers who added payout details can be paid online. Others only in person.
  seller: { id: number; name: string; accepts_online_payment: boolean }
  items: CartLine[]
  subtotal: number
}

type Cart = {
  groups: CartGroup[]
  item_count: number
  total: number
}

// The cart is split by seller, because checkout makes one order per seller.
export default function CartPage() {
  const { t, i18n } = useTranslation()
  const { setCartQuantity, removeFromCart, refreshCart } = useShop()
  const navigate = useNavigate()
  const [cart, setCart] = useState<Cart | null>(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  // The seller whose checkout is being sent, so only their buttons wait.
  const [checkoutSellerId, setCheckoutSellerId] = useState<number | null>(null)

  function loadCart() {
    return api
      .get('/cart')
      .then((response) => setCart(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }

  // Category names inside the cart are translated by Laravel, so load again on a language change.
  useEffect(() => {
    loadCart()
  }, [i18n.language])

  // Change or remove a line, then load the cart again so the totals are right.
  async function changeLine(listingId: number, action: () => Promise<void>) {
    setBusyId(listingId)
    setError('')

    try {
      await action()
      await loadCart()
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusyId(null)
    }
  }

  // Checkout is one seller at a time, because each payment goes straight to one seller.
  // Online, the buyer pays on Chapa's page and Chapa sends them back to /checkout/return.
  async function checkout(group: CartGroup, method: 'online' | 'in_person') {
    if (method === 'in_person' && !window.confirm(t('cart.confirmInPerson', { name: group.seller.name }))) {
      return
    }

    setCheckoutSellerId(group.seller.id)
    setError('')

    try {
      const response = await api.post('/checkout', { seller_id: group.seller.id, payment_method: method })

      if (method === 'online') {
        window.location.assign(response.data.data.checkout_url)
        return
      }

      refreshCart()
      navigate('/orders', { state: { placed: response.data.data.order_number } })
    } catch (failure) {
      setError(errorMessage(failure))
      setCheckoutSellerId(null)
      await loadCart()
    }
  }

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1000px] mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('cart.eyebrow')}
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-lg">
          {t('cart.title')}
        </h1>

        {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
        {!cart && !error && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

        {cart && cart.item_count === 0 && (
          <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">
              {t('cart.emptyTitle')}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
              {t('cart.emptyText')}
            </p>
            <Link
              to="/explore"
              className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              {t('common.exploreListings')}
            </Link>
          </div>
        )}

        {cart && cart.item_count > 0 && (
          <div className="flex flex-col gap-space-lg">
            {cart.groups.map((group) => (
              <div
                key={group.seller.id}
                className="bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden"
              >
                <div className="px-space-md py-space-sm border-b border-surface-variant flex justify-between">
                  <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider">
                    {t('cart.soldBy', { name: group.seller.name })}
                  </span>
                  <span className="font-label-md text-label-md text-on-surface">
                    {t('cart.subtotal', { amount: formatPrice(group.subtotal) })}
                  </span>
                </div>

                {group.items.map(({ listing, quantity }) => {
                  const busy = busyId === listing.id

                  return (
                    <div
                      key={listing.id}
                      className="flex items-center gap-space-md px-space-md py-space-md border-b border-surface-variant last:border-b-0"
                    >
                      <div className="w-20 h-20 rounded bg-surface-container-low overflow-hidden shrink-0 flex items-center justify-center">
                        {listing.cover_image_url ? (
                          <img src={listing.cover_image_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-outline">image</span>
                        )}
                      </div>

                      <div className="flex-1">
                        <p className="font-body-md text-body-md text-on-surface">{listing.title}</p>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          {t(`conditions.${listing.condition}`)} · {listing.city}
                        </p>

                        {/* Only items with several units can change amount. */}
                        {listing.quantity > 1 && (
                          <div className="mt-space-sm flex items-center gap-space-sm">
                            <div className="inline-flex items-center border border-surface-variant rounded">
                              <button
                                type="button"
                                onClick={() => changeLine(listing.id, () => setCartQuantity(listing.id, quantity - 1))}
                                disabled={busy || quantity <= 1}
                                aria-label={t('cart.oneLess')}
                                className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                              >
                                <span className="material-symbols-outlined text-[18px]">remove</span>
                              </button>
                              <span className="w-8 text-center font-label-md text-label-md text-on-surface">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => changeLine(listing.id, () => setCartQuantity(listing.id, quantity + 1))}
                                disabled={busy || quantity >= listing.quantity}
                                aria-label={t('cart.oneMore')}
                                className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                              >
                                <span className="material-symbols-outlined text-[18px]">add</span>
                              </button>
                            </div>
                            <span className="font-body-sm text-body-sm text-outline">
                              {t('cart.available', { count: listing.quantity })}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                          {formatPrice(listing.price * quantity)}{' '}
                          <span className="font-label-md text-label-md font-normal">{t('common.currency')}</span>
                        </p>
                        {quantity > 1 && (
                          <p className="font-body-sm text-body-sm text-outline">
                            {t('cart.each', { count: quantity, price: formatPrice(listing.price) })}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => changeLine(listing.id, () => removeFromCart(listing.id))}
                          disabled={busy}
                          className="font-label-md text-label-md text-on-surface-variant underline underline-offset-4 decoration-outline-variant hover:text-error disabled:opacity-60"
                        >
                          {t('cart.remove')}
                        </button>
                      </div>
                    </div>
                  )
                })}

                {/* Checkout for this seller only. */}
                <div className="px-space-md py-space-md bg-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-space-md">
                  <div className="font-body-sm text-body-sm text-on-surface-variant max-w-sm">
                    <p>{group.seller.accepts_online_payment ? t('cart.onlineNote') : t('cart.inPersonOnly')}</p>

                    {/* Chapa adds its fee on its own page, so tell the buyer before they go there. */}
                    {group.seller.accepts_online_payment && (
                      <p className="mt-space-xs text-on-surface">{t('cart.feeNote')}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-space-sm">
                    <button
                      type="button"
                      onClick={() => checkout(group, 'in_person')}
                      disabled={checkoutSellerId !== null || busyId !== null}
                      className="inline-flex items-center gap-2 border border-outline-variant text-on-surface font-label-md text-label-md px-space-md py-3 rounded hover:border-on-surface transition-colors disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]">handshake</span>
                      {t('cart.payInPerson')}
                    </button>

                    {group.seller.accepts_online_payment && (
                      <button
                        type="button"
                        onClick={() => checkout(group, 'online')}
                        disabled={checkoutSellerId !== null || busyId !== null}
                        className="inline-flex items-center gap-2 bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-[18px]">lock</span>
                        {checkoutSellerId === group.seller.id
                          ? t('cart.paying')
                          : t('cart.payOnline', { amount: formatPrice(group.subtotal) })}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between bg-surface-container-low rounded-lg p-space-lg">
              <div>
                <span className="font-label-caps text-label-caps text-outline uppercase block">
                  {t('cart.total', { count: cart.item_count })}
                </span>
                <span className="font-headline-md text-headline-md text-on-surface font-light">
                  {formatPrice(cart.total)} {t('common.currency')}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-xs text-right">
                {t('cart.payNote')}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
