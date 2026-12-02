# ÉLORA — The Art of Fragrance

**ÉLORA** is a full-stack luxury perfume e-commerce web application built with React, TypeScript, Tailwind CSS, and Supabase PostgreSQL. Designed with an editorial haute-parfumerie aesthetic (deep burgundy `#4A101D`, warm ivory `#F8F4EC`, champagne gold `#C5A46D`, espresso black `#1C1614`, and soft beige `#E8DCCB`), the platform pairs bespoke local studio photography with real PostgreSQL persistence, Row Level Security (RLS), and an atomic transactional checkout procedure.

---

## Main Functionalities

- **Editorial Luxury Storefront**: Full-width parallax hero banner, curated featured fragrances, category showcases (`Men`, `Women`, `Unisex`, `Luxury & Gift`), new arrivals, signature extraits, brand storytelling (`Every fragrance tells a story.`), scent family discovery, and gift coffret highlights.
- **24 Original ÉLORA Fragrances**: Stored in and retrieved directly from Supabase PostgreSQL with top, heart, and base notes, bottle sizes, PKR pricing, real-time inventory counts, and out-of-stock indicators (`Bergamot Noir` begins at zero stock to demonstrate sold-out handling).
- **Interactive Shop & Quick Preview**: Live search across names, notes, and descriptions; category, scent family, and PKR price-band filters; sorting by newest arrivals, price, or featured status; quick preview modal; and dedicated product detail pages with related pairings.
- **Real Supabase Authentication**: Client registration (with full name & email confirmation support), sign-in/sign-out, persistent sessions, password visibility toggles, editable user profile, and route protection for checkout and order history.
- **Persistent Cart & Animated Drawer**: Authenticated shopping bags stored in Supabase `cart_items` with unique `(user_id, product_id)` enforcement, live quantity steppers, item removal, and automatic subtotal calculation.
- **Atomic Transactional Checkout (`process_checkout` RPC)**: Executes in a single PostgreSQL transaction—verifies caller identity, locks inventory rows (`FOR UPDATE`), validates stock availability, calculates totals server-side from authoritative catalog prices, creates the order and line items, deducts stock, and clears the user's cart.
- **Order Confirmation & History**: Displays official order numbers (`ELR-...`), delivery destination, Cash on Delivery payment method, and itemized receipts scoped strictly to the authenticated owner via RLS.
- **Role-Protected Admin Dashboard (`/admin`)**: Luxury editorial control console protected by `admin_roles` and PostgreSQL Row Level Security, featuring live telemetry KPIs, interactive revenue/order charts, best-selling fragrance rankings, complete product CRUD (with safe archive-on-order-reference and Supabase Storage uploads), order fulfillment status updates with stock restoration, customer spend histories, and rapid inventory adjustments.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, React Router DOM, Tailwind CSS v4, Framer Motion (`motion/react`), Lucide Icons
- **Backend & Database**: Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), PL/pgSQL RPC (`process_checkout`)
- **Deployment**: Vercel (`vercel.json` SPA rewrites & security headers)

---

## Database Structure

Defined completely in [`database.sql`](./database.sql):

1. `public.products` — 24 seeded fragrances (`id`, `slug`, `name`, `description`, `category`, `fragrance_family`, `top_notes`, `middle_notes`, `base_notes`, `bottle_size`, `price`, `stock`, `image_url`, `featured`, `archived`, `created_at`).
2. `public.profiles` — User profiles linked to `auth.users(id)` via `on_auth_user_created` trigger (`id`, `full_name`, `created_at`).
3. `public.admin_roles` — Protected administrator assignments linked to `auth.users(id)` (`user_id`, `role`, `assigned_at`); client writes are blocked by RLS.
4. `public.cart_items` — Persistent cart rows with `UNIQUE (user_id, product_id)` constraint (`id`, `user_id`, `product_id`, `quantity`, `created_at`).
5. `public.orders` — Confirmed customer orders (`id`, `order_number`, `user_id`, `customer_name`, `address`, `city`, `total_amount`, `status`, `payment_method`, `created_at`).
6. `public.order_items` — Snapshotted purchase line items (`id`, `order_id`, `product_id`, `product_name`, `quantity`, `unit_price`).

