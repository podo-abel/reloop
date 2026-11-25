import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Listing } from '../types'

type CartGroup = {
  seller: { id: number; name: string }
  items: Listing[]
  subtotal: number
}

type Cart = {
  groups: CartGroup[]
  item_count: number
  total: number
}

// The cart is split by seller, because checkout makes one order per seller.
export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/cart')
      .then((response) => setCart(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1000px] mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          Your cart
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-lg">
          Cart
        </h1>

        {error && <p className="font-body-md text-body-md text-error">{error}</p>}
        {!cart && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

        {cart && cart.item_count === 0 && (
          <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">
              Your cart is empty
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
              Find something you like and it will wait for you here.
            </p>
            <Link
              to="/explore"
              className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              Explore listings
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
                    Sold by {group.seller.name}
                  </span>
                  <span className="font-label-md text-label-md text-on-surface">
                    Subtotal {formatPrice(group.subtotal)} ETB
                  </span>
                </div>

                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-space-md px-space-md py-space-md border-b border-surface-variant last:border-b-0"
                  >
                    <div className="w-20 h-20 rounded bg-surface-container-low overflow-hidden shrink-0 flex items-center justify-center">
                      {item.cover_image_url ? (
                        <img src={item.cover_image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="material-symbols-outlined text-outline">image</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-body-md text-body-md text-on-surface">{item.title}</p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {item.condition_label} · {item.city}
                      </p>
                    </div>
                    <p className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                      {formatPrice(item.price)} <span className="font-label-md text-label-md font-normal">ETB</span>
                    </p>
                  </div>
                ))}
              </div>
            ))}

            <div className="flex items-center justify-between bg-surface-container-low rounded-lg p-space-lg">
              <div>
                <span className="font-label-caps text-label-caps text-outline uppercase block">
                  Total for {cart.item_count} {cart.item_count === 1 ? 'item' : 'items'}
                </span>
                <span className="font-headline-md text-headline-md text-on-surface font-light">
                  {formatPrice(cart.total)} ETB
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-xs text-right">
                Checkout is not built yet. It is planned with order management.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
