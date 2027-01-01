import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { MAINTENANCE_EVENT } from '../lib/api'

// Staff need these to get in.
const openPages = ['/sign-in', '/forgot-password', '/reset-password']

// Shows a "back soon" page instead of the website while maintenance mode is on.
// Staff never see it, and the sign-in page stays open so they can get in.
export default function MaintenanceGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [closed, setClosed] = useState(false)

  // Laravel answers any request with "maintenance", and api.ts passes it on here.
  useEffect(() => {
    const close = () => setClosed(true)

    window.addEventListener(MAINTENANCE_EVENT, close)
    return () => window.removeEventListener(MAINTENANCE_EVENT, close)
  }, [])

  const isStaff = user !== null && user.role !== 'customer'

  if (!closed || isStaff || openPages.includes(pathname)) {
    return children
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-margin">
      <div className="max-w-md text-center">
        <p className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold mb-space-xl">
          RELOOP
        </p>
        <h1 className="font-headline-md text-headline-md text-on-surface font-light mb-space-sm">{t('maintenance.title')}</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">{t('maintenance.text')}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-space-sm rounded hover:bg-primary transition-colors"
        >
          {t('maintenance.retry')}
        </button>
        {!user && (
          <Link
            to="/sign-in"
            className="block mt-space-lg font-body-sm text-body-sm text-on-surface-variant underline underline-offset-4 decoration-outline-variant"
          >
            {t('maintenance.staff')}
          </Link>
        )}
      </div>
    </main>
  )
}
