/*
# Add auto-accept setting for restaurants

1. Changes
- Add `auto_accept_orders` boolean column to `restaurants` table, default false.
- Create a trigger `auto_accept_new_orders` that fires AFTER INSERT on `orders`:
  when the related restaurant has `auto_accept_orders = true`, the new order's
  status is updated from 'pending' to 'preparing' automatically.
- This lets restaurateurs toggle automatic acceptance so incoming orders skip
  the manual "Accept" step and go straight to "En préparation".
- When the toggle is off, the normal manual workflow applies (no change).

2. Security
- No RLS policy changes. The trigger runs with definer privileges via SECURITY DEFINER
  so it can update the order row regardless of the caller's role.
- The function only updates the status of the newly inserted order, scoped by its id.

3. Notes
- Idempotent: uses IF NOT EXISTS for the column addition and DROP IF EXISTS for the trigger/function.
- The trigger only fires on INSERT, so existing orders are unaffected.
*/

ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS auto_accept_orders boolean NOT NULL DEFAULT false;

DROP TRIGGER IF EXISTS auto_accept_new_orders ON orders;
DROP FUNCTION IF EXISTS auto_accept_new_order();

CREATE FUNCTION auto_accept_new_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE orders
    SET status = 'preparing'
    WHERE id = NEW.id
      AND NEW.status = 'pending'
      AND EXISTS (
        SELECT 1 FROM restaurants
        WHERE id = NEW.restaurant_id
          AND auto_accept_orders = true
      );
  RETURN NEW;
END;
$$;

CREATE TRIGGER auto_accept_new_orders
  AFTER INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION auto_accept_new_order();
