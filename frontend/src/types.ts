export type Role = 'customer' | 'worker' | 'admin'

export type User = {
  id: number
  name: string
  email: string
  phone: string
  role: Role
  status: 'active' | 'suspended'
  city: string | null
  avatar_url: string | null
  created_at: string | null
}

export type Category = {
  id: number
  name: string
  slug: string
  icon: string | null
  parent_id: number | null
  listing_count?: number
  children?: Category[]
}

export type Listing = {
  id: number
  title: string
  description: string
  price: number
  condition: string
  condition_label: string
  city: string
  area: string | null
  status: string
  published_at: string | null
  submitted_at: string | null
  category?: Category
  cover_image_url?: string | null
  images?: string[]
  seller?: { id: number; name: string; city: string | null; member_since: string | null }
}

// The shape Laravel uses for paginated lists.
export type Paginated<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; total: number; per_page: number }
}

export type ActivityEntry = {
  id: number
  action: string
  action_label: string
  group: 'auth' | 'user' | 'listing'
  description: string
  user: { id: number; name: string; role: Role } | null
  properties: Record<string, string> | null
  ip_address: string | null
  created_at: string
}
