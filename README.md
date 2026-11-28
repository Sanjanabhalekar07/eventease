This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` to a MongoDB replica set. Booking and cancellation use transactions; MongoDB Atlas is already configured as a replica set. For local MongoDB, configure and initiate a single-node replica set named `rs0` to match the example URI.
3. Set `AUTH_SECRET` to a private random string of at least 32 characters.
4. Optionally set `RESEND_API_KEY` and `BOOKING_EMAIL_FROM` to send booking confirmations through Resend. Without both values, email is skipped. Set `APP_URL` to the site's base URL for direct links in waitlist emails.
5. To enable paid tickets, set Razorpay test credentials in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, and configure `RAZORPAY_WEBHOOK_SECRET`. Register the `/api/payments/webhook` endpoint with Razorpay for `payment.captured` events. Use test mode until the full checkout and refund flow has been verified.
6. Run `npm run dev`.

When `MONGODB_URI` is unset, event discovery uses sample events. Registration, login, profiles, and organizer tools require a configured MongoDB database. New accounts are always created as regular users.

To use the organizer tools, register a normal account first, then change that account's `role` field to `admin` in MongoDB (for example, in MongoDB Compass). Organizers can manage event categories from `/admin/categories`; event forms use those categories in a dropdown. Admin event forms accept an image URL or an uploaded JPEG, PNG, WebP, or GIF up to 5 MB. Local uploads are stored under `public/uploads` and are ignored by Git; use durable object storage for deployments that don't preserve local files. The cancellation cutoff is set per event in hours before its start time.

## Optional booking features

Confirmed booking pages show a locally generated QR code for the booking code. Paid tickets use Razorpay Checkout when credentials are configured; captured payments are verified on the server before seats are reduced and bookings are created. If inventory runs out during checkout, the payment is refunded. Eligible paid booking cancellations also release seats and refund the captured payment; failed refund requests remain pending on the booking page and can be retried safely. Organizers can download attendee lists as CSV or PDF. When an event sells out, signed-in users can join its waitlist, see or leave their entries from the profile, and organizers can view the ordered queue on the event bookings page. When email settings are configured, the oldest eligible waitlist member receives an email when seats reopen. The email does not reserve seats; booking remains first come, first served. Set `APP_URL` to the site's base URL to include a direct event link in the email.
