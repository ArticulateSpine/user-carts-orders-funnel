# User carts and orders funnel

HTTP service that runs `customers-last-cart-and-order-query.sql` against the report database and returns users plus inactivity summary stats in the shape described by `successful-response-format.json`.

## Start the service

1. Install dependencies:

```bash
npm install
```

2. Confirm `.env` has the SQL Server connection settings (`DB_SERVER`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) and `PORT` (defaults to `3000` if omitted).

3. Start the server:

```bash
npm start
```

The API listens on `http://localhost:3000/`.

## Vercel

`.env` is not deployed. Set these project environment variables (Production) before redeploying, or the service uses the same defaults as local `.env`:

- `DB_SERVER`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

The SQL query often takes 30–45 seconds, so the function `maxDuration` is set to 60 seconds.

## Fetch the data

```bash
curl -sS http://localhost:3000/
```
