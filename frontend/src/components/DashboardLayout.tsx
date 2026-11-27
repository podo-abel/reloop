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
export default function DashboardLayout({ area, nav, children }: Props) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  // Leave the protected page first, so the page guard does not send us to sign-in.
  async function handleSignOut() {
    navigate('/')
    await signOut()
  }

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="w-64 shrink-0 bg-surface-container-lowest border-r border-surface-variant flex flex-col">
        <div className="h-20 px-space-lg flex items-center border-b border-surface-variant">
          <Link
            to="/"
            className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold"
          >
            RELOOP
          </Link>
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

      <main className="flex-1 min-w-0 px-gutter-desktop py-space-xl">
        <div className="max-w-[1200px] mx-auto">{children}</div>
      </main>
    </div>
  )
}
