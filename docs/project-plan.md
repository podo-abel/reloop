# AMG intern project: used-items marketplace for Ethiopia

A website like eBay, but for **used items in Ethiopia**. Built with Laravel.
This file holds every decision made so far, so we don't redo the planning while building.

- Status: **planning only, no code written yet**
- Repo: https://github.com/podo-abel/AMG (private)
- Team: just the user, working alone (the advisor wants each intern to work separately)

---

## 1. Decided

### Users and login
- **Guests** (not signed in) can browse and search everything.
- People must **sign up or log in only when they want to buy, sell or chat**.
- **One login page for everyone.** After login, the system checks the person's **role** and sends them to their own place.

### The 4 actors (roles)

| Role | Where they land after login | What they can do |
|---|---|---|
| **Member** (buyer and seller) | Home page / member area | Post items, edit their own listings, buy, chat with sellers, save favorites, rate sellers |
| **Moderator** | Moderator dashboard | Sees new listings **before** they go public. **Approves** or **rejects** them, giving a reason. Handles reports about listings. |
| **Maintenance** | Maintenance dashboard | Keeps the *system* healthy: error logs, backups, cache, "under maintenance" mode. Can't touch users or listings. |
| **Admin** | Admin dashboard | **Sees everything**, controls traffic and sees statistics, creates and manages staff accounts, manages categories, bans users. **Can't approve listings**: that's only the moderator's job. |

### Staff accounts
- Staff accounts (moderator, maintenance, admin) are **for work only**: they **can't buy, sell or post** items.
- If a staff person wants to sell something personally, they make a separate normal member account.
- **Only the admin creates moderator and maintenance accounts** and assigns their role. Staff can't sign up themselves.
- The **first admin** is created by the developer when the system is set up.
- First time a staff member logs in, they must **change the temporary password** the admin gave them.
- Each dashboard is **locked by role** (Laravel middleware). Typing a dashboard address by hand without the right role is blocked.

### Listing flow
`Seller posts item → Pending → Moderator checks → Approved (public) or Rejected (seller sees the reason)`

### Editing a listing
- If a seller **edits an approved listing**, it goes **back to pending** and the moderator must check it again. This stops anyone from swapping in a different item after approval.

### Sign up
- Members can sign up with **phone number and email** (both supported).

