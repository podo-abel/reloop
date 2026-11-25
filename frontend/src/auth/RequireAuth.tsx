import { Link, Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth, homeForRole } from './AuthContext'
import type { Role } from '../types'

type Props = {
  children: ReactNode
  roles?: Role[]
}

// Wraps pages that need an account. The backend checks roles too,
// this only gives people a friendly redirect instead of an error.
export default function RequireAuth({ children, roles }: Props) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center font-body-sm text-body-sm text-on-surface-variant">
        Loading...
      </div>
    )
  }

  // Remember where they wanted to go, so we can send them back after sign-in.
  if (!user) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-margin">
        <div className="max-w-md text-center">
          <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-sm">
            Error 403
          </span>
          <h1 className="font-headline-md text-headline-md text-on-surface font-light mb-space-sm">
            You don't have access to this page
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
            This area is only for Reloop staff with the right role.
          </p>
          <Link
            to={homeForRole(user.role)}
            className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
          >
            Go to your page
          </Link>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
