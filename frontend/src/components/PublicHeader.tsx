import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { api } from '../lib/api'
import type { Category } from '../types'
import Avatar from './Avatar'
import PhoneMenu from './PhoneMenu'
import ThemeToggle from './ThemeToggle'
import LanguageSwitcher from './LanguageSwitcher'
import { useShop } from '../shop/ShopContext'

// The top bar from the approved homepage. Markup and classes match design/homepage.html.
export default function PublicHeader() {
  const { t, i18n } = useTranslation()
  const { user, signOut } = useAuth()
  const { unreadMessages } = useShop()
  const navigate = useNavigate()
  const location = useLocation()

  // Staff accounts are for work only, so they do not sell or buy.
  const canShop = !user || user.role === 'customer'

  const [search, setSearch] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategories, setShowCategories] = useState(false)
  const categoriesMenu = useRef<HTMLDivElement>(null)

  // Load again when the language changes, because category names are translated by Laravel.
  useEffect(() => {
    api.get('/categories').then((response) => setCategories(response.data.data))
  }, [i18n.language])

  // Close the categories menu when the visitor goes to another page.
  useEffect(() => {
    setShowCategories(false)
  }, [location])

  // While the menu is open, close it on a click outside it, on scroll, or on the Esc key.
  useEffect(() => {
    if (!showCategories) {
      return
    }

    function closeOnOutsideClick(event: MouseEvent) {
      if (!categoriesMenu.current?.contains(event.target as Node)) {
        setShowCategories(false)
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowCategories(false)
      }
    }

    function close() {
      setShowCategories(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('scroll', close)

    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('scroll', close)
    }
  }, [showCategories])

  function handleSearch(event: FormEvent) {
    event.preventDefault()

    const query = search.trim()
    navigate(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore')
  }

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-background/95 backdrop-blur-md border-b border-surface-variant">
      <div className="h-20 w-full px-margin md:px-margin-desktop flex items-center justify-between gap-gutter">
        <div className="flex items-center gap-space-lg">
          <Link
            to="/"
            className="flex items-center tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold"
          >
            RELOOP
          </Link>

          <nav className="hidden md:flex items-center gap-space-lg">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                isActive
                  ? 'transition-colors text-on-surface font-medium'
                  : 'transition-colors text-on-surface-variant hover:text-on-surface font-medium'
              }
            >
              {t('nav.explore')}
            </NavLink>

            {/* With a mouse, the menu opens on hover and closes when the mouse leaves.
                Touch screens have no hover, so a tap (or Enter on a keyboard) opens it. */}
            <div
              ref={categoriesMenu}
              className="relative"
              onPointerEnter={(event) => event.pointerType === 'mouse' && setShowCategories(true)}
              onPointerLeave={(event) => event.pointerType === 'mouse' && setShowCategories(false)}
            >
              <button
                type="button"
                onClick={() => setShowCategories(true)}
                aria-expanded={showCategories}
                className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <span>{t('nav.categories')}</span>
                <span className="material-symbols-outlined text-[16px]">expand_more</span>
              </button>

              {showCategories && (
                // Padding instead of margin on the outer box, so there is no gap
                // between the button and the menu where the mouse would "leave".
                <div className="absolute left-0 top-full pt-space-sm w-56">
                  <div className="bg-surface-container-lowest border border-surface-variant rounded shadow-[0_8px_30px_rgba(32,33,31,0.06)] py-space-xs">
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        to={`/explore?category=${category.slug}`}
                        className="flex items-center justify-between px-space-md py-space-sm font-body-sm text-body-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                      >
                        <span>{category.name}</span>
                        <span className="text-outline">{category.listing_count}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        <form onSubmit={handleSearch} className="flex-1 max-w-md hidden xl:flex items-center">
          <div className="w-full flex items-center gap-space-sm px-space-md py-space-xs bg-surface-container-lowest border border-surface-variant rounded">
            <span className="material-symbols-outlined text-outline text-[18px]">search</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
              placeholder={t('nav.searchPlaceholder')}
              type="text"
            />
          </div>
        </form>

        {/* Phones and tablets: search, cart and a menu with everything else. */}
        <div className="xl:hidden flex items-center gap-space-md">
          <Link to="/explore" aria-label={t('nav.search')} className="flex items-center text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined text-[22px]">search</span>
          </Link>
          {canShop && <CartLink />}
          <PhoneMenu onSignOut={handleSignOut} />
        </div>

        <div className="hidden xl:flex items-center gap-space-md">
          <LanguageSwitcher />
          <ThemeToggle />

          {user ? (
            <>
              {user.role !== 'customer' && (
                <Link
                  to={homeForRole(user.role)}
                  className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-space-xs"
                >
                  {t('nav.dashboard')}
                </Link>
              )}
              {user.role === 'customer' && (
                <Link to="/profile" aria-label={t('profile.title')} title={t('profile.title')} className="shrink-0">
                  <Avatar name={user.name} photo={user.avatar_url} className="w-8 h-8 text-label-md" />
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-space-xs"
              >
                {t('nav.signOut', { name: user.name.split(' ')[0] })}
              </button>
            </>
          ) : (
            <Link
              to="/sign-in"
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-space-xs"
            >
              {t('nav.signIn')}
            </Link>
          )}

          {canShop && (
            <>
              <Link
                to="/sell"
                className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded transition-colors hover:bg-primary"
              >
                {t('nav.sell')}
              </Link>

              {/* Only signed-in customers have listings of their own. */}
              {user && (
                <Link
                  to="/my-listings"
                  aria-label={t('myListings.title')}
                  title={t('myListings.title')}
                  className="pl-space-xs flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-[22px]">inventory_2</span>
                </Link>
              )}

              {user && (
                <Link
                  to="/orders"
                  aria-label={t('nav.orders')}
                  title={t('nav.orders')}
                  className="pl-space-xs flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-[22px]">receipt_long</span>
                </Link>
              )}

              {user && (
                <Link
                  to="/messages"
                  aria-label={unreadMessages > 0 ? t('nav.messagesUnread', { count: unreadMessages }) : t('nav.messages')}
                  title={t('nav.messages')}
                  className="relative pl-space-xs flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-[22px]">chat</span>

                  {/* How many messages are waiting. Hidden when there are none. */}
                  {unreadMessages > 0 && (
                    <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-primary-container text-on-primary text-[11px] font-semibold leading-none">
                      {unreadMessages}
                    </span>
                  )}
                </Link>
              )}

              <Link
                to="/saved"
                aria-label={t('nav.saved')}
                title={t('nav.saved')}
                className="pl-space-xs flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">favorite</span>
              </Link>

              <CartLink />
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function CartLink() {
  const { t } = useTranslation()
  const { cartCount } = useShop()

  return (
    <Link
      to="/cart"
      aria-label={t('nav.cartCount', { count: cartCount })}
      title={t('nav.cart')}
      className="relative flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
    >
      <span className="material-symbols-outlined text-[22px]">shopping_cart</span>

      {/* How many items are in the cart. Hidden when it is empty. */}
      {cartCount > 0 && (
        <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-primary-container text-on-primary text-[11px] font-semibold leading-none">
          {cartCount}
        </span>
      )}
    </Link>
  )
}
