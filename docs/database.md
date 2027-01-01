# Reloop database design

Database: **MySQL 8** (database name `reloop`). Built with Laravel migrations in `backend/database/migrations/`.

To rebuild it from scratch with sample data:

```bash
cd backend
php artisan migrate:fresh --seed
```

---

## Tables at a glance

| Table | What it stores |
|---|---|
| `users` | Everyone who signs in: customers, workers, admins. `google_id` is set for people who use "Continue with Google". `password` and `phone` can be empty for them until they add a phone number. |
| `categories` | Main categories and subcategories (Electronics → Phones) |
| `listings` | Products for sale |
| `listing_images` | Photos of a listing. Position 0 is the cover. |
| `moderation_decisions` | Every approve / reject / request-changes decision, kept as history |
| `favorites` | Listings a user saved |
| `conversations` | A chat between a buyer and a seller about one listing |
| `messages` | The messages inside a conversation. Each has text, one photo, or both (`photo_path`, added 2026-12-10, stored in the private folder) |
| `cart_items` | Items in a buyer's cart, not ordered yet |
| `orders` | One order per seller, created at checkout or when a seller marks an item as sold in the chat |
| `order_items` | The listings inside an order, with title and price copied at order time |
| `ratings` | A buyer's stars and comment about a seller, one for each order, with the seller's reply |
| `reports` | Complaints about a listing or a user |
| `settings` | Simple key / value settings the admin can change |
| `activity_logs` | Who did what and when: sign-ins, failed sign-ins, accounts created or suspended, moderation decisions |

Laravel also creates its own tables: `password_reset_tokens`, `sessions`, `cache`, `jobs` and `personal_access_tokens` (Sanctum).

---

## How the tables connect

```mermaid
erDiagram
    users ||--o{ listings : "sells"
    categories ||--o{ categories : "has subcategories"
    categories ||--o{ listings : "contains"
    listings ||--o{ listing_images : "has photos"
    listings ||--o{ moderation_decisions : "has history"
    users ||--o{ moderation_decisions : "worker decides"
    users ||--o{ favorites : "saves"
    listings ||--o{ favorites : "saved by"
    listings ||--o{ conversations : "is discussed in"
    users ||--o{ conversations : "buyer / seller"
    conversations ||--o{ messages : "contains"
    users ||--o{ cart_items : "has in cart"
    listings ||--o{ cart_items : "is in carts"
    users ||--o{ orders : "buyer / seller"
    conversations ||--o{ orders : "ends in a sale"
    orders ||--o{ order_items : "contains"
    orders ||--o| ratings : "is rated in"
    users ||--o{ ratings : "buyer / seller"
    listings ||--o{ order_items : "is ordered"
    users ||--o{ reports : "reports"
    users ||--o{ activity_logs : "did"
```

## Activity log

Every important action writes one row to `activity_logs`: who did it, a short action code (for example `auth.login`, `auth.login_failed`, `auth.password_reset`, `user.created`, `user.suspended`, `listing.approved`, `listing.sold`, `listing.sale_undone`, `listing.removed`, `order.received`, `rating.created`, `report.created`, `report.listing_removed`), a sentence a person can read, what it was about, the IP address and the time. Rows are only added, never changed. Passwords are never logged. For a failed sign-in, only the email or phone that was typed is kept.

---

## Roles

`users.must_change_password` is true for new staff until they replace the starting password from the admin.

Stored in `users.role`:

| Role | Who |
|---|---|
| `customer` | Normal account. Can buy **and** sell. There is no separate seller account. |
| `worker` | Product moderator. Reviews listings and decides on them without needing an admin. |
| `admin` | Manages the platform. |

`users.status` is `active` or `suspended`. A suspended user cannot sign in.

**Security:** `role` and `status` cannot be filled in from a form. Only code run by an admin can change them. This was tested: signing up with `role = admin` still creates a customer.

---

## Listing life cycle

Stored in `listings.status`:

```
draft → pending_review → approved (public)
                       → rejected (seller sees the reason)
                       → changes_requested (seller edits and resubmits)
approved → sold
any → removed (by an admin, or by a worker after a report)
```

