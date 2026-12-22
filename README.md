# CampusCart

A marketplace where students buy and sell used books, gadgets and equipment.

**Live demo:** https://campuscarts.netlify.app (the API runs on a free host, so the first request can take up to a minute)

## Features

- List items for sale with photos, categories, price and stock
- Browse by category, search, and save items to a wishlist
- Cart and checkout with Razorpay (test mode)
- Order history for buyers
- Password reset by email OTP
- Admin tools for categories and products

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Context API, Tailwind CSS, Ant Design |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Services | Razorpay (payments), Cloudinary (images), Gmail (OTP emails) |
| Tests | Node test runner, Supertest, in-memory MongoDB |

## How checkout works

1. The browser sends only product IDs and quantities.
2. The API reads prices from the database, checks stock, creates a Razorpay order and saves a pending order.
3. After payment, the API verifies Razorpay's signature and confirms the order once, even if the request repeats.
4. Stock is reduced atomically. If the last item has already sold, the order is marked **Refund Due**.

## Security

- Passwords are hashed with bcrypt and never returned by the API
- Reset codes are hashed, expire after 10 minutes, allow five attempts and work once
- Resetting a password ends existing sessions
- Sign-in and reset routes are rate limited
- Users can change only their own listings and wishlist

## Run locally

You need Node.js 20.19 or later and MongoDB.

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
- Refunds are flagged, not sent automatically.
- The admin pages for managing orders and users are not built yet.
