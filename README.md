<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/c6540f6f-2b91-48c9-81a2-f2f0549f5417

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local` and set your Gemini and Clerk keys.
3. Add `STRIPE_SECRET_KEY` from your Stripe Dashboard and set `APP_URL` to the address serving this app. Keep the Stripe secret key on the server; do not add it to a `VITE_` variable.
4. For real payment confirmation, configure a Stripe webhook endpoint at `https://<your-domain>/api/webhooks/stripe` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`, then put its signing secret in `STRIPE_WEBHOOK_SECRET`. Stripe Checkout may also return and verify a completed session when the customer returns.
5. Enable the payment methods you want in Stripe Dashboard. Stripe shows methods according to your account, customer location, and currency; UPI and its QR flow require Stripe account and INR eligibility.
6. Run the app:
   `npm run dev`
