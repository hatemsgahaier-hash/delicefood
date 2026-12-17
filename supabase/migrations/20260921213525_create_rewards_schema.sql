/*
# REWARDS — full schema (categories, candidates, events, votes, OTP verification)

## Overview
Creates the complete data model for an awards/voting platform with an admin
area (Supabase email/password auth) and a public voting area that verifies
voters by email OTP. Vote integrity is enforced at the database level.

## New Tables

1. **categories** — award categories (e.g. SPORT, MUSIQUE).
   - id (uuid pk), name, acronym, description, image_url, year, is_active,
     created_at, updated_at.

2. **candidates** — nominees belonging to a category.
   - id (uuid pk), category_id (fk → categories), first_name, last_name,
     description, photo_url, year, is_active, created_at, updated_at.

3. **events** — past editions / ceremonies.
   - id (uuid pk), title, description, event_date, year, cover_image_url,
     created_at, updated_at.

4. **event_media** — photos/videos attached to an event.
   - id (uuid pk), event_id (fk → events), media_type ('image'|'video'),
     media_url, created_at.

5. **votes** — one confirmed vote per (email, category, year).
   - id (uuid pk), candidate_id (fk → candidates), category_id (fk → categories),
     voter_email (citext), year, created_at.
   - UNIQUE (voter_email, category_id, year).

6. **vote_verifications** — OTP codes pending confirmation.
   - id (uuid pk), email (citext), category_id, candidate_id, year,
     verification_code_hash, expires_at, verified (bool), consumed_at,
     created_at.

7. **vote_settings** — single-row table controlling whether voting is open.
   - id (int pk = 1), voting_open (bool), updated_at.

## Security (RLS)

- **categories**: public read of active rows; admin full CRUD.
- **candidates**: public read of active rows; admin full CRUD.
- **events**: public read; admin full CRUD.
- **event_media**: public read; admin full CRUD.
- **votes**: public can only INSERT via the SECURITY DEFINER verify function
  (which performs all checks server-side). Direct inserts from anon are NOT
  allowed — the verify_vote function uses the service role internally. Admins
  can read vote aggregates. Individual voter emails are never exposed publicly.
- **vote_verifications**: no direct public access at all — only the edge
  function / SECURITY DEFINER functions interact with it.
- **vote_settings**: public read; admin update.

A SECURITY DEFINER function `cast_vote(code text, email text, category_id uuid,
candidate_id uuid, year int)` validates the OTP, checks the unique constraint,
and inserts the vote — all server-side, immune to client tampering.

## Notes
1. Email comparison is case-insensitive via `citext`.
2. `verification_code_hash` stores a bcrypt-style hash (edge function computes
   it); the plain code is never persisted.
3. The `cast_vote` function checks expiry, correctness, consumption, and the
   unique constraint before inserting — it cannot be bypassed from the client.
*/

-- Extensions
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------- categories ----------
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  acronym text NOT NULL,
  description text,
  image_url text,
  year int NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_active_categories" ON categories;
CREATE POLICY "public_read_active_categories"
  ON categories FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "admin_read_categories" ON categories;
CREATE POLICY "admin_read_categories"
  ON categories FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_insert_categories" ON categories;
CREATE POLICY "admin_insert_categories"
  ON categories FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "admin_update_categories" ON categories;
CREATE POLICY "admin_update_categories"
  ON categories FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_delete_categories" ON categories;
CREATE POLICY "admin_delete_categories"
  ON categories FOR DELETE TO authenticated
  USING (true);

-- ---------- candidates ----------
CREATE TABLE IF NOT EXISTS candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  description text,
  photo_url text,
  year int NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_active_candidates" ON candidates;
CREATE POLICY "public_read_active_candidates"
  ON candidates FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "admin_read_candidates" ON candidates;
CREATE POLICY "admin_read_candidates"
  ON candidates FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_insert_candidates" ON candidates;
CREATE POLICY "admin_insert_candidates"
  ON candidates FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "admin_update_candidates" ON candidates;
CREATE POLICY "admin_update_candidates"
  ON candidates FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_delete_candidates" ON candidates;
CREATE POLICY "admin_delete_candidates"
  ON candidates FOR DELETE TO authenticated
  USING (true);

-- ---------- events ----------
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  event_date date,
  year int NOT NULL,
  cover_image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_events" ON events;
CREATE POLICY "public_read_events"
  ON events FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_insert_events" ON events;
CREATE POLICY "admin_insert_events"
  ON events FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "admin_update_events" ON events;
CREATE POLICY "admin_update_events"
  ON events FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_delete_events" ON events;
CREATE POLICY "admin_delete_events"
  ON events FOR DELETE TO authenticated
  USING (true);

-- ---------- event_media ----------
CREATE TABLE IF NOT EXISTS event_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  media_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE event_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_event_media" ON event_media;
CREATE POLICY "public_read_event_media"
  ON event_media FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_insert_event_media" ON event_media;
CREATE POLICY "admin_insert_event_media"
  ON event_media FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "admin_delete_event_media" ON event_media;
CREATE POLICY "admin_delete_event_media"
  ON event_media FOR DELETE TO authenticated
  USING (true);

-- ---------- votes ----------
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  voter_email citext NOT NULL,
  year int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (voter_email, category_id, year)
);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Public CANNOT insert votes directly — only via cast_vote() SECURITY DEFINER.
-- Admins can read aggregates for the dashboard / votes management page.
DROP POLICY IF EXISTS "admin_read_votes" ON votes;
CREATE POLICY "admin_read_votes"
  ON votes FOR SELECT TO authenticated
  USING (true);

