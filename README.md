# Reloop

Good things deserve another life. An Ethiopian second-hand marketplace.

- `backend/`: Laravel 13 REST API (PHP 8.3, MySQL, Sanctum)
- `frontend/`: React + TypeScript + Tailwind CSS (Vite)
- `design/`: the approved Stitch homepage and design rules
- `docs/`: project plan, database design, progress reports

## Start the app

You need two terminals: one for the backend, one for the frontend.

**Terminal 1: backend (Laravel)**

```bash
cd ~/Desktop/laravel-practice/reloop/backend
php artisan serve --host=localhost --port=8000
```

**Terminal 2: frontend (React)**

```bash
cd ~/Desktop/laravel-practice/reloop/frontend
npm run dev
```

Then open **http://localhost:5173** in your browser. The React app forwards `/api` calls to Laravel on port 8000.

To stop either one, click its terminal and press `Ctrl + C`.

## Sample accounts (local only)

All use the password `password`. They only exist on your computer.

| Email | Role | Lands on |
|---|---|---|
| `admin@sample.reloop.test` | Admin | `/admin` |
| `worker@sample.reloop.test` | Worker (moderator) | `/worker` |
| `hanna@sample.reloop.test` | Customer | homepage |
| `abel@sample.reloop.test` | Customer (has 2 items in the cart) | homepage |

You can also sign in with a phone number, for example `+251911000004` for Abel.

## Useful commands

```bash
# Rebuild the database with fresh sample data
cd backend && php artisan migrate:fresh --seed

# Run the backend tests
cd backend && php artisan test

# Check the frontend for type errors and build it
cd frontend && npm run build
```
