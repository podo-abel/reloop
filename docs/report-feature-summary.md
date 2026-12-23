# Reloop: "Report a listing" (Week 4)

Built and tested on 2026-12-23.

## What was added

Customers can now **report a listing** that looks wrong, and our moderators (workers) can **check each report and act on it**.

- **For customers:** a "Report this listing" button on the product page. They pick a reason (scam, fake or stolen item, wrong category, offensive, other) and can add a short note. The seller never sees who reported it.
- **Safety rules, checked by Laravel on the server:**
  - only signed-in customers can report (visitors are sent to sign in, staff are refused)
  - nobody can report their own listing
  - each person can report a listing only once
  - at most 10 reports an hour, so nobody can spam
- **For workers:** a new **Reports** page in the worker dashboard. It lists open reports with the photo, title, reason, note and who reported it. Opening one shows the full listing and two choices:
  - **Dismiss** (with a reason): the listing stays live.
  - **Take down the listing** (with a reason): it disappears for buyers, and the seller sees the reason on My listings.
- **Open reports** count on the worker overview page.
- **Activity log:** every report, dismissal and take-down is recorded. The admin can filter by "Reports".
- **Three languages:** all new texts are in English, Amharic and Afaan Oromo.
- **Tests:** 20 new automated tests. All **153 tests pass**. It was also tested in the browser with the sample accounts.

## How to demo it (5 steps)

Password for all sample accounts: `password`.

1. **Sign in as Hanna** (`hanna@sample.reloop.test`). Open the **Habesha Kemis** listing and click **"Report this listing"** under the description.
2. **Pick "Scam"**, write a note ("The seller asked me to pay before we meet"), and send. Show that the button now says "You reported this listing". Trying again is refused.
3. **Sign in as the worker** (`worker@sample.reloop.test`). The overview shows **Open reports**. Click it, then open Hanna's report.
4. Click **"Take down the listing"** and write a reason. The listing is gone from the site. You can also **Dismiss** the other open report about the Credenza.
5. **Sign in as Meron** (`meron@sample.reloop.test`), open **My listings**, then **Needs attention**. She sees the listing as "Removed" with the worker's reason. (Bonus: as `admin@sample.reloop.test`, open **Activity log**, then **Reports**.)

## Decisions to mention

- A taken-down listing gets the status **"removed"**, so the seller **can't just send it back** for review. (Sellers' own "take down" still lets them bring it back.)
- When one report leads to a take-down, **all other open reports** about that listing are closed too.

## What is next

- **Seller ratings** (the rest of Week 4), then the remaining admin pages: categories, products, orders, statistics and the System page.
- "Mark as sold to this buyer" from the chat, and making staff change their starting password.
- Later for reports: reporting a **user** (the database already allows it), and letting a worker read a reported chat, with each look recorded in the activity log.
- A native speaker should check the new Amharic and Afaan Oromo texts.
