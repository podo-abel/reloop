# Reloop backend

The Laravel 13 REST API for Reloop. The React app in `../frontend` is the only client.

Setup steps are in the [main README](../README.md).

## Where things are

| Folder | What is inside |
|---|---|
| `app/Http/Controllers` | One controller per area: auth, listings, cart, favorites, worker and admin |
| `app/Http/Requests` | Form validation (sign-in, sign-up, admin adding a user) |
| `app/Http/Resources` | What each API response looks like |
| `app/Http/Middleware` | Role and suspended-account checks |
| `app/Enums` | Roles, statuses and listing conditions |
| `app/Models` | Eloquent models |
| `database/migrations` | The database tables |
| `database/seeders` | Categories, settings and local sample data |
| `routes/api.php` | Every API route and who can use it |
| `tests/Feature` | API tests |

## API overview

All routes start with `/api`.

| Who | Routes |
|---|---|
| Anyone | `GET /categories`, `GET /listings`, `GET /listings/{id}` |
| Guests | `POST /register`, `POST /login` (limited to 6 tries a minute) |
| Signed in | `GET /user`, `POST /logout` |
| Customers | `/cart`, `/favorites` |
| Moderators | `GET /worker/overview` |
| Admins | `GET /admin/overview`, `/admin/users`, `GET /admin/activity` |

## Tests

```bash
php artisan test
```

Tests run on an in-memory SQLite database, so they never touch your real data.
