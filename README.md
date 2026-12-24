# CampusCart

A marketplace where students buy and sell used books, gadgets and equipment.

**Live demo:** https://campuscart.fly.dev (the server sleeps when idle, so the first visit can take a few seconds)

## Features

- List items for sale with photos, categories, price and stock
- Browse by category, search, and save items to a wishlist
- Cart and checkout with Razorpay (test mode)
- Campus pickup, confirmed with a 6-digit handover code
- My Orders for buyers and My Sales for sellers, with held and available balances
- Password reset by email OTP
- Admin tools for categories and products

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Context API, Tailwind CSS |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Services | Razorpay (payments), Cloudinary (images), Gmail (OTP emails) |
| Tests | Node test runner, Supertest, in-memory MongoDB |

## How protected payment works

Two students who have never met need to trust each other. CampusCart holds the payment until both have done their part.

1. The buyer pays. The money is recorded as **held**, and each seller in the cart gets a separate sale.
2. The seller suggests a pickup place and time on campus.
3. The buyer checks the item and tells the seller their 6-digit code.
4. The seller enters the code. The money moves to the seller's balance, minus a 5% fee.

Either side can cancel before the handover. The stock goes back on sale and the full amount is recorded as due to the buyer.

**Money records.** Every payment, release and refund is one entry in an append-only, double-entry ledger, stored in whole paise. Each entry must add up to zero and has a unique key, so an event cannot be recorded twice. Status, stock and ledger change in a single MongoDB transaction.

**Handover code.** The code is derived from the sale ID and a server secret, so it is never stored, and the seller's API never returns it. Five wrong codes lock the handover for 24 hours.

## How checkout works

1. The browser sends only product IDs and quantities.
2. The API reads prices from the database, checks stock, creates a Razorpay order and saves a pending order.
3. After payment, the API verifies Razorpay's signature and confirms the order once, even if the request repeats.
4. Stock is reduced atomically. If the last item has already sold, the order is marked **Refund Due**.

## Interface

- Designed for phones first, with layouts checked from 320 px to 1280 px wide
- Shared buttons, fields and dialogs, with colours and type set in one place (`frontend/src/index.css`)
- Labelled controls, visible keyboard focus, native dialogs and support for reduced motion
- Pages load on demand, and photos are resized and compressed for the screen
- Two brand colours on soft neutrals, with body text contrast of at least 5:1
- Search, filters, sorting and pagination run in MongoDB, backed by indexes, and stay in the page address
- Built files are cached for a year, and public listings for 30 seconds

## Security

- Passwords are hashed with bcrypt and never returned by the API
- Reset codes are hashed, expire after 10 minutes, allow five attempts and work once
- Resetting a password ends existing sessions
- Sign-in and reset routes are rate limited
- Users can change only their own listings, sales and wishlist

## Run locally

You need Node.js 20.19 or later and a MongoDB replica set, because payments use transactions. MongoDB Atlas works as it is. For a local server, start it with `mongod --replSet rs0` and run `rs.initiate()` once in `mongosh`.

```bash
git clone https://github.com/vishalwaghmare79/CampusCart.git
cd CampusCart

# API: http://localhost:5000
cd backend
npm install
cp .env.example .env    # then fill in the values
npm run dev

# Website: http://localhost:5173 (in a second terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Tests

```bash
cd backend
npm test
```

The first run downloads a MongoDB test binary. No external accounts are needed.

## Known limits

- Payment is confirmed by the browser after checkout. A Razorpay webhook would also cover buyers who close the page early.
- Seller payouts and refunds are recorded, not sent. Real payouts would need Razorpay Route and seller identity checks.
- Sales that nobody completes stay open until someone cancels them.
- Admins can manage listings and categories, but not orders or users yet.