### CRUD Operations Implemented

- **CREATE**: Register user accounts & profiles; insert items into `cart_items`; create `orders` and `order_items` atomically via `process_checkout`.
- **READ**: Fetch 24 products (`products`), authenticated cart items joined with product metadata (`cart_items`), user profile (`profiles`), and personal orders (`orders` + `order_items`).
- **UPDATE**: Update user full name (`profiles`); increment/decrement quantities (`cart_items`); decrement product stock atomically during checkout (`products.stock`).
- **DELETE**: Remove individual cart items (`cart_items`); clear the entire user cart upon successful checkout.

---

## Local Installation

1. **Clone the repository** and install dependencies:
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`**:
   ```bash
   cp .env.example .env
   ```
   Fill in your Supabase project credentials (never commit `.env` to Git):
   ```env
   VITE_SUPABASE_URL="https://your-project-id.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-supabase-publishable-anon-key"
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Verify production build**:
   ```bash
   npm run build
   ```

---

## Supabase Setup & Executing `database.sql`

1. Create a new project in [Supabase](https://supabase.com) named **ELORA**.
2. Open **SQL Editor** inside your Supabase Dashboard.
3. Copy the entire contents of [`database.sql`](./database.sql) and click **Run**.
   - This creates all 5 tables, foreign keys, constraints, indexes, Row Level Security policies, the `handle_new_user` profile trigger, the `process_checkout` RPC function, and seeds all 24 ÉLORA fragrances.
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / publishable key** → `VITE_SUPABASE_ANON_KEY`
5. *(Optional for local university testing)*: Under **Authentication → Providers → Email**, you can toggle **Confirm email** on or off depending on whether you want instant login after registration or email verification links. Both modes are supported by the UI.

---

## GitHub & Vercel Deployment

### GitHub Setup

1. Ensure `.env` is ignored (`.gitignore` already excludes `.env*` while keeping `.env.example`).
2. Initialize and push to a public GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: ÉLORA luxury fragrance e-commerce platform"
   git branch -M main
   git remote add origin https://github.com/<your-username>/elora-fragrance.git
   git push -u origin main
   ```

### Vercel Deployment

1. Import your GitHub repository into [Vercel](https://vercel.com).
2. Vercel auto-detects **Vite** (`npm run build`, output directory `dist`). Client-side routing is pre-configured via [`vercel.json`](./vercel.json).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. Update **Authentication → URL Configuration → Site URL** in Supabase to match your live Vercel domain so email confirmation links redirect cleanly.

---

## Admin Dashboard Setup (Existing Supabase Databases)

If your Supabase database is already live with existing products, customers, and orders, apply the non-destructive migration instead of re-running `database.sql`:

1. Open **Supabase Dashboard → SQL Editor**, paste the contents of [`admin_migration.sql`](./admin_migration.sql), and click **Run**.
   - Preserves all existing tables, seed products, orders, and `process_checkout`.
   - Creates `public.admin_roles`, `public.is_admin()`, admin RLS policies, the `product-images` storage bucket, and administrative RPC functions (`admin_get_dashboard_stats`, `admin_delete_or_archive_product`, `admin_update_order_status`, `admin_get_customers`).
2. Register or locate your own user account under **Authentication → Users** and copy your **User UID**.
3. Assign administrator privileges manually in the **SQL Editor** (replace the UUID with your User UID):
   ```sql
   INSERT INTO public.admin_roles (user_id, role)
   VALUES ('YOUR-SUPABASE-USER-UUID', 'super_admin')
   ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;
   ```
4. Sign in to the website with that account. An **Admin Dashboard** card will appear on `/account`, and you can navigate directly to `/admin`.

