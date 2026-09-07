-- Add delivery settings to restaurants
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS min_delivery_amount numeric(10,2) NOT NULL DEFAULT 0;

-- Add ingredients column to cart_items and order_items (selected ingredient names per item)
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS ingredients jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS ingredients jsonb NOT NULL DEFAULT '[]'::jsonb;
