/*
# Add start page theme image to restaurants

1. Modified Tables
- `restaurants`: added `start_page_image_url` (text, nullable) — URL of the theme image
  displayed on the client start page (the first screen clients see before ordering).
2. Security
- No RLS policy changes needed; the column inherits existing restaurant policies.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'restaurants' AND column_name = 'start_page_image_url'
  ) THEN
    ALTER TABLE restaurants ADD COLUMN start_page_image_url text;
  END IF;
END $$;
