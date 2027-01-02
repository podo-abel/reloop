export type Role = 'customer' | 'worker' | 'admin'

export type User = {
  id: number
  name: string
  email: string
  // Empty for people who signed up with Google and have not added it yet.
  phone: string | null
  role: Role
  status: 'active' | 'suspended'
  // New staff replace the starting password from the admin before they can work.
  must_change_password: boolean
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
  parent?: Category
  children?: Category[]
}

// A category on the admin page, with its names in all three languages.
export type AdminCategory = {
  id: number
  name: string
  name_am: string | null
  name_om: string | null
  slug: string
  parent_id: number | null
  // Every listing, also drafts and sold ones.
  listings_count: number
  children?: AdminCategory[]
}

export type Listing = {
  id: number
  title: string
  description: string
  price: number
  // How many the seller has left. Most used items have 1.
  quantity: number
  // When true, the buyer and seller can agree on a different price in the chat.
  negotiable: boolean
  condition: string
  condition_label: string
  city: string
  area: string | null
  status: string
  published_at: string | null
  submitted_at: string | null
  seller_id: number
  category?: Category
  cover_image_url?: string | null
  images?: { id: number; url: string }[]
  // The worker's last decision. Only on the seller's own listings.
  review?: { decision: string; reason: string | null; decided_at: string | null } | null
  seller?: Seller
  // Only on the admin pages.
  open_reports_count?: number
  decisions?: { id: number; decision: string; reason: string | null; moderator: string | null; decided_at: string }[]
}

// What everyone can see about a seller. The rating is empty until someone rates them.
export type Seller = {
  id: number
  name: string
  avatar_url: string | null
  city: string | null
  member_since: string | null
  rating: { average: number; count: number } | null
}

export type Rating = {
  id: number
  stars: number
  comment: string | null
  reply: string | null
  replied_at: string | null
  created_at: string
  // Only the first name, and only on the public seller page.
  buyer_name?: string
}

// One line in the cart: a listing and how many of it the buyer wants.
export type CartLine = {
  listing: Listing
  quantity: number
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
  group: 'auth' | 'user' | 'listing' | 'report' | 'order' | 'rating' | 'category' | 'system'
  description: string
  user: { id: number; name: string; role: Role } | null
  properties: Record<string, string> | null
  ip_address: string | null
  created_at: string
}

// A chat between a buyer and a seller about one listing.
export type Conversation = {
  id: number
  my_role: 'buyer' | 'seller'
  other_person: { id: number; name: string }
  listing: {
    id: number
    title: string
    price: number
    quantity: number
    negotiable: boolean
    status: string
    cover_image_url: string | null
  }
  // The sale made in this chat. Only sent for the open chat, not for the list.
  sale?: { id: number; order_number: string; total: number; quantity: number; can_undo: boolean } | null
  last_message?: { body: string | null; has_photo: boolean; is_mine: boolean; created_at: string } | null
  unread_count: number
  last_message_at: string | null
}

export type Message = {
  id: number
  // A message has text, a photo, or both.
  body: string | null
  photo_url: string | null
  is_mine: boolean
  // When the other person opened it. Empty until then.
  read_at: string | null
  created_at: string
}

// One seller's part of a checkout. Online orders were paid through Chapa,
// the others are paid in person when the buyer meets the seller.
export type Order = {
  id: number
  order_number: string
  status: string
  total: number
  buyer_note: string | null
  created_at: string
  payment_method: 'online' | 'in_person'
  payment_status: 'pending' | 'paid' | 'failed' | null
  paid_at: string | null
  // Reloop's share and what the seller gets. The commission is 0 for in-person orders.
  commission: number
  seller_receives: number
  buyer: { id: number; name: string }
  seller: { id: number; name: string }
  // Which buttons the signed-in person gets on this order.
  can_mark_sold: boolean
  can_undo_sale: boolean
  can_confirm_receipt: boolean
  can_rate: boolean
  rating: Rating | null
  items: { listing_id: number; title: string; price: number; quantity: number }[]
}

// An order on the admin page, also online ones that were never paid.
export type AdminOrder = Pick<
  Order,
  'id' | 'order_number' | 'status' | 'total' | 'buyer_note' | 'created_at' | 'buyer' | 'seller' | 'rating' | 'items'
> & {
  cancellation_reason: string | null
  sold_at: string | null
  // Empty for orders paid in person.
  payment: {
    status: 'pending' | 'paid' | 'failed'
    reference: string
    method: string | null
    commission: number
    paid_at: string | null
  } | null
}

// Where a seller receives online payments. Empty until they add it.
export type Payout = {
  bank_name: string | null
  account_name: string
  account_last4: string
  commission_percent: number
} | null

// A customer's report about a listing, as a worker sees it.
export type Report = {
  id: number
  reason: string
  details: string | null
  status: 'open' | 'investigating' | 'resolved' | 'dismissed'
  created_at: string
  reporter?: { id: number; name: string }
  listing?: Listing
  // Filled in once a worker has handled it.
  handled_by?: string | null
  handled_at: string | null
  resolution_note: string | null
}