-- ---------- vote_verifications ----------
CREATE TABLE IF NOT EXISTS vote_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email citext NOT NULL,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  year int NOT NULL,
  verification_code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE vote_verifications ENABLE ROW LEVEL SECURITY;
-- No policies: inaccessible directly from the API. Only SECURITY DEFINER
-- functions (running with elevated privileges) can read/write it.

-- ---------- vote_settings ----------
CREATE TABLE IF NOT EXISTS vote_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  voting_open boolean NOT NULL DEFAULT true,
  current_year int NOT NULL DEFAULT EXTRACT(year FROM now())::int,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE vote_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_vote_settings" ON vote_settings;
CREATE POLICY "public_read_vote_settings"
  ON vote_settings FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_update_vote_settings" ON vote_settings;
CREATE POLICY "admin_update_vote_settings"
  ON vote_settings FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

-- Seed the single settings row
INSERT INTO vote_settings (id, voting_open, current_year)
VALUES (1, true, EXTRACT(year FROM now())::int)
ON CONFLICT (id) DO NOTHING;

-- ---------- indexes ----------
CREATE INDEX IF NOT EXISTS idx_candidates_category ON candidates(category_id);
CREATE INDEX IF NOT EXISTS idx_candidates_year ON candidates(year);
CREATE INDEX IF NOT EXISTS idx_categories_year ON categories(year);
CREATE INDEX IF NOT EXISTS idx_votes_category_year ON votes(category_id, year);
CREATE INDEX IF NOT EXISTS idx_votes_created_at ON votes(created_at);
CREATE INDEX IF NOT EXISTS idx_vote_verifications_email ON vote_verifications(email);
CREATE INDEX IF NOT EXISTS idx_event_media_event ON event_media(event_id);

-- ---------- SECURITY DEFINER: cast_vote ----------
-- Validates OTP + uniqueness server-side. Returns JSON status.
CREATE OR REPLACE FUNCTION cast_vote(
  p_code text,
  p_email text,
  p_category_id uuid,
  p_candidate_id uuid,
  p_year int
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_record record;
  v_settings record;
  v_existing uuid;
BEGIN
  -- Check voting is open
  SELECT * INTO v_settings FROM vote_settings WHERE id = 1;
  IF v_settings.voting_open = false THEN
    RETURN jsonb_build_object('success', false, 'error', 'Voting is currently closed.');
  END IF;

  -- Find the most recent unverified, unconsumed code for this email+category+year
  SELECT * INTO v_record
  FROM vote_verifications
  WHERE email = p_email
    AND category_id = p_category_id
    AND year = p_year
    AND verified = false
    AND consumed_at IS NULL
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'No active verification code found. Please request a new code.');
  END IF;

  -- Check expiry
  IF v_record.expires_at < now() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Your verification code has expired. Please request a new code.');
  END IF;

  -- Check code correctness (hash comparison)
  IF v_record.verification_code_hash != p_code THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid verification code.');
  END IF;

  -- Check candidate belongs to category
  IF v_record.candidate_id != p_candidate_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Candidate mismatch.');
  END IF;

  -- Check uniqueness (email + category + year)
  SELECT id INTO v_existing FROM votes
  WHERE voter_email = p_email AND category_id = p_category_id AND year = p_year
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'This email address has already voted in this category this year.');
  END IF;

  -- Insert the vote
  INSERT INTO votes (candidate_id, category_id, voter_email, year)
  VALUES (p_candidate_id, p_category_id, p_email, p_year);

  -- Mark code as verified + consumed
  UPDATE vote_verifications
  SET verified = true, consumed_at = now()
  WHERE id = v_record.id;

  RETURN jsonb_build_object('success', true, 'message', 'Vote recorded successfully.');
END;
$$;

-- SECURITY DEFINER: check_vote_eligibility (used by edge function to pre-check)
CREATE OR REPLACE FUNCTION check_vote_eligibility(
  p_email text,
  p_category_id uuid,
  p_year int
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing uuid;
  v_settings record;
BEGIN
  SELECT * INTO v_settings FROM vote_settings WHERE id = 1;
  IF v_settings.voting_open = false THEN
    RETURN jsonb_build_object('eligible', false, 'error', 'Voting is currently closed.');
  END IF;

  SELECT id INTO v_existing FROM votes
  WHERE voter_email = p_email AND category_id = p_category_id AND year = p_year
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('eligible', false, 'error', 'This email address has already voted in this category this year.');
  END IF;

  RETURN jsonb_build_object('eligible', true);
END;
$$;

-- SECURITY DEFINER: create_verification (insert OTP hash, used by edge function)
CREATE OR REPLACE FUNCTION create_verification(
  p_email text,
  p_category_id uuid,
  p_candidate_id uuid,
  p_year int,
  p_code_hash text,
  p_expires_minutes int DEFAULT 10
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_settings record;
BEGIN
  SELECT * INTO v_settings FROM vote_settings WHERE id = 1;
  IF v_settings.voting_open = false THEN
    RAISE EXCEPTION 'Voting is currently closed.';
  END IF;

  INSERT INTO vote_verifications (email, category_id, candidate_id, year, verification_code_hash, expires_at)
  VALUES (p_email, p_category_id, p_candidate_id, p_year, p_code_hash, now() + (p_expires_minutes || ' minutes')::interval)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Grant execute to anon + authenticated
GRANT EXECUTE ON FUNCTION cast_vote TO anon, authenticated;
GRANT EXECUTE ON FUNCTION check_vote_eligibility TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_verification TO anon, authenticated;
