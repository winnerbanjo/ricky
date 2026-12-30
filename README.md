# Rickysfashionempire storefront

A custom retail storefront for Rickysfashionempire, styled around warm ivory, wine and muted gold. Nile is intended to remain the source of truth for store, catalogue, cart and checkout data.

## Run locally

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add the merchant's Nile publishable key.
4. In Nile, allow the exact development origin `http://localhost:3001` for that key.
5. Run `npm run dev` and open [http://localhost:3001](http://localhost:3001).

Never commit `.env.local`. The API key is read from `NEXT_PUBLIC_NILE_API_KEY` and sent only as Nile's documented `x-api-key` header. A publishable key is expected to be used by browser code, and its origin allowlist must be configured in Nile.

## Nile connection

The storefront requests `/store`, `/products` and `/categories` from `https://api.nile.ng/storefront/v1` as configured. Catalogue requests reload on focus and every 30 seconds. A missing key or rejected origin is shown as a visible connection status. Product imagery, names and prices are read from live responses; no sample catalogue is bundled.

The visual cart and wishlist persist in merchant-specific local storage. Checkout is intentionally held until the API key and documented cart/checkout contracts can be verified against this merchant. The displayed subtotal is an estimate from current product prices; Nile must provide the authoritative total and delivery cost at checkout.

## Deployment

Set the same variables in the deployment platform, add the production origin to the Nile key allowlist, then run `npm run build` and `npm start`. Point the domain only after the merchant authorises deployment and configures DNS. `rickysfashionempire.com` and `www.rickysfashionempire.com` must each be allowlisted if used.

For Vercel, import this GitHub repository, add the three variables from `.env.example` under Project Settings → Environment Variables, and deploy. Add `rickysfashionempire.com` to the Vercel project before changing DNS. Vercel will show the DNS records for that project. Update the website A record at the current DNS provider to the Vercel value and preserve email MX and other unrelated records. The domain currently serves the Nile storefront, so switching the website record moves the root domain to Vercel. The Nile-hosted address remains separate.

## Merchant configuration

For another Nile merchant, set the API base URL, key, expected store domain, business contact details and brand configuration in the environment and storefront config. Keep keys out of reusable source and ensure local storage namespaces are merchant-specific. Replace the brand typography, palette, campaign imagery and copy before launch.

## Policy templates

Editable review drafts are in `content/policy-templates.md`. They contain placeholders and are not connected to a publishing action.
