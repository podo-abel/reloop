import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import type { CartLine, Listing } from '../types'

type ShopState = {
  // How many of each listing are in the cart, by listing id.
  cartQuantities: Record<number, number>
  cartCount: number
  savedIds: number[]
  // Chat messages the customer has not read yet, for the number on the chat icon.
  unreadMessages: number
  refreshUnread: () => void
  refreshCart: () => void
  addToCart: (listingId: number) => Promise<void>
  setCartQuantity: (listingId: number, quantity: number) => Promise<void>
  removeFromCart: (listingId: number) => Promise<void>
  toggleSaved: (listingId: number) => Promise<void>
}

const ShopContext = createContext<ShopState | null>(null)

// Remembers what is in the cart and what is saved, so every product card,
// the header and the cart page show the same thing.
export function ShopProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cartQuantities, setCartQuantities] = useState<Record<number, number>>({})
  const [savedIds, setSavedIds] = useState<number[]>([])
  const [unreadMessages, setUnreadMessages] = useState(0)

  // Load the cart again, for example after a payment took items out of it.
  const refreshCart = useCallback(() => {
    api
      .get('/cart')
      .then((response) => {
        const groups: { items: CartLine[] }[] = response.data.data.groups
        const lines = groups.flatMap((group) => group.items)

        setCartQuantities(Object.fromEntries(lines.map((line) => [line.listing.id, line.quantity])))
      })
      .catch(() => {})
  }, [])

  // Load them when a customer signs in. Visitors, staff and people
  // who still need to add a phone number have none.
  useEffect(() => {
    if (user?.role !== 'customer' || !user.phone) {
      setCartQuantities({})
      setSavedIds([])
      return
    }

    refreshCart()

    api.get('/favorites').then((response) => {
      setSavedIds(response.data.data.map((listing: Listing) => listing.id))
    })
  }, [user, refreshCart])

  // A failed check is ignored. The next one runs in 30 seconds anyway.
  const refreshUnread = useCallback(() => {
    api
      .get('/conversations/unread-count')
      .then((response) => setUnreadMessages(response.data.data.count))
      .catch(() => {})
  }, [])

  // Check for new chat messages every 30 seconds while a customer is signed in.
  useEffect(() => {
    if (user?.role !== 'customer' || !user.phone) {
      setUnreadMessages(0)
      return
    }

    refreshUnread()
    const timer = window.setInterval(refreshUnread, 30000)

    return () => window.clearInterval(timer)
  }, [user, refreshUnread])

  const addToCart = useCallback(async (listingId: number) => {
    await api.post(`/cart/${listingId}`)
    setCartQuantities((current) => ({ ...current, [listingId]: (current[listingId] ?? 0) + 1 }))
  }, [])

  const setCartQuantity = useCallback(async (listingId: number, quantity: number) => {
    await api.patch(`/cart/${listingId}`, { quantity })
    setCartQuantities((current) => ({ ...current, [listingId]: quantity }))
  }, [])

  const removeFromCart = useCallback(async (listingId: number) => {
    await api.delete(`/cart/${listingId}`)
    setCartQuantities((current) => {
      const rest = { ...current }
      delete rest[listingId]
      return rest
    })
  }, [])

  const toggleSaved = useCallback(
    async (listingId: number) => {
      if (savedIds.includes(listingId)) {
        await api.delete(`/favorites/${listingId}`)
        setSavedIds((ids) => ids.filter((id) => id !== listingId))
      } else {
        await api.post(`/favorites/${listingId}`)
        setSavedIds((ids) => [...ids, listingId])
      }
    },
    [savedIds],
  )

  // The number on the cart icon counts every unit, so 3 chairs count as 3.
  const cartCount = Object.values(cartQuantities).reduce((sum, quantity) => sum + quantity, 0)

  return (
    <ShopContext.Provider
      value={{
        cartQuantities,
        cartCount,
        savedIds,
        unreadMessages,
        refreshUnread,
        refreshCart,
        addToCart,
        setCartQuantity,
        removeFromCart,
        toggleSaved,
      }}
    >
      {children}
    </ShopContext.Provider>
  )
}

export function useShop(): ShopState {
  const context = useContext(ShopContext)

  if (!context) {
    throw new Error('useShop must be used inside ShopProvider')
  }

  return context
}
