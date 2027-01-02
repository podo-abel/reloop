# Reloop: used-items marketplace for Ethiopia (AMG intern project)

A website like eBay, but for **used items in Ethiopia**. Laravel API with a React frontend.
This file holds every decision made so far, so we don't redo the planning while building.

- Status: **building**. Week 1 is done (see [progress-week-1.md](progress-week-1.md)). Database design: [database.md](database.md).
- Repo: https://github.com/podo-abel/AMG (private)
- Team: just the user, working alone (the advisor wants each intern to work separately)
- Last updated: 2027-01-01

---

## 1. Decided

### Users and sign-in
- **Guests** (not signed in) can browse and search everything.
- People must **sign up or sign in only when they want to buy, sell or chat**.
- **One sign-in page for everyone.** People sign in with their **email or phone number**. After sign-in, the system checks the person's **role** and sends them to their own place.
- Sign-up asks for both email and phone number. A profile photo is optional.

### The 3 roles

| Role | Where they land after sign-in | What they can do |
|---|---|---|
| **Customer** | Home page | Buy **and** sell (there is no separate seller account), chat, save favorites, rate sellers, report listings |
| **Worker** | Worker dashboard | The product moderator. Sees new listings **before** they go public and **approves**, **rejects** or **requests changes**, always with a reason. Handles reports. |
| **Admin** | Admin dashboard | Sees everything: statistics and the activity log. Creates and manages staff accounts, manages categories, suspends users. Also does the **maintenance** work (see below). **Doesn't approve listings**: that's the worker's job. |

The first idea had a 4th role, "maintenance". **Decided (2026-11-25): its work moves to the admin role**, so there is no separate maintenance account. On a **System** page, the admin can:
- see error logs
- turn "under maintenance" mode on and off (visitors see a "back soon" page, staff can still work)
- clear the cache
- make and download a database backup

### Staff accounts
- Staff accounts (worker, admin) are **for work only**: they **can't buy, sell or post** items. If a staff person wants to sell something personally, they make a separate customer account.
- This is checked **on the server** (Laravel), not only in the React app. Right now only the React app blocks staff from the cart. The server check is added when "add to cart" and "post a listing" are built.
- **Only the admin creates staff accounts** and gives them a starting password. Staff can't sign up themselves.
- The **first admin** is created by the developer when the system is set up.
- **Decided:** the first time a staff member signs in, they **must change the starting password** before they can do anything else.
  - **Built 2027-01-01.** Accounts an admin adds as worker or admin get `users.must_change_password`. The `own-password` middleware refuses every worker and admin request until it is changed on `/change-password` (`PUT /api/user/password`). The change is in the activity log. Staff accounts made before this date are not asked. 6 tests in `ChangePasswordTest`, **188 tests pass** in total.
- Each dashboard is **locked by role** (Laravel middleware). Calling a staff address without the right role is refused.
- A **suspended** account can't sign in.

### Listing flow
```
draft -> pending_review -> approved (public)
                        -> rejected (seller sees the reason)
                        -> changes_requested (seller fixes it and sends it again)
approved -> sold
any -> removed (by an admin, or by a worker after a report; the seller sees the reason)
```
- If a seller **edits an approved listing**, it goes **back to pending_review** and a worker must check it again. This stops anyone from swapping in a different item after approval.
- **Listings don't expire** for now. Expiry is a future plan.

### Checked online only
- Workers check the **photos, price and description online**. Reloop does **not** inspect items in person.
- The website says this honestly ("checked online by our team") and tells buyers to see the item before paying. (Fixed on the homepage on 2026-11-25.)

### Buying: two ways
1. **Fixed price: cart and checkout.** The buyer adds items to the cart, then checks out. The cart is split by seller: one order per seller, and each order keeps the title and price from the time of ordering. Tables: `cart_items`, `orders`, `order_items`.
2. **Negotiable: agree in the chat.** Decided on 2026-11-25:
   - The seller ticks **"Negotiable"** when posting. The item page shows a "Negotiable" label.
   - On a negotiable item, the buyer can open the chat with the seller about that item and they agree on a price there.
   - The system can't read a deal from chat text, so **the seller presses "Mark as sold to this buyer"** in the chat.
   - A small box asks for the **final price**. It's saved with the sale, so the admin statistics show real amounts. The price talk itself stays in the chat.
   - The listing becomes **sold**: it leaves search and other people's carts.
   - The buyer is saved with the sale, so later **only that buyer can rate the seller**.
   - The seller can **undo** "sold" if the deal falls through.
   - The seller must **not** edit the listing price to match a deal, because editing sends the listing back for review.
- **No auctions** or bidding.
- **Changed 2026-12-10:** buyers can now pay online with **Chapa**, or still pay in person (see "Payments" below). No delivery yet.

