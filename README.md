# Bini Bazar

A full-stack online shop for customers in Bangladesh, with a Bangla storefront and an admin panel.

**Live:** [binibazar.com](https://binibazar.com)

![Bini Bazar shop page with category, price and brand filters](docs/shop.jpg)

## Features

**Storefront**

- Product search with category, price and brand filters
- Product variants, wishlist, cart and guest checkout
- Coupons and a discount for newly registered customers
- Customer accounts with order history and order tracking
- Login with a password, Google or Facebook
- Product reviews and questions
- Campaign landing pages

**Admin panel**

- Dashboard with revenue charts
- Products, categories, brands, attributes and a media library
- Orders, customers, coupons, resellers and quote requests
- Expenses and a profit and loss report
- Sliders, FAQs, site content, translations and shop settings

**Behind the scenes**

- Stock changes are atomic `$inc` updates, so two orders placed together cannot both take the last item.
- Prices are recalculated on the server. If a price changed after the customer saw it, checkout asks them to confirm the new total.
- Meta and GA4 events are sent from the browser and the server.
- Secrets entered in the admin panel are encrypted with AES-256-GCM before they are saved.
- Admin API routes are checked for a logged-in admin in one place, `src/proxy.ts`.

Orders can record cash on delivery, bKash or Nagad as the payment method. No automatic payment gateway is connected.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui, Recharts |
| State and forms | Redux Toolkit, RTK Query, React Hook Form, Zod |
| Database | MongoDB, Prisma 8 |
| Login | JWT, bcrypt, Google and Facebook OAuth |
| Images | Cloudinary |
| Hosting | Docker, Nginx, Cloudflare, GitHub Actions |

## Run it locally

You need Node.js 24 and a MongoDB database.

```bash
git clone https://github.com/mohinranait/Bini-Bazar.git
cd Bini-Bazar
npm install
cp .env.example .env
```

Fill in `.env`:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signs login tokens and encrypts saved secrets |
| `NEXT_PUBLIC_BASE_URL` | Yes | Shop address, `http://localhost:3000` locally |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No | Login with Google |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | No | Login with Facebook |

Then create the database indexes, add sample data and start the app:

```bash
npm run db:indexes -- --apply
npm run db:seed
npm run dev
```

Open [localhost:3000](http://localhost:3000). The admin panel is at `/admin`.

> The seed creates sample accounts with known passwords. Use it only on a local database.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds for production |
| `npm start` | Runs the production build |
| `npm run typecheck` | Checks TypeScript types |
| `npm run lint` | Runs ESLint |
| `npm run db:indexes` | Lists missing database indexes; add `-- --apply` to create them |
| `npm run db:seed` | Adds sample data |
| `npm run db:seed-translations` | Adds missing translation keys |

## Project structure

```text
src/
├── app/
│   ├── (root)/       Storefront pages
│   ├── (admin)/      Admin panel
│   ├── api/          API routes
│   └── landing/      Campaign pages
├── components/       Shared interface components
├── lib/              Orders, stock, coupons, tracking and other logic
├── prisma/schema/    Database models
├── redux/            Store and RTK Query services
└── proxy.ts          Access rules for the admin API
deploy/               Deploy script, Nginx and systemd files
```

## Deployment

A push to `main` goes live automatically:

1. GitHub Actions runs the type check.
2. The server finds the new commit, builds a Docker image and starts it.
3. GitHub Actions waits until [version.txt](https://binibazar.com/version.txt) shows the new commit.

If the build fails, the current version keeps running. The full guide is in [deploy.md](deploy.md) (Bangla, in Latin script).

## Author

**Md. Ebrahim** · [Portfolio](https://ebrahim-delta.vercel.app) · [GitHub](https://github.com/mohinranait) · [LinkedIn](https://www.linkedin.com/in/mohinrana/)
