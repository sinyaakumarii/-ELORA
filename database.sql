-- ============================================================================
-- ÉLORA — The Art of Fragrance
-- Complete PostgreSQL / Supabase Backend Schema, Security Policies, RPC & Seed
-- ============================================================================
-- Execute this script in your Supabase SQL Editor (Dashboard -> SQL Editor).
-- It is safe to run on a new Supabase project and reproduces the full backend.

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tables
-- ----------------------------------------------------------------------------

-- Products catalog
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('Men', 'Women', 'Unisex', 'Luxury & Gift')),
  fragrance_family text NOT NULL CHECK (fragrance_family IN ('Oud & Woods', 'Floral Bouquet', 'Amber & Resin', 'Fresh Citrus & Musk')),
  top_notes text NOT NULL,
  middle_notes text NOT NULL,
  base_notes text NOT NULL,
  bottle_size text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url text NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Customer profiles linked to Supabase Auth users
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Persistent authenticated shopping cart (one row per user + product)
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cart_items_user_product_unique UNIQUE (user_id, product_id)
);

-- Customer orders
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  address text NOT NULL CHECK (char_length(trim(address)) >= 5),
  city text NOT NULL CHECK (char_length(trim(city)) >= 2),
  total_amount integer NOT NULL CHECK (total_amount >= 0),
  status text NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Preparing', 'Dispatched', 'Delivered', 'Cancelled')),
  payment_method text NOT NULL DEFAULT 'Cash on Delivery',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Line items captured at purchase time
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price integer NOT NULL CHECK (unit_price >= 0)
);

-- 3. Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_family ON public.products(fragrance_family);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(featured) WHERE featured = true;
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON public.cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id_created ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- 4. Permissions & Row Level Security (RLS)
-- ----------------------------------------------------------------------------
REVOKE ALL ON public.products, public.profiles, public.cart_items, public.orders, public.order_items FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT SELECT ON public.orders, public.order_items TO authenticated;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Products policies: everyone can read products; no client writes allowed
DROP POLICY IF EXISTS "Products are viewable by everyone" ON public.products;
CREATE POLICY "Products are viewable by everyone"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Profiles policies: users can only read and modify their own profile
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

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

-- Cart items policies: users can only CRUD their own cart rows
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

-- Orders policies: users can only view their own orders; creation happens via RPC
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Users can view their own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Order items policies: users can only view line items belonging to their own orders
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

-- 5. Profile Creation Trigger on Sign-Up
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
BEGIN
  v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  IF v_full_name IS NULL THEN
    v_full_name := COALESCE(NULLIF(split_part(NEW.email, '@', 1), ''), 'ÉLORA Client');
  END IF;

  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, v_full_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 6. Atomic Transactional Checkout RPC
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
  -- 1. Verify authenticated caller
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to place an order.';
  END IF;

  -- 2. Validate delivery details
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

  -- 3. Lock product inventory rows in deterministic order and compute server-side total
  FOR v_row IN
    SELECT
      ci.product_id,
      ci.quantity,
      p.name AS product_name,
      p.price AS unit_price,
      p.stock AS available_stock
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.user_id = v_user_id
    ORDER BY ci.product_id
    FOR UPDATE OF p
  LOOP
    v_item_count := v_item_count + 1;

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

  -- 4. Create the order record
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

  -- 5. Snapshot order line items and deduct product stock atomically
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
    WHERE id = v_row.product_id;
  END LOOP;

  -- 6. Clear the authenticated user's cart
  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  -- 7. Return order summary payload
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

