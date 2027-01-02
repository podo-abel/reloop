<h1 align="center">RELOOP</h1>

<p align="center">
  <b>Good things deserve another life.</b><br />
  Ethiopia's second-hand marketplace, where every listing is reviewed before it goes live.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?style=flat-square&logo=laravel&logoColor=white" alt="Laravel 13" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/MySQL-8-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL 8" />
  <img src="https://img.shields.io/badge/tests-226_passing-2EA043?style=flat-square" alt="226 tests passing" />
</p>

<p align="center">
  <img src="docs/screenshots/home.png" alt="Reloop homepage" width="900" />
</p>

---

## About

Reloop is a marketplace for pre loved items in Ethiopia. Anyone can browse. Customers can buy and sell from the same account, and every new listing is reviewed by a moderator before the public sees it. Moderators review the photos and details online; Reloop does not inspect items in person.

## Features

**For buyers and sellers**
- Browse and search listings with filters for category, city, condition and price
- Save items to a wishlist and keep a cart, grouped by seller
- Sign in with an email address or an Ethiopian phone number
- Light and dark mode

**For moderators**
- Dashboard with the review queue and daily numbers

**For admins**
- Platform overview with live numbers
- Add users (customers, moderators or admins), suspend and reactivate accounts
- Activity log: who signed in, who failed to sign in, who created or suspended an account, and every moderation decision

**Security**
- Every role is checked on the server, not only in the browser
- Only approved listings are public, and seller contact details are never exposed
- Sign-in attempts are rate limited, and suspended accounts lose access on their next request

## Screenshots

| Explore | Dark mode |
|---|---|
| <img src="docs/screenshots/explore-dark.png" alt="Explore page" /> | <img src="docs/screenshots/home-dark.png" alt="Homepage in dark mode" /> |

## Built with

| Part | Technology |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS, React Router, Vite |
| Backend | Laravel 13 REST API, PHP 8.3 |
| Database | MySQL 8 |
| Authentication | Laravel Sanctum (cookie-based sessions) |
| Tests | PHPUnit |

## Getting started

### Requirements

- PHP 8.3 or newer and Composer
- Node.js 22 or newer and npm
- MySQL 8

### 1. Clone the project

```bash
git clone https://github.com/podo-abel/reloop.git
cd reloop
```

### 2. Set up the backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Create an empty MySQL database called `reloop`, then put your MySQL username and password in `backend/.env` (`DB_USERNAME` and `DB_PASSWORD`).

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

The API now runs on `http://localhost:8000`.

`php artisan serve` answers one request at a time, and the React app sends several at once.
If pages feel slow, start it with a few workers instead: `PHP_CLI_SERVER_WORKERS=4 php artisan serve`.

### 3. Set up the frontend

Open a second terminal in the project folder:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The frontend forwards `/api` requests to the backend, so both must be running.

### Sample accounts

The seeder creates demo accounts on local machines only. They all use the password `password`.

| Email | Role |
|---|---|
| `admin@sample.reloop.test` | Admin |
| `worker@sample.reloop.test` | Moderator |
| `hanna@sample.reloop.test` | Customer and seller |
| `abel@sample.reloop.test` | Customer with items in the cart |

You can also sign in with a phone number, for example `+251911000004`.

### Contact email

The Contact, Terms and Privacy pages show an email address. Copy `frontend/.env.example` to `frontend/.env.local`, fill in `VITE_SUPPORT_EMAIL`, and restart `npm run dev`. Until then the pages say the address is coming soon.

### Sending emails with Gmail

"Forgot password" sends an email. Until this is set up, the email is only written to `backend/storage/logs/laravel.log`.

1. Use a Gmail account made for Reloop, not a personal one. People see its address.
2. Turn on 2-Step Verification for it in the Google account settings.
3. Make an app password at https://myaccount.google.com/apppasswords. Gmail does not accept the normal password here.
4. Change these lines in `backend/.env`. Write the app password without spaces:

```
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-address@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM_ADDRESS=your-address@gmail.com
```

5. Restart `php artisan serve`.

Never commit `.env`. The app password lets anyone send emails as this account.

## Running the tests

```bash
cd backend
php artisan test
```

## Project structure

```
reloop/
├── backend/    Laravel REST API
├── frontend/   React app
├── design/     Approved homepage design and design rules
└── docs/       Project plan, database design and progress reports
```

## Documentation

- [Project plan](docs/project-plan.md)
- [Database design](docs/database.md)
- [Week 1 progress report](docs/progress-week-1.md)

## Roadmap

- [x] Accounts, roles and protected dashboards
- [x] Homepage, explore page, cart and saved items
- [x] Admin user management and activity log
- [x] English, Amharic and Afaan Oromo, light and dark mode
- [x] Product details page
- [x] Create and edit listings with photo upload, and My listings
- [x] Continue with Google
- [x] Moderator approve, reject and request changes
- [x] Chat between buyers and sellers, with photos
- [x] Checkout and orders (pay in person, or online with Chapa, working in test mode)
- [x] Report a listing, and the worker Reports page
- [x] Seller ratings, with replies and a public seller page
- [x] "Mark as sold to this buyer" from the chat, with the final price and undo
- [x] Staff must change their starting password
- [x] Forgot password (by email)
- [x] Terms, privacy and help pages, linked in the footer
- [x] Optional profile photo, and a "My profile" page
- [x] Menu for phones on the public pages
- [x] Admin and worker pages on phones
- [x] Admin Categories, Products, Orders and Statistics pages
- [x] Admin System page (maintenance mode, backup, cache, error log)
