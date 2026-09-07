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