- Only `approved` listings are visible to the public.
- `status`, `submitted_at` and `published_at` cannot be set from a form, so a seller cannot publish their own listing.
- When a seller edits an approved listing, it goes back to `pending_review`.
- Every decision is saved in `moderation_decisions` with the worker, the decision, the reason and the time. Rejections and change requests must have a reason.
- Workers review the photos and information online. Reloop does **not** physically inspect products.

**Condition** (`listings.condition`): `new`, `like_new`, `excellent`, `good`, `fair`, `for_parts`.

---

## Reports

`reports` holds complaints. `reportable_type` and `reportable_id` say what was reported (for now always a listing; users can be added later).

- `reason` is one of `scam`, `fake_or_stolen`, `wrong_category`, `offensive`, `other` (the `ReportReason` enum). `details` is the customer's optional note (up to 500 characters).
- `status`: `open` until a worker handles it, then `dismissed` (the listing stays live) or `resolved` (the listing was taken down). `investigating` is not used yet.
- `handled_by` is the worker and `resolution_note` is their reason. `updated_at` is when it was handled.
- A customer can report the same listing only once (checked in `ReportController`).
- A take-down sets the listing to `removed` and saves a `removed` row in `moderation_decisions`, so the seller sees the reason.

---

## Cart and orders

1. A buyer adds listings to their cart (`cart_items`). A listing is one line in the cart, with a `quantity`. Most used items have `listings.quantity = 1`, so they can be added once. When a seller has several of the same item (for example 4 chairs), the buyer can add up to that many. (Decided 2026-11-27.)
2. At checkout, the cart is **split by seller**. Each seller gets their own order (`orders`), so they only see and manage their own items.
3. Each order lists its items in `order_items`. The title, price and quantity are copied at order time, so the order stays the same if the listing changes later.
4. When all units of a listing are sold, the listing becomes `sold`. If only some are sold, it stays up with fewer left.

**Order status** (`orders.status`): `pending` → `confirmed` → `processing` → `completed`, or `cancelled`.

**Sales from the chat (added 2027-01-01).** "Mark as sold to this buyer" saves a `confirmed` order with `orders.conversation_id` set to the chat and the agreed price in `order_items.price`. The listing keeps its asking price. Undoing the sale makes the order `cancelled` and puts the units back. Orders from the cart leave `conversation_id` empty.

**Receipt and ratings (added 2027-01-01).** `orders.sold_at` is set when the seller marks an in-person order as sold and its units leave the listing. It is separate from the status, because the buyer can confirm receipt (`completed`) before the seller does that. `ratings` has one row for each order: `stars` (1 to 5), `comment`, `reply` and `replied_at`. The average is counted from the rows, not stored.

**Online payments (added 2026-12-10).** `payments` holds one Chapa payment for one seller's order: `tx_ref` (our reference at Chapa, at most 20 characters), `amount`, `commission` (Reloop's 1%, in Birr), `status` (pending, paid, failed), `checkout_url`, `chapa_reference`, `payment_method` and `paid_at`. `orders.payment_id` links an order to its payment. An order without a payment is paid in person.

`users` has four payout columns for sellers: `chapa_subaccount_id`, `payout_bank_name`, `payout_account_name` and `payout_account_last4`. The full account number is only kept by Chapa. There is no delivery service yet.

---

## Money

All prices are **whole Ethiopian Birr** stored as integers (`price`, `total`). No decimals, so no rounding mistakes.

---

## Sample data

`SampleDataSeeder` loads demo data **only on local and testing environments**, never on a real server.

- Every sample account uses an email ending in `@sample.reloop.test` and the password `password`.
- Accounts: `admin@`, `worker@`, `hanna@`, `yonas@`, `meron@`, `abel@` (all `@sample.reloop.test`).
- Listings: the 6 "Fresh Finds" from the approved homepage (approved), 2 waiting for review, 1 with changes requested, and 1 draft.
- Also: a conversation, an order, a cart with items from two sellers, a favorite and a report.

All six sample photos live in `database/seeders/sample-images/`. The seeder copies them into public storage, so they show even without the internet.

---

## Tested (2026-11-25)

- All migrations run and the seed data loads without errors.
- Relationships work: seller → listings, category → subcategories, listing → moderation history, conversation → messages, order → items, cart → listings and their sellers.
- The "published" filter returns only approved listings (6 of 10).
- Filtering by a main category also finds listings in its subcategories.
- `role`, `status` and listing `status` cannot be set from form input.
- Passwords are stored hashed.
