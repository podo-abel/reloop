import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import { useShop } from '../shop/ShopContext'
import type { Listing } from '../types'

// Product card from the "Fresh Finds" section of the approved homepage,
// with a heart (save for later) and a cart button.
export default function ProductCard({ listing }: { listing: Listing }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { cartQuantities, savedIds, addToCart, toggleSaved } = useShop()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)

  const isSaved = savedIds.includes(listing.id)
  const inCart = cartQuantities[listing.id] ?? 0
  const allInCart = inCart >= listing.quantity

  // Staff accounts are for work only, and nobody buys their own listing.
  const canShop = !user || (user.role === 'customer' && user.id !== listing.seller_id)

  async function handleClick(action: (listingId: number) => Promise<void>) {
    // Visitors sign in first, then come back to this page.
    if (!user) {
      navigate('/sign-in', { state: { from: location.pathname + location.search } })
      return
    }

    // Buying and saving need a phone number. Google sign-ups add it first.
    if (!user.phone) {
      navigate('/complete-profile', { state: { from: location.pathname + location.search } })
      return
    }

    setBusy(true)

    try {
      await action(listing.id)
    } catch (failure) {
      window.alert(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="group bg-surface-container-lowest rounded-lg p-space-md flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow duration-300">
      <div>
        <div className="relative w-full aspect-[4/3] bg-surface-container-low rounded overflow-hidden mb-space-md p-space-sm flex items-center justify-center">
          <Link to={`/listings/${listing.id}`} tabIndex={-1} className="w-full h-full flex items-center justify-center">
            {listing.cover_image_url ? (
              <img
                className="w-full h-full object-cover rounded transition-transform duration-500 ease-out group-hover:scale-105"
                src={listing.cover_image_url}
                alt={listing.title}
              />
            ) : (
              <span className="material-symbols-outlined text-outline text-[40px]">image</span>
            )}
          </Link>

          {/* Every public listing has been reviewed by a Reloop worker before going live. */}
          <div className="absolute top-space-md left-space-md bg-surface-container-lowest/95 backdrop-blur-sm px-space-sm py-1 rounded shadow-sm">
            <span className="font-label-caps text-label-caps text-primary-container tracking-wider uppercase font-semibold">
              {t('card.reviewed')}
            </span>
          </div>

          {canShop && (
            <button
              type="button"
              onClick={() => handleClick(toggleSaved)}
              disabled={busy}
              aria-pressed={isSaved}
              aria-label={isSaved ? t('card.unsave') : t('card.save')}
              title={isSaved ? t('card.unsave') : t('card.save')}
              className="absolute top-space-md right-space-md w-9 h-9 flex items-center justify-center rounded-full bg-surface-container-lowest/95 backdrop-blur-sm shadow-sm text-on-surface-variant hover:text-error transition-colors disabled:opacity-60"
            >
              <span
                className={`material-symbols-outlined text-[20px] ${isSaved ? 'text-error' : ''}`}
                style={isSaved ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                favorite
              </span>
            </button>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider">
              {listing.category?.name}
            </span>
            <span className="font-label-caps text-label-caps text-secondary font-medium">
              {t(`conditions.${listing.condition}`)}
            </span>
          </div>
          <h3 className="font-headline-sm text-headline-sm text-on-surface font-normal group-hover:text-primary transition-colors">
            <Link to={`/listings/${listing.id}`}>{listing.title}</Link>
          </h3>
          {listing.quantity > 1 && (
            <p className="font-body-sm text-body-sm text-on-surface-variant">{t('card.available', { count: listing.quantity })}</p>
          )}
        </div>
      </div>

      <div className="mt-space-lg pt-space-sm flex items-center justify-between">
        <div>
          <span className="font-label-caps text-label-caps text-outline uppercase block">{t('card.price')}</span>
          <span className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
            {formatPrice(listing.price)}{' '}
            <span className="font-label-md text-label-md font-normal text-on-surface-variant">{t('common.currency')}</span>
          </span>
        </div>
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-1 text-on-surface-variant font-body-sm text-body-sm">
            <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
            <span>{listing.area ?? listing.city}</span>
          </div>

          {canShop && (
            <button
              type="button"
              onClick={() => handleClick(addToCart)}
              disabled={busy || allInCart}
              aria-label={cartButtonLabel(t, inCart, listing.quantity)}
              title={cartButtonLabel(t, inCart, listing.quantity)}
              className={`relative w-9 h-9 flex items-center justify-center rounded border transition-colors ${
                inCart > 0
                  ? 'bg-primary-container border-primary-container text-on-primary'
                  : 'border-surface-variant text-on-surface-variant hover:text-primary-container hover:border-primary-container'
              } ${allInCart ? 'cursor-default' : inCart > 0 ? 'hover:bg-primary' : ''} ${busy ? 'opacity-60' : ''}`}
            >
              <span className="material-symbols-outlined text-[20px]">{allInCart ? 'check' : 'add_shopping_cart'}</span>

              {/* For items with several units, show how many are already in the cart. */}
              {inCart > 0 && listing.quantity > 1 && (
                <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-surface-container-lowest border border-primary-container text-primary-container text-[11px] font-semibold leading-none">
                  {inCart}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

// The words on the cart button, for screen readers and the mouse-over tip.
export function cartButtonLabel(t: TFunction, inCart: number, available: number): string {
  if (inCart === 0) {
    return t('card.addToCart')
  }

  if (inCart >= available) {
    return available === 1 ? t('card.inCart') : t('card.allInCart', { count: available })
  }

  return t('card.someInCart', { inCart, count: available })
}
