-- ============================================================================
-- ÉLORA — The Art of Fragrance
-- Safe Incremental Admin Dashboard & RBAC Migration (admin_migration.sql)
-- ============================================================================
-- Safe to run on an existing ÉLORA Supabase database.
-- Does NOT drop, delete, or recreate existing products, profiles, carts, or orders.

-- 1. Add non-destructive archive support to products
-- ----------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_products_archived
  ON public.products(archived);

-- 2. Protected Admin Roles Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  assigned_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.admin_roles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their own admin role" ON public.admin_roles;
CREATE POLICY "Users can read their own admin role"
  ON public.admin_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Note: No INSERT, UPDATE, or DELETE grants or policies exist on admin_roles for
-- anon or authenticated roles. Normal users can never self-assign admin privileges.

-- 3. Secure Admin Role-Checking Function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.admin_roles
      WHERE user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- 4. Row Level Security Policies & Least-Privilege Grants
-- ----------------------------------------------------------------------------
-- Reset table privileges explicitly so no unintended anon/authenticated grants persist.
REVOKE ALL ON public.products, public.profiles, public.cart_items, public.orders, public.order_items FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE ON public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT SELECT ON public.orders, public.order_items TO authenticated;

-- Ensure RLS is enabled across all core tables
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Products: public reads only active products; admins read/insert/update all products.
-- Direct DELETE is revoked; deletion/archiving must go through admin_delete_or_archive_product().
DROP POLICY IF EXISTS "Products are viewable by everyone" ON public.products;
CREATE POLICY "Products are viewable by everyone"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (archived = false OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;

-- Profiles: keep owner policies intact; allow admins to view customer profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Cart items: owners can manage only their own shopping bag rows
DROP POLICY IF EXISTS "Users can view their own cart items" ON public.cart_items;
CREATE POLICY "Users can view their own cart items"
  ON public.cart_items
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add items to their own cart" ON public.cart_items;
CREATE POLICY "Users can add items to their own cart"
  ON public.cart_items
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own cart items" ON public.cart_items;
CREATE POLICY "Users can update their own cart items"
  ON public.cart_items
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove items from their own cart" ON public.cart_items;
CREATE POLICY "Users can remove items from their own cart"
  ON public.cart_items
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Orders: owners view own; admins view all.
-- Direct INSERT/UPDATE/DELETE are revoked; orders are created via process_checkout()
-- and status updates must go exclusively through admin_update_order_status().
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Users can view their own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update order status" ON public.orders;

-- Order Items: owners view own; admins view all
DROP POLICY IF EXISTS "Users can view their own order items" ON public.order_items;
CREATE POLICY "Users can view their own order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_items.order_id
        AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins can view all order items" ON public.order_items;
CREATE POLICY "Admins can view all order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 5. Preserve process_checkout while preventing checkout of archived items
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_checkout(
  p_customer_name text,
  p_address text,
  p_city text,
  p_payment_method text DEFAULT 'Cash on Delivery'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_customer_name text;
  v_address text;
  v_city text;
  v_payment_method text;
  v_total_amount integer := 0;
  v_item_count integer := 0;
  v_order_id uuid;
  v_order_number text;
  v_created_at timestamptz;
  v_row record;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to place an order.';
  END IF;

  -- Serialize concurrent checkout attempts for the same authenticated user
  PERFORM pg_advisory_xact_lock(
    ('x' || substr(replace(v_user_id::text, '-', ''), 1, 16))::bit(64)::bigint
  );

  v_customer_name := trim(COALESCE(p_customer_name, ''));
  v_address := trim(COALESCE(p_address, ''));
  v_city := trim(COALESCE(p_city, ''));
  v_payment_method := COALESCE(NULLIF(trim(p_payment_method), ''), 'Cash on Delivery');

  IF char_length(v_customer_name) < 2 THEN
    RAISE EXCEPTION 'Please provide a valid recipient full name.';
  END IF;

  IF char_length(v_address) < 5 THEN
    RAISE EXCEPTION 'Please provide a complete delivery address.';
  END IF;

  IF char_length(v_city) < 2 THEN
    RAISE EXCEPTION 'Please provide a valid delivery city.';
  END IF;

  IF v_payment_method <> 'Cash on Delivery' THEN
    RAISE EXCEPTION 'Only Cash on Delivery is supported for this demonstration store.';
  END IF;

  FOR v_row IN
    SELECT
      ci.product_id,
      ci.quantity,
      p.name AS product_name,
      p.price AS unit_price,
      p.stock AS available_stock,
      p.archived AS is_archived
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.user_id = v_user_id
    ORDER BY ci.product_id
    FOR UPDATE OF ci, p
  LOOP
    v_item_count := v_item_count + 1;

    IF v_row.is_archived THEN
      RAISE EXCEPTION '% is no longer available for purchase.', v_row.product_name;
    END IF;

    IF v_row.quantity <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for %.', v_row.product_name;
    END IF;

    IF v_row.available_stock < v_row.quantity THEN
      IF v_row.available_stock = 0 THEN
        RAISE EXCEPTION '% is currently out of stock.', v_row.product_name;
      ELSE
        RAISE EXCEPTION 'Only % unit(s) of % remain in stock.', v_row.available_stock, v_row.product_name;
      END IF;
    END IF;

    v_total_amount := v_total_amount + (v_row.unit_price * v_row.quantity);
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'Your shopping bag is empty.';
  END IF;

  v_order_number := 'ELR-' || to_char(now() AT TIME ZONE 'UTC', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number,
    user_id,
    customer_name,
    address,
    city,
    total_amount,
    status,
    payment_method
  )
  VALUES (
    v_order_number,
    v_user_id,
    v_customer_name,
    v_address,
    v_city,
    v_total_amount,
    'Confirmed',
    v_payment_method
  )
  RETURNING id, created_at INTO v_order_id, v_created_at;

  FOR v_row IN
    SELECT
      ci.product_id,
      ci.quantity,
      p.name AS product_name,
      p.price AS unit_price
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.user_id = v_user_id
    ORDER BY ci.product_id
  LOOP
    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      quantity,
      unit_price
    )
    VALUES (
      v_order_id,
      v_row.product_id,
      v_row.product_name,
      v_row.quantity,
      v_row.unit_price
    );

    UPDATE public.products
    SET stock = stock - v_row.quantity
    WHERE id = v_row.product_id
      AND archived = false
      AND stock >= v_row.quantity;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock for % during checkout.', v_row.product_name;
    END IF;
  END LOOP;

  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total_amount,
    'status', 'Confirmed',
    'payment_method', v_payment_method,
    'created_at', v_created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.process_checkout(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.process_checkout(text, text, text, text) TO authenticated;

-- 6. Secure Administrative RPC Functions
-- ----------------------------------------------------------------------------

-- 6a. Live Dashboard Statistics, Sales Series, Best Sellers & Recent Orders
CREATE OR REPLACE FUNCTION public.admin_get_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_products integer;
  v_archived_products integer;
  v_total_customers integer;
  v_total_orders integer;
  v_total_revenue bigint;
  v_pending_orders integer;
  v_delivered_orders integer;
  v_low_stock_products integer;
  v_out_of_stock_products integer;
  v_recent_orders jsonb;
  v_sales_series jsonb;
  v_best_selling jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges are required.';
  END IF;

  SELECT COUNT(*) INTO v_total_products FROM public.products WHERE archived = false;
  SELECT COUNT(*) INTO v_archived_products FROM public.products WHERE archived = true;
  SELECT COUNT(*) INTO v_total_customers FROM public.profiles;
  SELECT COUNT(*) INTO v_total_orders FROM public.orders;

  SELECT COALESCE(SUM(total_amount), 0)
  INTO v_total_revenue
  FROM public.orders
  WHERE status <> 'Cancelled';

  SELECT COUNT(*)
  INTO v_pending_orders
  FROM public.orders
  WHERE status IN ('Confirmed', 'Preparing', 'Dispatched');

  SELECT COUNT(*)
  INTO v_delivered_orders
  FROM public.orders
  WHERE status = 'Delivered';

  SELECT COUNT(*)
  INTO v_low_stock_products
  FROM public.products
  WHERE archived = false AND stock > 0 AND stock <= 5;

  SELECT COUNT(*)
  INTO v_out_of_stock_products
  FROM public.products
  WHERE archived = false AND stock = 0;

  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  INTO v_recent_orders
  FROM (
    SELECT
      o.id,
      o.order_number,
      o.customer_name,
      o.city,
      o.total_amount,
      o.status,
      o.created_at,
      (SELECT COALESCE(SUM(oi.quantity), 0) FROM public.order_items oi WHERE oi.order_id = o.id) AS item_count
    FROM public.orders o
    ORDER BY o.created_at DESC
    LIMIT 6
  ) r;

  SELECT COALESCE(jsonb_agg(row_to_json(s) ORDER BY s.day ASC), '[]'::jsonb)
  INTO v_sales_series
  FROM (
    SELECT
      to_char(date_trunc('day', o.created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
      to_char(date_trunc('day', o.created_at AT TIME ZONE 'UTC'), 'Mon DD') AS label,
      COUNT(*)::integer AS orders_count,
      COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0)::bigint AS revenue
    FROM public.orders o
    GROUP BY date_trunc('day', o.created_at AT TIME ZONE 'UTC')
    ORDER BY date_trunc('day', o.created_at AT TIME ZONE 'UTC') DESC
    LIMIT 14
  ) s;

  SELECT COALESCE(jsonb_agg(row_to_json(b)), '[]'::jsonb)
  INTO v_best_selling
  FROM (
    SELECT
      oi.product_id,
      oi.product_name,
      SUM(oi.quantity)::integer AS units_sold,
      SUM(oi.quantity * oi.unit_price)::bigint AS revenue,
      p.image_url,
      p.category
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    LEFT JOIN public.products p ON p.id = oi.product_id
    WHERE o.status <> 'Cancelled'
    GROUP BY oi.product_id, oi.product_name, p.image_url, p.category
    ORDER BY units_sold DESC, revenue DESC
    LIMIT 5
  ) b;

  RETURN jsonb_build_object(
    'total_products', v_total_products,
    'archived_products', v_archived_products,
    'total_customers', v_total_customers,
    'total_orders', v_total_orders,
    'total_revenue', v_total_revenue,
    'pending_orders', v_pending_orders,
    'delivered_orders', v_delivered_orders,
    'low_stock_products', v_low_stock_products,
    'out_of_stock_products', v_out_of_stock_products,
    'recent_orders', v_recent_orders,
    'sales_series', v_sales_series,
    'best_selling_perfumes', v_best_selling
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_dashboard_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_dashboard_stats() TO authenticated;

-- 6b. Safe Delete or Archive Product (preserves order_items integrity)
CREATE OR REPLACE FUNCTION public.admin_delete_or_archive_product(p_product_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_orders boolean;
  v_exists boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges are required.';
  END IF;

  IF p_product_id IS NULL THEN
    RAISE EXCEPTION 'Product ID is required.';
  END IF;

  -- Lock the product row to serialize safely with concurrent checkouts
  SELECT true
  INTO v_exists
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT COALESCE(v_exists, false) THEN
    RAISE EXCEPTION 'Product not found.';
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.order_items WHERE product_id = p_product_id)
  INTO v_has_orders;

  IF v_has_orders THEN
    UPDATE public.products
    SET archived = true, featured = false
    WHERE id = p_product_id;

    DELETE FROM public.cart_items
    WHERE product_id = p_product_id;

    RETURN jsonb_build_object(
      'action', 'archived',
      'product_id', p_product_id,
      'reason', 'Referenced by historical orders; archived to preserve order records.'
    );
  ELSE
    DELETE FROM public.products
    WHERE id = p_product_id;

    RETURN jsonb_build_object(
      'action', 'deleted',
      'product_id', p_product_id,
      'reason', 'Permanently deleted.'
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_or_archive_product(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_or_archive_product(uuid) TO authenticated;

-- 6c. Order Status Update with Inventory Consistency
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_status text;
  v_item record;
  v_available integer;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges are required.';
  END IF;

  IF p_order_id IS NULL THEN
    RAISE EXCEPTION 'Order ID is required.';
  END IF;

  IF p_status IS NULL OR p_status NOT IN ('Confirmed', 'Preparing', 'Dispatched', 'Delivered', 'Cancelled') THEN
    RAISE EXCEPTION 'Unsupported order status: %', COALESCE(p_status, 'NULL');
  END IF;

  SELECT status
  INTO v_current_status
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF v_current_status IS NULL THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_current_status = p_status THEN
    RETURN jsonb_build_object('order_id', p_order_id, 'status', p_status);
  END IF;

  -- Restore inventory when moving from an active status to Cancelled
  IF v_current_status <> 'Cancelled' AND p_status = 'Cancelled' THEN
    FOR v_item IN
      SELECT product_id, quantity
      FROM public.order_items
      WHERE order_id = p_order_id
      ORDER BY product_id
    LOOP
      PERFORM 1
      FROM public.products
      WHERE id = v_item.product_id
      FOR UPDATE;

      UPDATE public.products
      SET stock = stock + v_item.quantity
      WHERE id = v_item.product_id;
    END LOOP;
  -- Re-deduct inventory if restoring an order out of Cancelled
  ELSIF v_current_status = 'Cancelled' AND p_status <> 'Cancelled' THEN
    FOR v_item IN
      SELECT oi.product_id, oi.quantity, oi.product_name
      FROM public.order_items oi
      WHERE oi.order_id = p_order_id
      ORDER BY oi.product_id
    LOOP
      SELECT stock INTO v_available
      FROM public.products
      WHERE id = v_item.product_id
      FOR UPDATE;

      IF v_available IS NULL OR v_available < v_item.quantity THEN
        RAISE EXCEPTION 'Insufficient stock to reinstate %.', v_item.product_name;
      END IF;

      UPDATE public.products
      SET stock = stock - v_item.quantity
      WHERE id = v_item.product_id;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET status = p_status
  WHERE id = p_order_id;

  RETURN jsonb_build_object('order_id', p_order_id, 'status', p_status);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(uuid, text) TO authenticated;

-- 6d. Registered Customers Summary (Profiles + Order Totals, never exposing credentials)
CREATE OR REPLACE FUNCTION public.admin_get_customers()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customers jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges are required.';
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(c)), '[]'::jsonb)
  INTO v_customers
  FROM (
    SELECT
      pr.id,
      pr.full_name,
      pr.created_at,
      COUNT(o.id)::integer AS total_orders,
      COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0)::bigint AS total_spending,
      EXISTS (SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = pr.id) AS is_admin
    FROM public.profiles pr
    LEFT JOIN public.orders o ON o.user_id = pr.id
    GROUP BY pr.id, pr.full_name, pr.created_at
    ORDER BY pr.created_at DESC
  ) c;

  RETURN v_customers;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_customers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_customers() TO authenticated;

-- 7. Supabase Storage Bucket for Admin Product Image Uploads
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'product-images',
    'product-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
  ON CONFLICT (id) DO NOTHING;

  DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
  CREATE POLICY "Public read product images"
    ON storage.objects
    FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'product-images');

  DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
  CREATE POLICY "Admins upload product images"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

  DROP POLICY IF EXISTS "Admins update product images" ON storage.objects;
  CREATE POLICY "Admins update product images"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id = 'product-images' AND public.is_admin())
    WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

  DROP POLICY IF EXISTS "Admins delete product images" ON storage.objects;
  CREATE POLICY "Admins delete product images"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'product-images' AND public.is_admin());
EXCEPTION
  WHEN undefined_table OR insufficient_privilege THEN
    NULL;
END $$;

-- ============================================================================
-- 8. MANUAL ADMIN ASSIGNMENT COMMAND (Run separately with your User UUID)
-- ============================================================================
-- Find your Supabase User ID under: Authentication -> Users -> User UID
-- Then execute this command manually in the SQL Editor (replace the UUID):
--
-- INSERT INTO public.admin_roles (user_id, role)
-- VALUES ('00000000-0000-0000-0000-000000000000', 'super_admin')
-- ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;
-- ============================================================================
