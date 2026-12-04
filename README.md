# BabaJerseys — Mobile-First Football Jersey Store (Ghana)

**BabaJerseys** is a mobile-first e-commerce web application built with **Next.js (App Router)**, **React**, **Tailwind CSS**, and **Node.js + Supabase** (with an automatic local JSON fallback so it runs out of the box immediately).

---

## Features

### Customer Storefront (`/`)
- **Boutique Shop-Wall Backdrop**: Illuminated `BabaJerseys` wall sign, hanging jerseys on racks, wooden shelves, warm track spotlights, and a dark readability overlay with gold/green/red Ghana-inspired accents.
- **Mobile-First Product Grid**:
  - Large jersey photos (tap to zoom, supports multiple photos)
  - Price in Ghana Cedis (`GH₵`)
  - Interactive size selector (`S`, `M`, `L`, `XL`, `XXL`) with out-of-stock sizes greyed out
  - Quantity selector & **Add to Cart**
  - Automatic **Sold Out** badge when stock reaches 0 or is toggled off by the owner
- **Search & Filtering**: Search by team/name, filter by category (`Clubs`, `National Teams`, `Retro`, `Kids`), filter by price range, and sort by price.
- **Slide-In Cart Drawer**: Edit quantities, remove items, view line totals and grand total.
- **Ghana Checkout & WhatsApp Order Flow**:
  - Validates Ghana phone numbers (`024...`, `053...`, `+233...`, etc.)
  - Supports all 16 Ghana Regions, town/area, landmark, rider notes, and **Pay on Delivery / Mobile Money**
  - Saves order permanently to the database and deducts stock automatically
  - Shows order summary confirmation with a **Send order on WhatsApp** button pre-filled to `0538977753`
- **Always-Visible Contact**: Header & footer enquiry number (`0538977753`), plus floating **Call Us** and **WhatsApp** buttons on every page.

### Owner Admin Panel (`/admin`)
- **Password-Protected Login**: HTTP-only signed session cookie (`ADMIN_PASSWORD`).
- **Quick Mobile Restock**: Update `S`, `M`, `L`, `XL`, `XXL` quantities with big `+` / `-` buttons or by typing numbers, then save in one tap.
- **Add / Edit / Delete Jerseys**: Upload multiple photos (automatically compressed client-side on your phone for fast uploads over mobile data), edit prices, descriptions, or toggle **Sold Out / Available**.
- **Orders Dashboard & CSV Export**: View customer details, delivery landmarks, items, sizes, totals, update status (`New`, `Confirmed`, `Delivered`, `Cancelled`), and export all orders to CSV.

---

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create environment file**:
   Copy `.env.example` to `.env.local`:
   ```bash
   copy .env.example .env.local
   ```
   Set a strong `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env.local`.

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) for the storefront and [http://localhost:3000/admin](http://localhost:3000/admin) for the owner admin panel.

> **Out-of-the-box local persistence:** If Supabase environment variables are left blank, the app automatically stores products & orders in `data/store.json` (pre-loaded with 8 sample jerseys) and uploaded images in `public/uploads/`.

---

## Connecting Supabase (Required for Production)

For permanent cloud database & photo storage on Vercel or Netlify:

1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run the entire [`supabase/schema.sql`](supabase/schema.sql) script. This creates:
   - `public.jerseys` table
   - `public.orders` table
   - `jersey-images` public storage bucket
   - Row Level Security policies
3. Copy your keys from **Project Settings -> API** into `.env.local` (and your hosting provider's Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

On the first load after connecting Supabase, BabaJerseys automatically seeds the 8 sample jerseys if the `jerseys` table is empty.

---

## Deployment Instructions

### Option 1: Deploy to Vercel (Recommended)
1. Push this project to a GitHub repository.
2. Go to [https://vercel.com/new](https://vercel.com/new) and import the repository.
3. Add all environment variables from `.env.example` in **Settings -> Environment Variables**:
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your production `https://...` URL for Open Graph SEO tags)
4. Click **Deploy**.

### Option 2: Deploy to Netlify
1. Push this project to GitHub.
2. Create a new site on [https://app.netlify.com](https://app.netlify.com) from Git.
3. Build command: `npm run build` (Netlify's Next.js Runtime handles SSR and API routes automatically).
4. Add the same environment variables in **Site configuration -> Environment variables** and deploy.

---

## Owner Guide: Adding & Restocking Jerseys from Your Phone

1. Open `https://your-site.com/admin` on your phone browser and sign in with your `ADMIN_PASSWORD`.
2. **To Add a New Jersey**:
   - Tap the **Add Jersey** tab.
   - Tap the photo box to pick images from your phone gallery or camera (you can select multiple angles). Images are compressed automatically to save mobile data.
   - Enter the jersey name, price in `GH₵`, category, description, and opening stock per size (`S–XXL`), then tap **Publish Jersey to Shop**.
3. **To Restock Existing Jerseys**:
   - Stay on the **Stock** tab.
   - Use the `+` / `-` buttons (or tap the number box) under `S`, `M`, `L`, `XL`, `XXL` for any jersey.
   - Tap **Save New Stock Counts**. If a previously sold-out jersey receives stock, it automatically becomes **Available** again.
4. **To Change Prices or Mark Sold Out**:
   - Tap **Edit / Price** on any jersey card to update the price, name, description, or photos.
   - Tap **Mark Sold Out** / **Mark Available** to pause or reopen sales in one tap.
5. **To Manage Orders**:
   - Tap the **Orders** tab to view new orders, tap a customer's phone number to call them, change status (`New` -> `Confirmed` -> `Delivered`), or tap **Export CSV** for your records.
