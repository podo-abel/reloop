import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { useShop } from '../shop/ShopContext'
import Avatar from './Avatar'
import LanguageSwitcher from './LanguageSwitcher'
import ThemeToggle from './ThemeToggle'

const rowClass =
  'flex items-center gap-space-md px-margin md:px-margin-desktop py-3 font-body-md text-body-md text-on-surface hover:bg-surface-container-low'

// The top bar has no room for every link on phones and tablets, so they are in this menu.
export default function PhoneMenu({ onSignOut }: { onSignOut: () => void }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { unreadMessages } = useShop()
  const location = useLocation()

  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)

  // Close the menu when the visitor goes to another page.
  useEffect(() => {
    setOpen(false)
  }, [location])

  // While it is open, close it on a tap outside it or on the Esc key.
  useEffect(() => {
    if (!open) {
      return
    }

    function closeOnOutsideTap(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideTap)
    document.addEventListener('keydown', closeOnEscape)

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideTap)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const isCustomer = user?.role === 'customer'
  const links = [{ to: '/explore', icon: 'search', text: t('nav.explore') }]

  // Staff accounts are for work only, so they do not sell or buy.
  if (!user || isCustomer) {
    links.push({ to: '/sell', icon: 'add_circle', text: t('nav.sell') })
  }

  if (isCustomer) {
    links.push(
      { to: '/messages', icon: 'chat', text: t('nav.messages') },
      { to: '/my-listings', icon: 'inventory_2', text: t('myListings.title') },
      { to: '/orders', icon: 'receipt_long', text: t('nav.orders') },
    )
  }

  if (!user || isCustomer) {
    links.push({ to: '/saved', icon: 'favorite', text: t('nav.saved') })
  }

  if (user && !isCustomer) {
    links.push({ to: homeForRole(user.role), icon: 'dashboard', text: t('nav.dashboard') })
  }

  return (
    <div ref={menu} className="flex">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={unreadMessages > 0 ? `${t('nav.menu')}, ${t('nav.messagesUnread', { count: unreadMessages })}` : t('nav.menu')}
        className="relative flex items-center text-on-surface"
      >
        <span className="material-symbols-outlined text-[26px]">{open ? 'close' : 'menu'}</span>

        {/* A dot, so people notice a new message without opening the menu. */}
        {unreadMessages > 0 && !open && (
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-primary-container" />
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full w-full max-h-[calc(100dvh-5rem)] overflow-y-auto bg-background border-b border-surface-variant py-space-sm">
          {user && isCustomer && (
            <Link to="/profile" className={rowClass}>
              <Avatar name={user.name} photo={user.avatar_url} className="w-8 h-8 text-label-md" />
              {t('profile.title')}
            </Link>
          )}

          {links.map((link) => (
            <Link key={link.to} to={link.to} className={rowClass}>
              <span className="material-symbols-outlined text-[22px] text-on-surface-variant">{link.icon}</span>
              {link.text}
              {link.to === '/messages' && unreadMessages > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-primary-container text-on-primary text-[11px] font-semibold leading-none">
                  {unreadMessages}
                </span>
              )}
            </Link>
          ))}

          {user ? (
            <button type="button" onClick={onSignOut} className={`${rowClass} w-full text-left`}>
              <span className="material-symbols-outlined text-[22px] text-on-surface-variant">logout</span>
              {t('nav.signOut', { name: user.name.split(' ')[0] })}
            </button>
          ) : (
            <Link to="/sign-in" className={rowClass}>
              <span className="material-symbols-outlined text-[22px] text-on-surface-variant">login</span>
              {t('nav.signIn')}
            </Link>
          )}

          <div className="flex items-center justify-between mt-space-sm pt-space-md pb-space-sm px-margin md:px-margin-desktop border-t border-surface-variant">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      )}
    </div>
  )
}
