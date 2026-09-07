/*
# Add background image column to restaurants

1. Modified Tables
- `restaurants` — add `background_image_url` (text, nullable) to store the
  client home page background image uploaded by the restaurateur.
2. Security
- No RLS policy changes. The column is readable through existing SELECT
  policies and writable through existing UPDATE policies on `restaurants`.
*/

ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS background_image_url text;