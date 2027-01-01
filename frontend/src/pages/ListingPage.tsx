import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { cartButtonLabel } from '../components/ProductCard'
import ReportListingModal from '../components/ReportListingModal'
import SellerRating from '../components/SellerRating'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import { useShop } from '../shop/ShopContext'
import type { Listing } from '../types'

// The full page for one item: photo gallery, details, seller and the buy buttons.
export default function ListingPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams()
  const { user, loading: checkingSignIn } = useAuth()
  const { cartQuantities, savedIds, addToCart, toggleSaved } = useShop()
  const navigate = useNavigate()
  const location = useLocation()

  const [listing, setListing] = useState<Listing | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [shownPhoto, setShownPhoto] = useState(0)
  const [busy, setBusy] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reported, setReported] = useState(false)

  // Load again on a language change, because the category name comes translated from Laravel.
  useEffect(() => {
    api
      .get(`/listings/${id}`)
      .then((response) => setListing(response.data.data))
      .catch((failure) => {
        if (failure.response?.status === 404) {
          setNotFound(true)
        } else {
          setError(errorMessage(failure))
        }
      })
  }, [id, i18n.language])

  // Start fresh when moving to another listing.
  useEffect(() => {
    setShownPhoto(0)
    setReported(false)
  }, [id])

  if (notFound) {
    return (
      <section className="w-full px-margin md:px-margin-desktop py-space-xl">
        <div className="max-w-xl mx-auto text-center py-space-xl">
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-sm">
            {t('listing.notFoundTitle')}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">{t('listing.notFoundText')}</p>
          <Link
            to="/explore"
            className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
          >
            {t('common.exploreListings')}
          </Link>
        </div>
      </section>
    )
  }

  if (!listing) {
    return (
      <section className="w-full px-margin md:px-margin-desktop py-space-xl">
        <p className={`max-w-[1400px] mx-auto font-body-md text-body-md ${error ? 'text-error' : 'text-on-surface-variant'}`}>
          {error || t('common.loading')}
        </p>
      </section>
    )
  }

  const photos = listing.images ?? []
  const isSaved = savedIds.includes(listing.id)
  const inCart = cartQuantities[listing.id] ?? 0
  const allInCart = inCart >= listing.quantity
  const isOwnListing = user?.id === listing.seller_id

  // Staff accounts are for work only, and nobody buys their own listing.
  // Wait until we know who is signed in. Otherwise a signed-in customer on a slow
  // connection could click while they still look like a visitor, and be sent to sign in.
  const canShop = !checkingSignIn && (!user || (user.role === 'customer' && !isOwnListing))

  // Opens the chat with the seller about this item. If there already is one, Laravel returns it.
  async function openChat(listingId: number) {
    const response = await api.post(`/listings/${listingId}/conversations`)
    navigate(`/messages/${response.data.data.id}`)
  }

  async function handleClick(action: (listingId: number) => Promise<void>) {
    if (!user) {
      navigate('/sign-in', { state: { from: location.pathname } })
      return
    }

    // Buying and saving need a phone number. Google sign-ups add it first.
    if (!user.phone) {
      navigate('/complete-profile', { state: { from: location.pathname + location.search } })
      return
    }

    setBusy(true)

    try {
      await action(listing!.id)
    } catch (failure) {
      window.alert(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1400px] mx-auto">
        {/* Where this item sits: Explore > Electronics > Phones */}
        <nav className="flex flex-wrap items-center gap-1 font-label-md text-label-md text-on-surface-variant mb-space-lg">
          <Link to="/explore" className="hover:text-on-surface">
            {t('nav.explore')}
          </Link>
          {listing.category?.parent && (
            <>
              <span className="material-symbols-outlined text-[16px] text-outline">chevron_right</span>
              <Link to={`/explore?category=${listing.category.parent.slug}`} className="hover:text-on-surface">
                {listing.category.parent.name}
              </Link>
            </>
          )}
          {listing.category && (
            <>
              <span className="material-symbols-outlined text-[16px] text-outline">chevron_right</span>
              <Link to={`/explore?category=${listing.category.slug}`} className="hover:text-on-surface">
                {listing.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl">
          {/* Photo gallery: one big photo, with small ones below to switch between them. */}
          <div className="lg:col-span-7">
            <div className="aspect-[4/3] bg-surface-container-low rounded-lg overflow-hidden flex items-center justify-center">
              {photos.length > 0 ? (
                <img
                  src={photos[shownPhoto].url}
                  alt={t('listing.photoOf', { title: listing.title, current: shownPhoto + 1, total: photos.length })}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="material-symbols-outlined text-outline text-[64px]">image</span>
              )}
            </div>

            {photos.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-space-sm mt-space-sm">
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setShownPhoto(index)}
                    aria-label={t('listing.showPhoto', { number: index + 1 })}
                    aria-current={index === shownPhoto}
                    className={`aspect-square rounded overflow-hidden border-2 transition-colors ${
                      index === shownPhoto ? 'border-primary-container' : 'border-transparent hover:border-outline-variant'
                    }`}
                  >
                    <img src={photo.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-space-lg">
            <div>
              <span className="font-label-caps text-label-caps text-primary-container tracking-wider uppercase font-semibold">
                {t('card.reviewed')}
              </span>
              <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mt-space-xs">
                {listing.title}
              </h1>
            </div>

            <div className="flex items-baseline flex-wrap gap-x-space-md gap-y-1">
              <span className="font-headline-md text-headline-md text-on-surface font-semibold tracking-tight">
                {formatPrice(listing.price)}{' '}
                <span className="font-label-md text-label-md font-normal text-on-surface-variant">{t('common.currency')}</span>
              </span>
              <span className="font-label-md text-label-md text-on-surface-variant">
                {listing.negotiable ? t('listing.negotiable') : t('listing.fixedPrice')}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-space-md border-y border-surface-variant py-space-md">
              <Detail label={t('listing.condition')} value={t(`conditions.${listing.condition}`)} />
              <Detail label={t('listing.available')} value={t('card.available', { count: listing.quantity })} />
              <Detail
                label={t('listing.location')}
                value={listing.area ? `${listing.area}, ${t(`cities.${listing.city}`)}` : t(`cities.${listing.city}`)}
              />
              <Detail label={t('listing.listed')} value={formatDate(listing.published_at)} />
            </dl>

            {canShop && (
              <div className="flex gap-space-sm">
                <button
                  type="button"
                  onClick={() => handleClick(addToCart)}
                  disabled={busy || allInCart}
                  className="flex-1 inline-flex items-center justify-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60 disabled:hover:bg-primary-container"
                >
                  <span className="material-symbols-outlined text-[20px]">{allInCart ? 'check' : 'add_shopping_cart'}</span>
                  {cartButtonLabel(t, inCart, listing.quantity)}
                </button>
                <button
                  type="button"
                  onClick={() => handleClick(toggleSaved)}
                  disabled={busy}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? t('card.unsave') : t('card.save')}
                  title={isSaved ? t('card.unsave') : t('card.save')}
                  className="w-12 flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-error hover:border-error transition-colors disabled:opacity-60"
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${isSaved ? 'text-error' : ''}`}
                    style={isSaved ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    favorite
                  </span>
                </button>
              </div>
            )}

            {canShop && (
              <div>
                <button
                  type="button"
                  onClick={() => handleClick(openChat)}
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-space-xs border border-outline-variant text-on-surface font-label-md text-label-md px-space-lg py-3 rounded hover:border-primary-container hover:text-primary-container transition-colors disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[20px]">chat</span>
                  {t('listing.chatWithSeller')}
                </button>
                <p className="font-body-sm text-body-sm text-outline mt-space-xs">{t('listing.chatHint')}</p>
              </div>
            )}

            {isOwnListing && (
              <p className="font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low rounded p-space-md">
                {t('listing.yourListing')}
              </p>
            )}

            {listing.seller && (
              <div className="flex items-center gap-space-md bg-surface-container-low rounded-lg p-space-md">
                <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-headline-sm text-headline-sm">
                  {listing.seller.name.charAt(0)}
                </div>
                <div>
                  <span className="font-label-caps text-label-caps text-outline uppercase block">{t('listing.seller')}</span>
                  <Link
                    to={`/sellers/${listing.seller.id}`}
                    className="font-body-md text-body-md text-on-surface block hover:underline"
                  >
                    {listing.seller.name}
                  </Link>
                  <span className="block font-body-sm text-body-sm text-on-surface-variant">
                    {listing.seller.rating ? <SellerRating rating={listing.seller.rating} /> : t('rating.newSeller')}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {t('listing.memberSince', { date: formatDate(listing.seller.member_since) })}
                  </span>
                </div>
              </div>
            )}

            <div>
              <h2 className="font-label-caps text-label-caps text-outline uppercase mb-space-xs">{t('listing.description')}</h2>
              {/* Keep the seller's own line breaks. */}
              <p className="font-body-md text-body-md text-on-surface whitespace-pre-line">{listing.description}</p>
            </div>

            {/* Same people who can buy: visitors (sent to sign in) and customers who are not the seller. */}
            {canShop && (
              <div className="border-t border-surface-variant pt-space-md">
                {reported ? (
                  <p className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px]">flag</span>
                    {t('listing.reported')}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleClick(async () => setReporting(true))}
                    disabled={busy}
                    className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant hover:text-error transition-colors disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]">flag</span>
                    {t('listing.report')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {reporting && (
        <ReportListingModal
          listingId={listing.id}
          onClose={() => setReporting(false)}
          onReported={() => setReported(true)}
        />
      )}
    </section>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-label-caps text-label-caps text-outline uppercase">{label}</dt>
      <dd className="font-body-md text-body-md text-on-surface">{value}</dd>
    </div>
  )
}