### Chat
- **Chat inside the website** (not phone numbers or Telegram), so users stay on the site. That also matters for making money later, and a worker can check chats if there's a scam report.
- Each conversation is about **one listing**, between one buyer and the seller.
- Chat will support **text and photos**.
- Build order: first a simple version (messages saved in the database, the page checks for new ones every few seconds). Later, if there's time, a live version (Laravel Reverb).
- **Decided 2026-12-10 (Week 3 chat plan):**
  1. **Any live listing can have a chat**, fixed price or negotiable. Buyers of fixed-price items also have questions ("Is it still available?", "Where can we meet?").
  2. **Text first, photos last.** The first version sends text only. Photo attachments are the final chat step, added after text messaging is built and tested. Photos need a small database change: a photo column on `messages`, and `body` becomes optional.
  3. **Chats stay open after a listing is sold or taken down.** Both people can still read and send messages (for example to arrange the meeting). The chat shows a **"Sold"** or **"No longer available"** label.
  4. **Staff don't take part in buyer-seller chats.** Workers and admins can't start or join a chat. Staff may only read a chat during a scam check, and only through the Week 4 reports process, which will control who can see it, document why, and record each look in the activity log.
- **How it will work:**
  - The product page gets a **"Chat with seller"** button. It opens the existing chat about that item, or starts one (one chat per buyer per item, already enforced by the database). Sellers can't chat with themselves.
  - A **Messages page** (`/messages`, chat icon in the top bar). On a computer: the chat list on the left, the open chat on the right. On a phone: the list first, then the chat full screen. Each chat in the list shows the item photo and title, the other person's name, the last message and the unread count.
  - An open chat checks for new messages **every 5 seconds**. The unread number on the top bar checks **every 30 seconds**.
  - Opening a chat marks the other person's messages as read.
  - API: `GET /api/conversations`, `POST /api/listings/{listing}/conversations`, `GET /api/conversations/{id}/messages?after=...`, `POST /api/conversations/{id}/messages`, `GET /api/conversations/unread-count`.
  - A `ConversationPolicy` lets only the buyer and seller of a chat read or write in it. A form request checks each message (not empty, length limit).
  - The chat header leaves room for **"Mark as sold to this buyer"**, the next Week 3 step.
  - New texts go into all three language files (`en`, `am`, `om`).
- **Built 2026-12-10 (text chat).** `ConversationController`, `MessageController`, `ConversationPolicy`, `StoreMessageRequest` (max 2000 characters, 30 messages a minute), and `tests/Feature/ChatTest.php` (13 tests). Frontend: `MessagesPage`, `ChatThread`, a chat icon with the unread number in the top bar, and the "Chat with seller" button on the product page.
  - Added during the build: `GET /api/conversations/{id}` for the top of the chat window, and each message check also returns `read_up_to`, so the **"Seen"** label under the sender's last read message updates while the chat is open.
  - The seller only sees a chat in their list once the buyer has sent a message.
  - Tested in the browser (2026-12-10) with Meron and Hanna: the button, sending both ways, the unread number, "Seen" and the phone layout all work.
- **Decided 2026-12-10 (chat photos):** photos are stored in the **private folder** (`storage/app/private/chat-photos/{chat id}`) and only shown through `GET /api/conversations/{id}/messages/{message}/photo`, which checks the user is the buyer or seller. **One photo per message**, with or without text. Limit **5 MB** (JPG, PNG or WebP).
- **Built 2026-12-10 (chat photos).** A camera button next to the text box, a preview with a remove button, and the photo in the chat bubble (a click opens it full size). The browser makes the photo smaller first (the same `shrinkPhoto` as the Sell form), which also removes hidden details like GPS location. The chat list shows "Photo" when the last message has no text. 5 new tests. Tested in the browser: a stranger who is signed in gets 403, and a visitor gets 401.
- **Built 2027-01-01 (mark as sold).** The seller sees **"Mark as sold to this buyer"** under the chat header while the listing is live, for fixed-price and negotiable items. A small window asks for the final price, and how many when there is more than one.
  - The sale is saved as an order (`confirmed`), so both people see it in My orders. The buyer's chat shows what they bought.
  - If the buyer already ordered only this item from the cart to pay in person, that order is used, so the same deal is not listed twice. An order with several items is left as it is.
  - **Undo sale** cancels the order and puts the units back on sale. It works until the order is completed (see seller ratings).
  - In-person orders from the cart also have a **"Mark as sold"** button on My orders (Selling), for buyers who never wrote in the chat. It uses the prices in the order. The chat and My orders share `app/Services/Sales.php`.
  - API: `POST /api/conversations/{id}/sale` and `DELETE /api/conversations/{id}/sale/{order}`. Only the seller (`ConversationPolicy::sell`). Both are in the activity log.
  - `tests/Feature/SaleTest.php`: 12 tests. The Amharic and Afaan Oromo texts are drafts.
