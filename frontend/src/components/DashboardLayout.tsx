import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import ThemeToggle from './ThemeToggle'

type NavItem = { label: string; to: string; icon: string }

type Props = {
  area: string
  nav: NavItem[]
  children: ReactNode
}

// Shared frame for the worker and admin dashboards: sidebar on the left, page on the right.
// On phones and tablets the sidebar is hidden, and a menu button opens it over the page.
export default function DashboardLayout({ area, nav, children }: Props) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  // Leave the protected page first, so the page guard does not send us to sign-in.
  async function handleSignOut() {
    navigate('/')
    await signOut()
  }

  return (
    <div className="min-h-screen bg-background lg:flex">
      <header className="lg:hidden sticky top-0 z-30 h-16 px-margin flex items-center justify-between bg-surface-container-lowest border-b border-surface-variant">
        <Link to="/" className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold">
          RELOOP
        </Link>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="w-11 h-11 -mr-space-sm flex items-center justify-center text-on-surface"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>
      </header>

      {/* The dark area next to the open menu. A tap on it closes the menu. */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-[rgba(32,33,31,0.5)]" onClick={() => setMenuOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto transition-transform lg:static lg:z-auto lg:translate-x-0 lg:visible lg:overflow-visible shrink-0 bg-surface-container-lowest border-r border-surface-variant flex flex-col ${
          menuOpen ? '' : '-translate-x-full invisible'
        }`}
      >
        <div className="h-16 lg:h-20 shrink-0 px-space-lg flex items-center justify-between border-b border-surface-variant">
          <Link
            to="/"
            className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold"
          >
            RELOOP
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="lg:hidden w-11 h-11 -mr-space-md flex items-center justify-center text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        <div className="px-space-lg pt-space-lg pb-space-sm">
          <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest">{area}</span>
        </div>

        <nav className="flex-1 px-space-md flex flex-col gap-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-space-sm px-space-sm py-space-sm rounded font-label-md text-label-md transition-colors ${
                  isActive
                    ? 'bg-surface-container-low text-primary-container'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`
              }
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-space-lg border-t border-surface-variant">
          <p className="font-body-sm text-body-sm text-on-surface font-medium">{user?.name}</p>
          <p className="font-body-sm text-body-sm text-outline mb-space-sm">{user?.email}</p>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleSignOut}
              className="font-label-md text-label-md text-on-surface-variant underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
            >
              Sign out
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-space-md sm:px-margin lg:px-gutter-desktop py-space-lg lg:py-space-xl">
        <div className="max-w-[1200px] mx-auto">{children}</div>
      </main>
    </div>
  )
}