### Languages
- The whole site works in **Amharic and English**, with a language switch. Fonts must support the Ethiopic (Ge'ez) script.

### Chat
- **Chat inside the website** (not phone numbers or Telegram), so users stay on the site. That also matters for making money in the long run, and the moderator can check chats if there's a scam report.
- Chat will support **text and photos**. The details get decided when we reach that part.
- Build order: first a simple version (messages saved in the database, the page checks for new ones every few seconds). Later, if there's time, a live version (Laravel Reverb).

### No auctions
- **Fixed prices only** (with a "Negotiable? Yes/No" option). No auctions or bidding for now.

### Code style (user's rules)
- Clean, readable code with **no emojis or symbols** (like 🚀 ✨ ✅) anywhere in the code. They make code look AI-written. Website animations are fine.
- Comments in **simple English**, with blank lines between steps
- Must look **human-written**, not AI-generated
- (Full rules are in `../CLAUDE.md`)

### Money (later, not for the intern version)
Ideas to mention as "future plans": featured or boosted listings, commission on payments (Chapa / Telebirr), monthly shop accounts, ads.

---

## 2. Posting an item: what the seller fills in (proposed, confirm before building)

**Required**
| Field | Notes |
|---|---|
| Title | Short, e.g. "iPhone 12, 128GB" (max ~80 characters) |
| Category | Picked from a list (Phones, Electronics, Furniture, Vehicles, Clothes, Home, Other...). The admin manages the list. |
| Price (ETB) | Whole Birr, must be more than 0 |
| Negotiable? | Yes / No |
| Condition | Like new · Good · Fair · For parts / not working |
| Description | Free text: details, defects, why selling |
| Photos | 1 to 8 photos; the first one is the cover picture |
| Location | City + area / sub-city (e.g. Addis Ababa, Bole) |

**Optional (maybe later)**
- Brand
- Extra details per category (e.g. car: year and mileage; phone: storage size)

**Set by the system, not the seller**
- Seller (who posted it)
- Status: pending · approved · rejected · sold · expired
- Rejection reason (written by the moderator)
- Date posted, and the expiry date (e.g. 30 days after approval)
- View count
- "Mark as sold" button for the seller

---

## 3. Still open (decide later)
- [ ] **Architecture**: proposal written in section 6, waiting for the user's OK
- [ ] Website **name**: the user will come up with it
- [ ] **Colors and design**: the user's top priority. It must look **attractive and like a real product, not AI-generated**. Choose from real reference sites the user likes. Avoid green (Jiji uses green + orange). Earlier rough options: Buna / coffee, Market blue.
- [ ] When a listing is **rejected**, can the seller fix it and send it again, or must they post a new one?
- [ ] How long before a listing **expires**?
- [ ] **Buying:** does the buyer only chat with the seller, or is there a "Buy" button inside the site?
- [ ] Ask the advisor: **deadline**, and whether a mobile app is planned later.

---

## 4. Competitor notes: Jiji (jiji.com.et)
Looked at on 2026-11-20. eBay blocks the browser pane, so the user will look at eBay in their own browser.

**Good ideas to learn from**
- Big search box first ("What are you looking for?") with a location picker ("All Ethiopia")
- Simple item cards: real photo, **big bold ETB price**, title, one-line description, location with a pin icon, "Used" / "Brand New" tag
- **Watermark on photos** ("Posted on ..." + seller name) so photos can't be stolen
- "Sell" button always visible in the top bar

**Where Jiji is weak (our chance)**
- Crowded and busy: many colors, cartoon icons, banners
- No checking: anyone can post anything. **Our moderator approval is the difference**, so show a "Checked" badge on approved items.
- Looks old and generic

**Design rule from this:** Jiji is **green + orange**, so **don't use green** as our main color, or we'll look like a copy.

## 5. What we take from Jiji and eBay (agreed by the user on 2026-11-20)

**Take it**
- Big search box with a location picker at the top of the home page (Jiji)
- Item card: photo, big ETB price, title, location, condition tag (Jiji)
- Photo watermark with the site name (Jiji)
- "Sell" button always visible (Jiji)
- Filters: price range, condition, location, category (eBay)
- Seller rating and reviews shown on every item (eBay)
- Watchlist / favorites (eBay)
- "Similar items" at the bottom of an item page (eBay)

**Do it better (our advantage)**
- "Checked" badge on every moderator-approved item
- Clean design: few colors, no cartoon icons
- Amharic and English switch
- Chat inside the site (safer than phone numbers)

**Skip for now**
- Auctions / bidding: **decided, no auctions for now.** Fixed prices with a "Negotiable" option only.
- Payments inside the site: keep as a future plan
- Banners and ads: they make the site crowded

**One-line pitch for the advisor:** We take what works from eBay and Jiji (search, simple cards, filters, seller ratings) and make it more trustworthy with moderator-checked listings and a cleaner design.

## 6. Architecture (proposed by Claude, waiting for the user's OK)

**Type:** one Laravel app (monolith). Laravel builds the pages with Blade. No React or Vue, so all learning time goes into Laravel. An API can be added later if a mobile app comes.

| Part | Tool | Why |
|---|---|---|
| Backend | Laravel 13 | The company's framework |
| Pages | Blade templates | Built into Laravel |
| Styling | Tailwind CSS | Comes with Laravel; easy to make a custom look |
| Small interactions | Alpine.js | Dropdowns, language switch, photo preview |
| Database | MySQL | Installed; what companies use |
| Login / sign-up | Built by us with Laravel's auth tools | Need phone **or** email login; starter kits only do email |
| Roles | `role` column on users + middleware | 4 fixed roles, no package needed |
| Ownership rules | Laravel Policies | e.g. only the seller can edit their listing |
| Photos | Laravel Storage + Intervention Image | Save, resize, watermark |
| Two languages | Laravel localization (`lang/en`, `lang/am`) | Built in |
| Chat | Simple polling first, Laravel Reverb later | Easy first version |
| Tests | Pest | e.g. a member can't open the moderator dashboard |

**Code organization (MVC)**
- Models in `app/Models` (User, Listing, Category, Message, ...)
- Controllers split by role: `Controllers/` (members and guests), `Controllers/Moderator/`, `Controllers/Admin/`, `Controllers/Maintenance/`
- Views split the same way in `resources/views`
- Routes grouped by role, each group locked by middleware (e.g. `/moderator/...` needs the moderator role)

**Tables (first draft, to be designed properly):** users, categories, listings, listing_photos, conversations, messages, favorites, reviews, reports, moderation_logs

**Pitch:** A standard Laravel MVC app with Blade, MySQL and Tailwind, with role-based middleware for 4 user types and a moderation workflow before listings go public.

## 7. Reloop design changes asked by the user (2026-11-25)
- Header top-right: the **profile picture was replaced by a cart icon** (`design/homepage.html`). The original Stitch screenshot is kept as `design/homepage-original.png`.
- The small green **dot above the headline** ("Good things deserve another life.") was removed.
- The profile picture moves to **customer sign-up as an optional field** (the `users.avatar_path` column already exists).
- **Decided: a real cart.** Buyers add several items, then check out. At checkout the cart is split by seller: one order per seller, and each order has order items (title and price copied at the time of ordering). Tables: `cart_items`, `orders`, `order_items`.