-- 7. Seed Data: 24 ÉLORA Luxury Fragrances
-- ----------------------------------------------------------------------------
INSERT INTO public.products (
  slug, name, description, category, fragrance_family,
  top_notes, middle_notes, base_notes, bottle_size,
  price, stock, image_url, featured, created_at
)
VALUES
  -- Men's Collection (6)
  (
    'midnight-oud',
    'Midnight Oud',
    'An evocative nocturnal portrait carved from aged Assam agarwood, smoked saffron threads, and black leather. Designed for commanding evening presence with remarkable longevity.',
    'Men',
    'Oud & Woods',
    'Black Saffron, Pink Pepper, Calabrian Bergamot',
    'Smoked Agarwood, Turkish Rose, Roasted Cardamom',
    'Dark Leather, Labdanum Resin, Vetiver Root',
    '100 ml Eau de Parfum',
    4500,
    14,
    '/images/products/midnight-oud.jpg',
    true,
    now() - interval '22 days'
  ),
  (
    'noir-intense',
    'Noir Intense',
    'Crisp dark elegance balanced between crushed juniper berry, roasted tonka, and dry charcoal cedar. Sharp, tailored, and unmistakably modern.',
    'Men',
    'Oud & Woods',
    'Crushed Juniper, Black Cardamom, Grapefruit Zest',
    'Violet Leaf, Clary Sage, Nutmeg',
    'Charred Cedarwood, Roasted Tonka Bean, Oakmoss',
    '100 ml Eau de Parfum',
    3800,
    18,
    '/images/products/noir-intense.jpg',
    false,
    now() - interval '19 days'
  ),
  (
    'royal-amber',
    'Royal Amber',
    'Molten golden resin wrapped in spiced rum accord, Moroccan cinnamon, and warm benzoin tears. Opulent yet disciplined on warm skin.',
    'Men',
    'Amber & Resin',
    'Bitter Orange, Cinnamon Bark, Elemi',
    'Golden Amber, Incense Smoke, Nutmeg',
    'Siam Benzoin, Madagascar Vanilla, Patchouli Heart',
    '100 ml Eau de Parfum',
    4200,
    12,
    '/images/products/royal-amber.jpg',
    true,
    now() - interval '14 days'
  ),
  (
    'ocean-mist',
    'Ocean Mist',
    'A bracing coastal breeze suspended over mineral driftwood, sea salt crystals, and sun-bleached sage. Effortlessly crisp from dawn until dusk.',
    'Men',
    'Fresh Citrus & Musk',
    'Sea Salt Accord, Amalfi Lemon, Crushed Mint',
    'Coastal Sage, Blue Cypress, Neroli Blossom',
    'Mineral Driftwood, White Ambergris, Clean Musk',
    '100 ml Eau de Parfum',
    2950,
    22,
    '/images/products/ocean-mist.jpg',
    false,
    now() - interval '11 days'
  ),
  (
    'cedar-legacy',
    'Cedar Legacy',
    'Grounded in Atlas cedarwood and Haitian vetiver, softened by warm cashmere wood and nutmeg. An understated heirloom signature.',
    'Men',
    'Oud & Woods',
    'Mandarin Peel, Coriander Seed, Black Pepper',
    'Atlas Cedarwood, Cypress Needle, Orris Butter',
    'Haitian Vetiver, Cashmere Wood, Dry Amber',
    '100 ml Eau de Parfum',
    3500,
    9,
    '/images/products/cedar-legacy.jpg',
    false,
    now() - interval '8 days'
  ),
  (
    'imperial-musk',
    'Imperial Musk',
    'Velvety skin musk illuminated by black iris and silver frankincense. Intimate, refined, and deeply magnetic.',
    'Men',
    'Fresh Citrus & Musk',
    'Bergamot Rind, White Pepper, Aldehydes',
    'Black Iris, Silver Frankincense, Violet',
    'Imperial White Musk, Suede, Sandalwood',
    '100 ml Eau de Parfum',
    4900,
    5,
    '/images/products/imperial-musk.jpg',
    false,
    now() - interval '3 days'
  ),

  -- Women's Collection (6)
  (
    'velvet-rose',
    'Velvet Rose',
    'Centifolia roses harvested at first light, folded into crimson peony, dark plum nectar, and sheer cashmere musk.',
    'Women',
    'Floral Bouquet',
    'Blackcurrant Bud, Lychee Dew, Pink Pepper',
    'Grasse Centifolia Rose, Crimson Peony, Magnolia',
    'Cashmere Musk, White Cedar, Red Amber',
    '100 ml Eau de Parfum',
    3900,
    16,
    '/images/products/velvet-rose.jpg',
    true,
    now() - interval '21 days'
  ),
  (
    'bloom-essence',
    'Bloom Essence',
    'Sunlit orchard petals swirling with Sicilian neroli, white tea leaves, and dewy pear blossom. Luminous and weightless.',
    'Women',
    'Floral Bouquet',
    'Pear Blossom, Sicilian Bergamot, White Tea',
    'Orange Blossom, Freesia, Jasmine Sambac',
    'Sheer Musk, Blonde Woods, Heliotrope',
    '75 ml Eau de Parfum',
    3200,
    20,
    '/images/products/bloom-essence.jpg',
    false,
    now() - interval '17 days'
  ),
  (
    'golden-jasmine',
    'Golden Jasmine',
    'Opulent night-blooming jasmine steeped in golden wildflower honey, ylang-ylang, and creamy Mysore sandalwood.',
    'Women',
    'Floral Bouquet',
    'Crushed Mandarin, Saffron Mist, Cardamom',
    'Night-Blooming Jasmine, Ylang-Ylang, Tuberose',
    'Wildflower Honey, Mysore Sandalwood, Benzoin',
    '100 ml Eau de Parfum',
    4500,
    11,
    '/images/products/golden-jasmine.jpg',
    true,
    now() - interval '12 days'
  ),
  (
    'vanilla-eclat',
    'Vanilla Éclat',
    'Smoky Bourbon vanilla pod gilded with toasted almond blossom, warm cashmere, and salted caramel amber.',
    'Women',
    'Amber & Resin',
    'Toasted Almond, Bergamot Blossom, Pear',
    'Vanilla Orchid, Heliotrope, Jasmine Petals',
    'Bourbon Vanilla Pod, Warm Amber, Soft Sandalwood',
    '100 ml Eau de Parfum',
    3600,
    15,
    '/images/products/vanilla-eclat.jpg',
    false,
    now() - interval '9 days'
  ),
  (
    'peony-dreams',
    'Peony Dreams',
    'Silky pink peony and crisp white peach suspended over delicate rosewater and sunlit white musk.',
    'Women',
    'Floral Bouquet',
    'White Peach, Italian Lemon, Red Currant',
    'Pink Peony, Damask Rosewater, Lily of the Valley',
    'Clean White Musk, Cedarwood, Ambergris',
    '75 ml Eau de Parfum',
    3400,
    19,
    '/images/products/peony-dreams.jpg',
    false,
    now() - interval '5 days'
  ),
  (
    'rose-de-nuit',
    'Rose de Nuit',
    'A lush evening elixir where bruised Damascus rose meets velvet patchouli, incense smoke, and dark praline.',
    'Women',
    'Amber & Resin',
    'Dark Plum, Saffron, Black Cherry',
    'Damascus Rose, Geranium Bourbon, Incense',
    'Velvet Patchouli, Dark Praline, Oud Wood',
    '100 ml Extrait de Parfum',
    4800,
    8,
    '/images/products/rose-de-nuit.jpg',
    false,
    now() - interval '2 days'
  ),

  -- Unisex Collection (6)
  (
    'amber-silk',
    'Amber Silk',
    'Woven like fine raw silk over golden labdanum, warm cardamom, and creamy sandalwood. Seamless and enveloping.',
    'Unisex',
    'Amber & Resin',
    'Green Cardamom, Mandarin Zest, Coriander',
    'Golden Labdanum, Orris Root, Cinnamon Leaf',
    'Creamy Sandalwood, Vanilla Bean, Amber',
    '100 ml Eau de Parfum',
    4200,
    14,
    '/images/products/amber-silk.jpg',
    false,
    now() - interval '20 days'
  ),
  (
    'white-musk',
    'White Musk',
    'Pure pressed linen, pear skin, and powdery ambrette seed resting quietly against skin-warmed cedar.',
    'Unisex',
    'Fresh Citrus & Musk',
    'Ambrette Seed, Crisp Pear, Bergamot',
    'White Iris, Cotton Blossom, Jasmine Tea',
    'Skin Musk, Blonde Cedar, Clean Amber',
    '100 ml Eau de Parfum',
    3100,
    24,
    '/images/products/white-musk.jpg',
    false,
    now() - interval '15 days'
  ),
  (
    'santal-whisper',
    'Santal Whisper',
    'Meditative Australian sandalwood shaved thin alongside violet accord, crushed cardamom, and smoky papyrus.',
    'Unisex',
    'Oud & Woods',
    'Crushed Cardamom, Violet Leaf, Fig Milk',
    'Australian Sandalwood, Papyrus, Iris',
    'Virginia Cedar, Warm Leather, Ambroxan',
    '100 ml Eau de Parfum',
    4600,
    10,
    '/images/products/santal-whisper.jpg',
    true,
    now() - interval '10 days'
  ),
  (
    'bergamot-noir',
    'Bergamot Noir',
    'Sun-darkened Calabrian bergamot rind steeped with black tea leaves, vetiver, and smoky guaiac wood. Currently awaiting our next small-batch maceration.',
    'Unisex',
    'Fresh Citrus & Musk',
    'Dark Bergamot, Bitter Grapefruit, Ginger',
    'Smoked Black Tea, Petitgrain, Juniper',
    'Guaiac Wood, Vetiver, Mineral Musk',
    '100 ml Eau de Parfum',
    3750,
    0,
    '/images/products/bergamot-noir.jpg',
    false,
    now() - interval '7 days'
  ),
  (
    'desert-oud',
    'Desert Oud',
    'Sun-baked dune spices and myrrh resin meeting dry Arabian oud and golden saffron across vast evening horizons.',
    'Unisex',
    'Oud & Woods',
    'Red Saffron, Cumin Seed, Blood Orange',
    'Myrrh Resin, Dry Oud, Turkish Rose',
    'Smoked Frankincense, Ambergris, Birch Tar',
    '100 ml Extrait de Parfum',
    5200,
    7,
    '/images/products/desert-oud.jpg',
    false,
    now() - interval '4 days'
  ),
  (
    'citrus-reverie',
    'Citrus Reverie',
    'Sparkling yuzu, bitter orange blossom, and crushed basil leaves floating above airy white cedar.',
    'Unisex',
    'Fresh Citrus & Musk',
    'Japanese Yuzu, Bitter Orange, Crushed Basil',
    'Neroli, Verbena Leaf, Green Mandarin',
    'White Cedar, Vetiver, Clean Musk',
    '100 ml Eau de Parfum',
    2900,
    21,
    '/images/products/citrus-reverie.jpg',
    false,
    now() - interval '1 day'
  ),

  -- Luxury and Gift Collection (6)
  (
    'elora-signature',
    'ÉLORA Signature',
    'The foundational house creation: aged oud heart polished with centifolia rose, golden saffron, and molten ambergris.',
    'Luxury & Gift',
    'Amber & Resin',
    'Persian Saffron, Bergamot, Pink Pepper',
    'Centifolia Rose, Aged Agarwood, Jasmine',
    'Molten Ambergris, Mysore Sandalwood, Vanilla',
    '100 ml Extrait de Parfum',
    6500,
    9,
    '/images/products/elora-signature.jpg',
    true,
    now() - interval '18 days'
  ),
  (
    'golden-reserve',
    'Golden Reserve',
    'Macerated for six months in French oak, pairing rare amber resin with cognac-soaked vanilla and warm labdanum.',
    'Luxury & Gift',
    'Amber & Resin',
    'Aged Cognac Accord, Mandarin, Saffron',
    'Golden Labdanum, Spiced Honey, Iris Pallida',
    'Oak-Aged Vanilla, Benzoin, Dark Amber',
    '100 ml Extrait de Parfum',
    7200,
    6,
    '/images/products/golden-reserve.jpg',
    false,
    now() - interval '13 days'
  ),
  (
    'oud-royale',
    'Oud Royale',
    'Our deepest haute-parfumerie elixir built around wild-harvested oud oil, smoked rose, and sacred frankincense.',
    'Luxury & Gift',
    'Oud & Woods',
    'Black Cardamom, Elemi, Red Saffron',
    'Wild Agarwood, Smoked Damask Rose, Incense',
    'Sacred Frankincense, Black Amber, Castoreum Accord',
    '100 ml Pure Extrait',
    8000,
    5,
    '/images/products/oud-royale.jpg',
    false,
    now() - interval '6 days'
  ),
  (
    'discovery-gift-set',
    'Discovery Gift Set',
    'Five 10 ml travel atomisers housed in a burgundy presentation sleeve: Midnight Oud, Velvet Rose, Amber Silk, Santal Whisper, and ÉLORA Signature.',
    'Luxury & Gift',
    'Amber & Resin',
    'Bergamot, Saffron, Rose Petal, Cardamom',
    'Centifolia Rose, Sandalwood, Jasmine, Oud',
    'Golden Amber, White Musk, Cedarwood, Vanilla',
    '5 x 10 ml Discovery Coffret',
    3500,
    25,
    '/images/products/discovery-gift-set.jpg',
    false,
    now() - interval '16 days'
  ),
  (
    'the-velvet-collection',
    'The Velvet Collection',
    'Three 30 ml collector flacons nestled in deep burgundy velvet: Velvet Rose, Rose de Nuit, and Royal Amber.',
    'Luxury & Gift',
    'Floral Bouquet',
    'Blackcurrant, Dark Plum, Bitter Orange',
    'Centifolia Rose, Damascus Rose, Golden Amber',
    'Velvet Patchouli, Cashmere Musk, Benzoin',
    '3 x 30 ml Collector Coffret',
    6900,
    8,
    '/images/products/the-velvet-collection.jpg',
    false,
    now() - interval '3 days'
  ),
  (
    'elora-prestige-box',
    'ÉLORA Prestige Box',
    'The pinnacle house coffret featuring a 100 ml ÉLORA Signature Extrait, a 30 ml Midnight Oud travel flacon, and a bespoke brass funnel inside satin-lined burgundy velvet.',
    'Luxury & Gift',
    'Oud & Woods',
    'Persian Saffron, Calabrian Bergamot, Pink Pepper',
    'Centifolia Rose, Smoked Agarwood, Cardamom',
    'Molten Ambergris, Dark Leather, Mysore Sandalwood',
    '100 ml + 30 ml Prestige Coffret',
    9500,
    4,
    '/images/products/elora-prestige-box.jpg',
    true,
    now() - interval '12 hours'
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  fragrance_family = EXCLUDED.fragrance_family,
  top_notes = EXCLUDED.top_notes,
  middle_notes = EXCLUDED.middle_notes,
  base_notes = EXCLUDED.base_notes,
  bottle_size = EXCLUDED.bottle_size,
  price = EXCLUDED.price,
  stock = EXCLUDED.stock,
  image_url = EXCLUDED.image_url,
  featured = EXCLUDED.featured;
