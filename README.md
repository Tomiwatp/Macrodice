# MACRODICE (P1000 Capstone, Project 1: E-Commerce Shopping Website)

A universal online store (phones, computing, fashion, beauty, home, groceries and more) in the style of Jumia and Amazon, built with semantic HTML5, custom CSS3 (yellow, white and red), Bootstrap 5 and vanilla JavaScript. Products come live from the public [DummyJSON](https://dummyjson.com/docs/products) API.

**Live site:** _add your GitHub Pages / Netlify / Vercel link here_
**Screenshots:** _add screenshots here_

## Features
- Promo hero carousel, department navigation, flash sales with countdown, department tiles, top-rated picks, newsletter and footer
- Products from the API: image, name, price, discount, rating and stock
- Live search, department and sub-category filters, price and rating filters, sorting, grid/list view, pagination
- Product details modal with gallery and reviews
- Cart (add, remove, change quantity, totals, free-shipping threshold) saved in localStorage, plus a wishlist
- Validated checkout with Paystack online payment (cards, bank, USSD, bank transfer) or pay on delivery
- Loading skeletons, empty-cart, no-results, network-error and payment-failure states

## Payments in Nigeria (Paystack)
A website cannot connect to each Nigerian bank separately. A payment gateway does that for you. This project uses **Paystack Inline**, which supports cards, bank accounts, USSD and bank transfer for Nigerian banks.

1. Create a Paystack account and copy your **public** key (`pk_test_...` for testing).
2. Put it in `js/config.js` as `PAYSTACK_PUBLIC_KEY`. Never put a secret key in the front end.
3. Set `USD_TO_NGN` to the current rate (DummyJSON prices are in USD; the store shows and charges naira).
4. For real orders, add a small backend that receives `{ reference, amount }`, calls Paystack's `GET /transaction/verify/:reference` with your **secret** key, and returns `{ "status": "success" }`. Put its URL in `VERIFY_URL`. Until then a payment is marked unverified.
5. With no key set, checkout runs in demo mode and charges nothing (as the capstone brief requires).

Test cards and bank flows are listed in the Paystack documentation. Flutterwave and Monnify are alternatives with similar inline checkouts.

## Technologies
HTML5, CSS3, Bootstrap 5.3 (CDN), JavaScript (fetch, localStorage), DummyJSON API, Paystack Inline

## Structure
```
index.html
css/style.css
js/config.js   (public settings)
js/app.js
```

## Setup and deploy
Open `index.html` (internet needed), or serve with `npx serve`. Deploy with GitHub Pages (Settings, Pages, `main` root), Netlify or Vercel. No build step.

## Interface craft (the ten transitions)
1. **Toggle squash:** the grid/list switch stretches as its thumb travels
2. **Hold to confirm:** hold "Clear cart" for 0.9s (works with Space/Enter held too)
3. **Magnetic button:** main buttons lean toward the cursor on desktop
4. **Tap pill glide:** one yellow pill slides between mobile tabs and department tabs
5. **Skeleton handoff:** shape-matched skeletons fade into real cards, images fade in when loaded
6. **Button to progress:** "Place order" becomes a progress bar, then a green check
7. **Origin-aware menu:** the sort menu scales out from the button that opened it
8. **Search expand:** the search bar grows on focus; on phones it opens from an icon
9. **Velocity tilt:** cards lean with pointer speed (desktop) and scroll speed (touch)
10. **Liquid heart:** saving an item fills the heart with a wave of red

All motion respects `prefers-reduced-motion`.
