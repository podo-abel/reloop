# Reloop: Week 1 progress report

Meeting: Friday 2026-11-27. Work done 2026-11-25 to 2026-11-26.

## Summary

The foundation is in place and working end to end: the approved homepage runs as a real React app with live data from the database, people can sign up and sign in, and each role lands on its own page with server-side protection.

## Architecture

| Part | Choice |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS 3, React Router (Vite) |
| Backend | Laravel 13 REST API, PHP 8.3 |
| Database | MySQL 8 |
| Sign-in | Laravel Sanctum, cookie sessions (the safe default for a browser app) |
| Roles | `customer`, `worker`, `admin` on the user. Checked by Laravel middleware on every request. |

The React app calls `/api/...`. In development, Vite forwards those calls to Laravel, so the browser treats both as one site and the sign-in cookie works without extra setup.

Database design: see [database.md](database.md).

## Completed and tested

**Backend**
- 13 tables with relationships, sample data, and a database design document
- Sign up (always creates a customer), sign in with **email or phone number**, sign out, "who am I"
- Suspended accounts cannot sign in, and lose access on their next request
- Sign-in and sign-up are limited to 6 tries a minute
- Role middleware: `/api/worker/*` for workers only, `/api/admin/*` for admins only
- Public API: categories with live listing counts, listings with search, category (includes subcategories), city, price range, condition, sorting and pages
- Only approved listings are ever public. Seller email and phone are never exposed.
- Worker overview: pending count, approved and rejected today, total reviewed, review queue
- Admin overview: customers, sellers, workers, listings, published, pending, orders, newest accounts
- Cart API, grouped by seller
- **Activity log**: sign-ins, failed sign-ins, blocked sign-ins, sign-ups, sign-outs, users created, suspended or reactivated, and moderation decisions are all recorded with who, when and IP address
- **Admin user management**: list with search and filters, **add user** (customer, worker or admin) with a starting password, suspend and reactivate (an admin cannot suspend themselves)
- **34 automated tests, all passing** (sign-in, sign-up rules, roles, suspended users, listing filters, privacy)

**Frontend**
- The approved Stitch homepage, ported to React with the exact colors, fonts, spacing and layout. The categories and "Fresh Finds" now come from the database.
- Header: working search, categories menu, sign in / sign out, sell button, cart
- Explore page: search, category chips, location, condition and price filters, sorting, page numbers, empty state
- Sign in and sign up pages with field-by-field error messages
- Protected pages send visitors to sign in, then **back to the page they wanted**
- Worker dashboard and admin dashboard with live numbers
- Admin **Users** page with an **Add user** window and suspend / reactivate with a confirmation window
- Admin **Activity log** page with filters (sign-ins, account changes, moderation, failed sign-ins) and search, plus "Recent activity" on the admin overview
- Cart page, grouped by seller with subtotals
- Clear "no access" page for wrong roles

**Tested by hand in the browser**
- Visitor opens the cart, gets sent to sign in, signs in with a phone number, and lands back on the cart
- Wrong password shows an error
- Customer opening `/admin` sees "no access", and the API also refuses (403)
- Worker signs in and lands on the worker dashboard. Worker calling the admin API is refused (403).
- Admin signs in and lands on the admin dashboard
- Explore filters, sorting, search inside descriptions, empty result
- Sign up with an empty form shows every error. A valid sign-up creates a customer and signs them in.
- Admin adds a worker, suspends it with the confirmation window, and both actions appear in the activity log with the admin's name. A wrong password shows up under "Failed sign-ins".

## Demo script for the meeting (about 5 minutes)

1. Start both servers (see the main README).
2. **Homepage**: the approved design, running live. Point out that categories and Fresh Finds come from MySQL.
3. **Explore**: click Electronics, sort by price, search "wedding".
4. **Protected action**: signed out, click the cart, get sent to sign in, sign in as `abel@sample.reloop.test`, land back on the cart.
5. **Security**: as Abel, open `/admin` and get "no access".
6. **Worker**: sign out, sign in as `worker@sample.reloop.test`, land on the review queue.
7. **Admin**: sign in as `admin@sample.reloop.test` and see the platform overview and recent activity.
8. **Add user**: Users page, click "Add user", create a worker. Then open the Activity log and show the new entry, and the earlier failed sign-in under "Failed sign-ins".
9. Show the database in VS Code (SQLTools) and the 34 passing tests (`php artisan test`).

## Not done yet (planned)

- Product details page (cards are not clickable yet)
- Create and edit listings with photo upload ("Sell an Item" shows a "coming next" page after sign-in)
- Approve, reject and request changes (the review queue is read-only for now)
- Favorites, messaging, checkout and orders, user reports, and the other admin pages (categories, products, orders, analytics, settings)
- Making new staff change their starting password on first sign-in
- Forgot password
- Optional profile photo on sign-up

## Open questions and risks

1. **Inspection wording.** The approved homepage says items get "physical in-person inspection" and shows "Verified Authentic" style badges. Workers only review photos and details online. The product cards now say "Reviewed" (true), but the hero text, the category note and the "Provenance Standard" banner still use the original wording. The "Learn About Authentication" button was left out because there is no page for it. **Needs a decision.**
2. **Sample photos.** Four of the six homepage photos load from Stitch's image servers and could stop working. They should be replaced with our own photos.
3. **Error details.** The local server runs with `APP_DEBUG=true`, which puts technical details in error responses. The website now hides them and shows a plain message. On a real server `APP_DEBUG` must be `false`.
4. **Internet speed.** Installing packages was slow. Not a blocker, but it costs time.

## Week 2 objectives

1. Product details page with the photo gallery and seller summary
2. Create a listing: form, photo upload, save as draft, submit for review
3. Seller "My listings" with statuses
4. Worker review screen: approve, reject (with reason), request changes
5. Favorites (save and remove)
