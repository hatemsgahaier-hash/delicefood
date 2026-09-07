-- ===== SAUCES =====
CREATE TABLE IF NOT EXISTS sauces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ===== PRODUCT_SAUCES =====
CREATE TABLE IF NOT EXISTS product_sauces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sauce_id uuid NOT NULL REFERENCES sauces(id) ON DELETE CASCADE
);

-- Enable RLS
ALTER TABLE sauces ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_sauces ENABLE ROW LEVEL SECURITY;

-- ===== SAUCES RLS =====
DROP POLICY IF EXISTS "sauces_select_all" ON sauces;
CREATE POLICY "sauces_select_all" ON sauces FOR SELECT
  TO authenticated USING (true);
DROP POLICY IF EXISTS "sauces_insert_owner" ON sauces;
CREATE POLICY "sauces_insert_owner" ON sauces FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = sauces.restaurant_id AND restaurants.owner_id = auth.uid())
  );
DROP POLICY IF EXISTS "sauces_update_owner" ON sauces;
CREATE POLICY "sauces_update_owner" ON sauces FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = sauces.restaurant_id AND restaurants.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = sauces.restaurant_id AND restaurants.owner_id = auth.uid())
  );
DROP POLICY IF EXISTS "sauces_delete_owner" ON sauces;
CREATE POLICY "sauces_delete_owner" ON sauces FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = sauces.restaurant_id AND restaurants.owner_id = auth.uid())
  );

-- ===== PRODUCT_SAUCES RLS =====
DROP POLICY IF EXISTS "product_sauces_select_all" ON product_sauces;
CREATE POLICY "product_sauces_select_all" ON product_sauces FOR SELECT
  TO authenticated USING (true);
DROP POLICY IF EXISTS "product_sauces_insert_owner" ON product_sauces;
CREATE POLICY "product_sauces_insert_owner" ON product_sauces FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM products JOIN restaurants ON restaurants.id = products.restaurant_id
      WHERE products.id = product_sauces.product_id AND restaurants.owner_id = auth.uid())
  );
DROP POLICY IF EXISTS "product_sauces_delete_owner" ON product_sauces;
CREATE POLICY "product_sauces_delete_owner" ON product_sauces FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM products JOIN restaurants ON restaurants.id = products.restaurant_id
      WHERE products.id = product_sauces.product_id AND restaurants.owner_id = auth.uid())
  );

-- Add sauces column to cart_items and order_items (mirrors drinks)
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS sauces jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS sauces jsonb NOT NULL DEFAULT '[]'::jsonb;
