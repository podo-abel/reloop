import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { api } from '../lib/api'
import type { Category } from '../types'

// The top bar from the approved homepage. Markup and classes match design/homepage.html.
export default function PublicHeader() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategories, setShowCategories] = useState(false)

  useEffect(() => {
    api.get('/categories').then((response) => setCategories(response.data.data))
  }, [])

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
              Explore
            </NavLink>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCategories(!showCategories)}
                className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <span>Categories</span>
                <span className="material-symbols-outlined text-[16px]">expand_more</span>
              </button>

              {showCategories && (
                <div className="absolute left-0 top-full mt-space-sm w-56 bg-surface-container-lowest border border-surface-variant rounded shadow-[0_8px_30px_rgba(32,33,31,0.06)] py-space-xs">
                  {categories.map((category) => (
                    <Link
                      key={category.id}
                      to={`/explore?category=${category.slug}`}
                      onClick={() => setShowCategories(false)}
                      className="flex items-center justify-between px-space-md py-space-sm font-body-sm text-body-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                    >
                      <span>{category.name}</span>
                      <span className="text-outline">{category.listing_count}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        <form onSubmit={handleSearch} className="flex-1 max-w-md hidden lg:flex items-center">
          <div className="w-full flex items-center gap-space-sm px-space-md py-space-xs bg-surface-container-lowest border border-surface-variant rounded">
            <span className="material-symbols-outlined text-outline text-[18px]">search</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
              placeholder="Search archive..."
              type="text"
            />
          </div>
        </form>

        <div className="flex items-center gap-space-md">
          <Link
            to="/explore"
            aria-label="Search"
            className="lg:hidden flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[22px]">search</span>
          </Link>

          {user ? (
            <>
              {user.role !== 'customer' && (
                <Link
                  to={homeForRole(user.role)}
                  className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-space-xs"
                >
                  Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-space-xs"
              >
                Sign out ({user.name.split(' ')[0]})
              </button>
            </>
          ) : (
            <Link
              to="/sign-in"
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-space-xs"
            >
              Sign in
            </Link>
          )}

          {/* Staff accounts are for work only, so they do not sell or buy. */}
          {(!user || user.role === 'customer') && (
            <>
              <Link
                to="/sell"
                className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded transition-colors hover:bg-primary"
              >
                Sell an Item
              </Link>

              <Link
                to="/cart"
                aria-label="Cart"
                className="pl-space-xs flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">shopping_cart</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