- Chat is finished for now. A live version (Laravel Reverb) can come later if there's time.

### Languages
- **Decided (2026-11-27):** the site works in **English, Amharic and Afaan Oromo**, with a language switch in the top bar. **English is the default.** The visitor picks another language, and the choice is remembered.
- Afaan Oromo was added because it is the most widely spoken language in Ethiopia.
- Built with **react-i18next** (approved by the user). Fixed text on the site and category names are translated. What sellers write is not translated.
- Amharic needs a font with Ethiopic (Ge'ez) letters (Noto Sans Ethiopic). Afaan Oromo uses Latin letters (Qubee), so the normal font works.
- The first Amharic and Afaan Oromo translations are drafts. A native speaker should check them before real users see them.
- This moved earlier than first planned (week 3 or 4), so every new page is built in all 3 languages from the start.
- **Built 2026-12-01 (public side):** a language dropdown with a globe icon in the top bar, the footer and the sign-in pages. All public pages are translated (top bar, footer, homepage, Explore, product cards, sign in and up, cart, Saved, Sell, error pages).
  - React texts live in `frontend/src/i18n/en.json`, `am.json` and `om.json`. A new page adds its texts to all three files.
  - Every request sends `Accept-Language`, and Laravel's `SetLocale` middleware answers in that language: form errors (`backend/lang/am`, `backend/lang/om`), messages from our code (`backend/lang/am.json`, `om.json`) and category names (`categories.name_am`, `name_om`).
  - City names in the Explore filter are translated. In Afaan Oromo, Addis Ababa is shown as **Finfinnee**.
  - **Not translated yet:** the worker and admin dashboards (except the new Reports pages), and the sentences already saved in the activity log.

### Reports (Week 4)
- **Built 2026-12-23.** On the product page, a signed-in customer sees **"Report this listing"** under the description. It opens a small box with a reason and an optional note (up to 500 characters).
  - Reasons: **scam, fake or stolen item, wrong category, offensive, other** (`ReportReason` enum). Laravel only accepts these.
  - Visitors who click it are sent to sign in. Staff don't see it, and Laravel refuses them (`role:customer`).
  - A customer **can't report their own listing** (`ListingPolicy::report`) and can report the **same listing only once** (409). Only live listings can be reported.
  - Limited to **10 reports an hour** per person (`throttle:10,60`).
  - The seller is **not told who reported** the listing.
- Workers have a **Reports** page (`/worker/reports`, flag icon in the side menu): open reports, oldest first, with the listing photo, title, reason, note, who reported it and the date.
  - Opening one (`/worker/reports/:id`) shows every photo, the listing details, the report, and how many other people reported the same listing.
  - **Dismiss** (with a reason): the listing stays live. The reason is kept for the activity log. The customer who reported it is not told.
  - **Take down the listing** (with a reason): the listing becomes **`removed`**, which hides it from buyers, carts and saved lists. The reason is saved as a moderation decision, so the seller sees it on **My listings** under "Needs attention".
  - **Decided 2026-12-23:** a take-down uses `removed`, not `taken_down`, so the seller can't simply send a scam listing back for review. Taking it down also closes **every other open report** about that listing.
  - A report that was already handled can't be handled again (409), so two workers can't decide the same one.
- Every report, dismissal and take-down is saved in the **activity log** (`report.created`, `report.dismissed`, `report.listing_removed`). The admin Activity page has a new **Reports** filter.
- The worker overview shows the number of **open reports** (a link to the Reports page).
- API: `POST /api/listings/{id}/reports` (customers), `GET /api/worker/reports`, `GET /api/worker/reports/{id}`, `POST /api/worker/reports/{id}/dismiss`, `POST /api/worker/reports/{id}/take-down` (workers only).
- New texts are in all three language files. The Amharic and Afaan Oromo texts are drafts for a native speaker to check.
- A small migration changed the old sample report (free text "Price looks wrong") to the reason "other", keeping the words in the note.
- `tests/Feature/ReportTest.php`: 20 tests. **153 tests pass** in total.
- Fixed at the same time: on a slow connection, the product page showed the buy, save, chat and report buttons before it knew who was signed in. A signed-in customer who clicked too early was sent to the sign-in page. The buttons now wait for that check.
- **Later:** reports about users (the table already allows it), and letting a worker read a reported chat (see the chat decision above: only through reports, with each look in the activity log).

### Seller ratings (Week 4)
- **Built 2027-01-01**, following the decisions and details below.
  - My orders has **"I received it"**, **"Rate the seller"** and **"Change my rating"** for the buyer, and **"Reply"** for the seller.
  - The buyer can confirm an in-person order before the seller marks it as sold. That does not change the seller's stock, and the seller can still mark it as sold after.
  - After "I received it", the seller can't undo the sale.
  - Ratings show only the buyer's **first name**, because the page is public (chosen during the build).
  - Only active people who have had an item on the site have a seller page.
  - API: `POST` and `DELETE /api/orders/{id}/sale`, `POST /api/orders/{id}/received`, `PUT /api/orders/{id}/rating`, `POST /api/ratings/{id}/reply`, and the public `GET /api/sellers/{id}`, `GET /api/sellers/{id}/ratings` and `GET /api/listings?seller={id}`.
  - `tests/Feature/RatingTest.php`: 14 tests. **182 tests pass** in total. The Amharic and Afaan Oromo texts are drafts.
- **Decided 2026-12-25 (by the user):**
  1. **The buyer confirms receipt, then rates.** A new **"I received it"** button on My orders (Buying tab) marks the order **completed**. After that, the buyer can rate the seller. (The user chose this over "seller marks it handed over". Known risk: an in-person order costs nothing, so a fake buyer could order and leave a fake rating. Reporting a rating can be added later to deal with that.)
  2. **The buyer can edit their rating for 7 days**, then it locks.
  3. **Shown in three places:** the **product page seller box**, the **product cards** (Explore, Home, Saved), and a new public **seller profile page**.
  4. **The seller can write one public reply** to each rating.
- **Details:**
  - One rating per order: **1 to 5 stars**, optional comment up to 500 characters. Only the buyer of that order can rate. Staff can't rate.
  - "I received it" works for in-person orders, and for online orders only once they are paid. Cancelled orders can't be confirmed.
  - The seller reply is up to 500 characters and can't be changed after it's sent.
  - Cards show the average and the count, like "4.6 (12)", and nothing when a seller has no ratings yet. The product page says "New seller" instead.
  - The seller profile page (`/sellers/:id`, opened by clicking the seller's name) shows the name, city, member since, average, all ratings with replies (newest first), and the seller's live listings. No email or phone.
  - New table `ratings`: order, buyer, seller, stars, comment, reply, reply date, dates. Every rating, edit and reply goes in the activity log.
  - New texts in all three language files.
  - **Later:** reporting a rating to the workers (the `reports` table already allows any kind of item).

### Admin categories (Week 4)
- **Built 2027-01-01.** The admin **Categories** page (`/admin/categories`) adds main categories and subcategories, changes the English, Amharic and Afaan Oromo names, and moves them up or down. The website shows changes straight away.
  - **Only an empty category can be deleted**: no subcategories and no listings, counting drafts and sold ones too. So no listing loses its category.
  - Renaming keeps the web address (`slug`), so old links still work.
  - There are two levels only. A subcategory stays in the main category it was made in.
  - Adding, changing and deleting are in the activity log, with a **Categories** filter. Moving is not logged.
  - API: `GET` and `POST /api/admin/categories`, `PUT` and `DELETE /api/admin/categories/{id}`, `POST /api/admin/categories/{id}/move`. `AdminCategoryTest`: 9 tests. **197 tests pass** in total.

### Admin products and orders (Week 4)
- **Built 2027-01-01.** **Products** (`/admin/products`) lists every listing in every status, with search (title or seller), status and category. Opening one shows all photos, the details, the staff decisions and how many open reports it has.
  - The admin can **remove** a listing with a reason. It works like a worker's take-down after a report: the seller sees the reason, can't send it for review again, and open reports about it are closed. Both use `Listing::removeByStaff`. It can't be undone.
  - The admin can't approve or edit listings. Approving stays the worker's job.
- **Orders** (`/admin/orders`) lists every order, also online ones that were never paid, with search (number, person or item), status and payment. Opening one shows the items, payment, commission and rating. It is **read only**.
  - API: `GET /api/admin/listings`, `GET /api/admin/listings/{id}`, `POST /api/admin/listings/{id}/remove`, `GET /api/admin/orders`. `AdminListingTest` and `AdminOrderTest`: 7 tests. **204 tests pass** in total.

### Admin statistics (Week 4)
- **Built 2027-01-01.** **Statistics** (`/admin/statistics`) shows how Reloop is doing over time: the last 30 days by day, or the last 12 months by month. Overview shows how things are now, Statistics shows if they go up or down.
  - It shows the amount sold, number of sales, commission, new customers and new listings, each next to the same stretch of time before. It also has the best selling main categories and how many listings wait for review.
  - **What counts as a sale:** an online order once it is paid, or an in-person order once the seller marks it as sold or the buyer confirms receipt. Unpaid and cancelled orders don't count.
  - Commission only comes from online payments, so in-person sales add nothing to it.
  - Days and months follow Ethiopian time (Africa/Addis_Ababa). Staff accounts and drafts are not counted.
  - The charts are our own small component (`ColumnChart.tsx`), with no chart library. All numbers are also in a table under the charts.
  - API: `GET /api/admin/statistics?period=30d` or `12m`. `AdminStatisticsTest`: 5 tests. **209 tests pass** in total.

### Admin system (Week 4)
- **Built 2027-01-01.** The **System** page (`/admin/system`) has the four maintenance jobs. Each one is saved in the activity log, with a **System** filter.
  - **Maintenance mode:** visitors and customers see a "back soon" page in all three languages. Staff can still sign in and work, and Chapa can still tell us about payments. It is a row in `settings`, not Laravel's own `down` command, because that one locks staff out too.
  - **Database backup:** downloads one `.sql` file made with `mysqldump`. The admin types their password again, because the file has everyone's data. The copy on the server is deleted after the download. Sign-in sessions, reset links and the cache are left out, and **photos are not in it**.
  - **Clear cache.**
  - **Error log:** the newest 50 errors and warnings from Laravel's log file. Database queries are cut out, because they can have personal data in them.
  - To restore a backup: make an empty database, then run `mysql name_of_database < the_file.sql`. Tested on 2027-01-01.
  - API: `GET /api/admin/system`, `PUT /api/admin/system/maintenance`, `POST /api/admin/system/clear-cache`, `POST /api/admin/system/backup`. `AdminSystemTest`: 9 tests. **218 tests pass** in total. The Amharic and Afaan Oromo texts are drafts.

### Forgot password
- **Built 2027-01-01.** "Forgot your password?" on the sign-in page (`/forgot-password`) emails a link. The link opens `/reset-password`, where the person chooses a new password. It works once, for 60 minutes. Customers and staff can both use it.
  - **By email only.** SMS costs money for every message, so it can come later.
  - The answer is the same whether the email has an account or not, so nobody can find out who is on Reloop. Suspended people get no link.
  - After a reset, the account is signed out on every device. The reset is in the activity log.
  - It also works during maintenance, so an admin who forgot the password can still get in.
  - The email is in the language of the website. The Amharic and Afaan Oromo texts are drafts.
  - **Decided 2027-01-01 (by the user):** emails are sent with **Gmail**. The setup steps are in `README.md`. A normal Gmail account can send about 500 emails a day, which is enough to start. Until it is set up (`MAIL_MAILER=log`) the email is only written to `backend/storage/logs/laravel.log`.
  - To find the newest link on your own computer, run this in `backend/`: `grep "^Choose a new password: http" storage/logs/laravel.log | tail -1`
  - API: `POST /api/forgot-password`, `POST /api/reset-password`. `PasswordResetTest`: 8 tests. **226 tests pass** in total.

### Terms, privacy and help pages
- **Built 2027-01-01.** The footer links open About, How we check listings, Selling, Safety, Contact, Terms and Privacy. All seven use one page (`InfoPage.tsx`), and the words are in the translation files under `info`.
- The sign-up form links to the terms and the privacy policy. "Continue with Google" has the same links, because it can also make an account.
- Removed from the footer, because they were not true: VIP Concierge, Press, Monograph & Editorial, and "RELOOP Luxury Consignment PLC".
- **Before going live:** the terms and the privacy policy are **drafts**. Someone at the company must approve them, best with a lawyer who knows Ethiopian law. Check above all: the minimum age of 18, the list of forbidden items, refunds, and how long data is kept. After that, translate them. They are only in English for now.
- The privacy policy says what Reloop really stores. If that changes, change the page too.
- People can ask for a copy of their data or to delete their account by email. There is no button for it yet, so someone has to do it by hand.

### Profile photo
- **Built 2027-01-02.** Optional on sign-up. Customers can add, change or remove it later on "My profile" (`/profile`), opened from the photo in the top bar. This is also where people who signed up with Google add one.
- Shown in the top bar, the seller box on the product page, the seller's page and the admin Users page. Without a photo, the first letter of the name is shown.
- The browser makes the photo smaller (400 pixels) and removes the GPS location. The old file is deleted when a photo is changed or removed.
- Photos are not checked before they go live, so an admin can remove a bad one on the Users page. This goes to the activity log.
- "My profile" shows the name, email and phone, but they cannot be changed there yet.

### Public pages on phones
- **Built 2027-01-02.** The top bar was cut off on phones: cart, messages, orders and "Sell" were off the screen. Below 1280 pixels it now shows search, cart and a menu with everything else (`PhoneMenu.tsx`).

### Dashboards on phones
- **Built 2027-01-01.** On phones and tablets, the admin and worker side menu is hidden, and a menu button at the top opens it. Computer screens look the same as before.
- Wide tables scroll sideways inside their own box (`WideTable.tsx`), with a short hint on phones.
- All 13 kinds of pages were checked at 390 and 360 pixels wide.

### Light and dark mode
- **Built 2026-11-27.** A sun / moon button in the top bar (and in the dashboard side menu) switches between light and dark mode.
- The first visit follows the computer's or phone's setting. After a click, the choice is saved in the browser.
- The light colors are the approved Stitch design, unchanged. The dark colors come from the same Material color families, made with Google's color tool, so they match the design.
- All colors live in one place (`frontend/src/index.css`), once for light and once for dark.

### Code style (user's rules)
- Clean, readable code with **no emojis or symbols** (like 🚀 ✨ ✅) anywhere in the code. They make code look AI-written. Website animations are fine.
- Comments in **simple English**, with blank lines between steps
- Must look **human-written**, not AI-generated
- (Full rules are in `../CLAUDE.md`)

### Money
- **Decided 2026-12-10:** Reloop earns a **1% commission on every online payment**. Listings stay **free**.
- **Decided 2026-12-10:** no fee per listing and no subscription for now. A fee before anyone knows Reloop would push sellers to Jiji, Facebook and Telegram, which are free, and it would charge sellers twice (to post and when it sells).
- Future plans to mention in meetings (not built): an optional **Boost** (about 50 Birr, the item shows at the top for 7 days), a **Shop plan** subscription for businesses with many items, and ads.

### Payments (Chapa)
- **Decided 2026-12-10:** online payments use **Chapa** (telebirr, CBE Birr, M-Pesa and cards on Chapa's own page). "Pay in person" stays as a second choice.
- **Decided 2026-12-10:** the money goes **straight to the seller**, through a Chapa **subaccount** with a **split payment**. Chapa keeps Reloop's 1% and sends the rest to the seller's bank. Reloop never holds the seller's money.
- Because Chapa splits a payment to one seller only, **checkout is one seller at a time**. The cart is already grouped by seller, and each group has its own buttons.
- Sellers add their bank or wallet on **Get paid online** (`/payout`, a button on My listings). Laravel creates the Chapa subaccount and keeps only the subaccount id, the bank name, the name on the account and the **last 4 digits**. Sellers without it can only be paid in person.
- **Online:** the items are held for the buyer while they pay. Laravel asks Chapa directly whether it was paid, and never trusts the browser. Unpaid checkouts give their items back after 30 minutes (`payments:expire`, every 5 minutes from the scheduler).
- **In person:** the order is saved and those items leave the cart, but nothing is held, because the buyer may not show up. The seller marks it sold after the meeting.
- **My orders** (`/orders`) has Buying and Selling tabs. Sellers see Reloop's 1% and what they receive.
- The test key goes in `backend/.env` as `CHAPA_SECRET_KEY` (never committed). The commission is `CHAPA_COMMISSION_PERCENT` (default 1).
- **Built 2026-12-10.** The first version (one payment for the whole cart) was started in another Claude session. It was changed to the decisions above. 133 tests pass. Tested in the browser: per-seller cart buttons, pay in person, My orders, payout page.
- **Moved to Chapa v2 on 2026-12-25 (decided by the user).** The test key was fine: `CHAPA_TEST_` keys belong to Chapa's new API at `https://api.chapa.global/v2`, and Reloop was calling the old one. Docs: https://docs.chapa.global/docs/v2
  - Amounts are sent in cents, and our reference (`tx_ref`) is at most 20 characters.
  - The split now names the **seller's** share (99%). In v1 it was Reloop's share (1%). The commission must be a whole percent.
  - When an unpaid checkout runs out of time, Reloop first closes the payment page at Chapa (it would stay open for 24 hours), then puts the items back on sale.
  - Chapa refuses return addresses without https. On a laptop the buyer opens **My orders** after paying, and Reloop checks the payment then.
  - Chapa uses a webhook instead of `callback_url`. On a real server, add `https://your-domain/api/payments/chapa/webhook` in the Chapa dashboard.
- **Tested 2026-12-25 with real Chapa in test mode:** adding a telebirr payout account, paying 5,000 Birr, the order showing as paid, the https return link, and an unpaid checkout being closed. 156 backend tests pass.
- **Decided 2026-12-25 (by the user):** the cart shows a short note about Chapa's commission next to the online payment button, and the "Payment received" page mentions it too, in all three languages. The buyer pays it. The user chose the word "commission", not "fee".
- **Still to confirm:** in the test, Chapa added its 2.5% fee on top, so the buyer paid 5,125 Birr for a 5,000 Birr item. Check that the live fee is also 2.5%, because the cart note says so. The 99% / 1% split was accepted, but test mode does not show the money arriving. Chapa's "failed payment" test number still paid successfully, so a failed payment is only covered by our own tests.

---

## 2. Posting an item: what the seller fills in

**Required**
| Field | Notes |
|---|---|
| Title | Short, e.g. "iPhone 12, 128GB" (max about 80 characters) |
| Category | Picked from the list (main category and subcategory, e.g. Electronics, Phones). The admin manages the list. |
| Price (ETB) | Whole Birr, more than 0. The price is per item. |
| Quantity | How many of this item the seller has. Default 1. |
| Negotiable? | Yes / No. **Decided.** Needs a new `negotiable` column on `listings` (added when the posting form is built). |
| Condition | New · Like new · Excellent · Good · Fair · For parts / not working |
| Description | Free text: details, defects, why selling |
| Photos | 1 to 8 photos; the first one is the cover picture |
| Location | City + area / sub-city (e.g. Addis Ababa, Bole) |

**Optional (maybe later)**
- Brand
- Extra details per category (e.g. car: year and mileage; phone: storage size)
- View count

**Set by the system, not the seller**
- Seller (who posted it)
- Status (see the listing flow above)
- Reason for a rejection or change request (written by the worker)
- Date sent for review and date published
- "Mark as sold" for the seller

---

## 3. Still open
- [ ] Ask the advisor: **deadline**, and whether a mobile app is planned later.
- [ ] Chat photos: size limit and how many per message (decide when we build chat).

**Answered** (kept here so they aren't asked again)
- Name: **Reloop**.
- Design: the Stitch homepage is **approved** (`design/`).
- Architecture: **React + Laravel API** (see section 6).
- Rejected listings: the worker can **request changes**, and the seller fixes and resends the same listing. A full rejection ends it.
- Expiry: **no expiry** for now.
- Buying: **cart and checkout** for fixed prices, **chat and "Mark as sold"** for negotiable items.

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
- No checking: anyone can post anything. **Our worker approval is the difference**, so approved items show a "Reviewed" badge.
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
- "Reviewed" badge on every worker-approved item
- Clean design: few colors, no cartoon icons
- Amharic and English switch
- Chat inside the site (safer than phone numbers)

**Skip for now**
- Auctions / bidding
- Payments inside the site: future plan
- Banners and ads: they make the site crowded

**One-line pitch for the advisor:** We take what works from eBay and Jiji (search, simple cards, filters, seller ratings) and make it more trustworthy with listings checked by our team and a cleaner design.

## 6. Architecture (built)

**Type:** a Laravel REST API and a separate React app. In development, Vite forwards `/api` calls to Laravel, so the browser treats both as one site and the sign-in cookie just works. A mobile app could later use the same API.

| Part | Tool | Why |
|---|---|---|
| Backend | Laravel 13, PHP 8.3 | The company's framework |
| Frontend | React 19 + TypeScript, React Router (Vite) | The approved design is easier to build as components |
| Styling | Tailwind CSS 3 | Matches the Stitch design tokens |
| Database | MySQL 8 | What companies use |
| Sign-in | Laravel Sanctum, cookie sessions | The safe default for a browser app; email **or** phone sign-in built by us |
| Roles | `role` column on users + middleware | 3 fixed roles, no package needed |
| Ownership rules | Laravel Policies | e.g. only the seller can edit their listing (added with listing editing) |
| Photos | Laravel Storage (resize and watermark later) | Built in |
| Two languages | Translation files for Amharic and English | After the main features |
| Chat | Simple polling first, Laravel Reverb later | Easy first version |
| Tests | PHPUnit (`php artisan test`) | Comes with Laravel |

**Code organization**
- Models in `backend/app/Models`
- Controllers split by role: `Controllers/` (guests and customers), `Controllers/Worker/`, `Controllers/Admin/`
- API routes grouped by role in `routes/api.php`, each group locked by middleware
- React pages in `frontend/src/pages`, shared parts in `frontend/src/components`

**Tables:** users, categories, listings, listing_images, moderation_decisions, favorites, conversations, messages, cart_items, orders, order_items, reports, settings, activity_logs. Details in [database.md](database.md).

**Pitch:** A Laravel API with a React frontend and MySQL, role-based access for 3 user types, and a review step before any listing goes public.

## 7. Reloop design changes asked by the user (2026-11-25)
- Header top-right: the **profile picture was replaced by a cart icon** (`design/homepage.html`). The original Stitch screenshot is kept as `design/homepage-original.png`.
- The small green **dot above the headline** ("Good things deserve another life.") was removed.
- The profile picture moves to **customer sign-up as an optional field** (the `users.avatar_path` column already exists).
- The homepage wording now says listings are **checked online**, not inspected in person.
- All sample photos are stored in the project, not loaded from Stitch's servers.
- The **"Curated Categories" section was removed** from the homepage (2026-11-27), because the Categories menu in the top bar does the same job. On phones, categories are on the Explore page.

## 8. Built early (2026-11-27)
- **Heart and cart on product cards.** A heart on the photo saves the item for later. A small cart icon next to the location adds one to the cart each click, up to how many the seller has. It turns green when the item is in the cart, and shows a check when all units are in the cart.
- **Quantity (decided 2026-11-27).** Sellers can have more than one of the same item (`listings.quantity`, default 1). The card shows "4 available" when there is more than one. The cart page has - and + buttons and shows "3 x 3,500 ETB". The posting form will ask for the quantity, and "Mark as sold" from the chat will ask how many.
- **Saved page** (`/saved`, heart icon in the top bar), **number on the cart icon**, and a **Remove** button on the cart page.
- Visitors who click the heart or cart are sent to sign in, then back. Staff see no buttons, and Laravel refuses them too (`role:customer` on the cart and favorites routes). A customer's own listings show no buttons, and Laravel refuses adding them to the cart.
- Sold or removed listings drop out of carts and saved lists automatically.

## 9. Build order from here

**Week 2 progress (2026-12-01):**
- Done: **Sell an item** form (`/sell`). 1 to 8 photos with a cover and "make cover", title, subcategory, condition, description, price, quantity, negotiable, city and area. Save as draft or send for review. Photos are made smaller in the browser (longest side 1600px, JPEG) before upload, which also removes GPS details. API: `POST /api/my/listings` (customers only).
- Done: **Product details page** (`/listings/:id`). Photo gallery, breadcrumb, price with "negotiable" or "fixed price", condition, quantity, location, listed date, seller summary (no email or phone), heart and add to cart. Cards on Explore, Home and Saved open it.
- Done: **Continue with Google** (decided and built 2026-12-01). Laravel Socialite, keys in `.env` only.
  - Customers only. Staff keep email and password. Suspended accounts are refused. Every Google sign-in is in the activity log.
  - Same email as an existing account: the accounts are linked automatically (Google has confirmed the email).
  - Google gives no phone number, so new Google users add one on `/complete-profile`. Until then they can browse, but not buy, sell or save (`phone` middleware).
  - Google routes are web routes at `/api/auth/google/redirect` and `/callback`, so the session works when Google sends the browser back.
  - Google app is in "Testing" mode: only test users added in Google Cloud Console can use it. Before launch it must be published and get a production redirect address.
- Done: **My listings** (`/my-listings`, box icon in the top bar). Tabs: All, Live, Waiting, Needs attention, Drafts, Sold. Shows the worker's reason for "rejected" and "changes requested".
  - **Edit** uses the Sell form (`/my-listings/:id/edit`). Photos can be removed, reordered and added. Editing a live item shows a warning and always sends it back for review.
  - **Decided 2026-12-01:** sellers can **delete drafts only**. A live item can be **taken down** (new status `taken_down`): hidden from buyers, kept in history, and can be sent for review again. Only admins use `removed`. (Changed 2026-12-23: workers also use `removed` when they take a listing down after a report.)
  - Ownership is checked by `ListingPolicy` (view, update, sendForReview, delete, takeDown).
- Done (2026-12-03): **Worker review screen** (`/worker/listings/:id`). Clicking a row in the review queue opens it. The worker sees every photo, the title, category, price, negotiable or fixed, condition, quantity, location, description, seller name and the last decision (if it was sent back before). Buttons: **Approve**, **Request changes** and **Reject**. The last two need a reason, which the seller sees on "My listings".
  - API: `GET /api/worker/listings/{id}` and `POST /api/worker/listings/{id}/decision`. Only listings in `pending_review` can be decided, so two workers can't decide the same one twice. Each decision is saved in `moderation_decisions` and the activity log.
  - Approving sets `published_at`, so the listing goes live straight away.
- Done (2026-12-03): **Smarter search.** Each word is matched on its own across title, description, city, area and category names (with the parent category), and a plural "s" is ignored.
1. **Week 2:** product details page, posting a listing (with the new `negotiable` field and photo upload), seller "My listings", worker approve / reject / request changes. (Favorites were built early, see below.)
2. **Week 3:** chat (simple version), "Mark as sold to this buyer" with final price and undo, add to cart and checkout, server check that staff can't buy or sell, staff must change their starting password.
3. **Week 4:** reports (**done 2026-12-23**), seller ratings (**done 2027-01-01**), the remaining admin pages (categories, products, orders, statistics and the System page, all **done 2027-01-01**).
