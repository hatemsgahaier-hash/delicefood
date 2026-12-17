/*
# Storage buckets for REWARDS

Creates four public storage buckets for media uploads and sets policies so:
- Public can READ from all buckets (visitors see images/videos).
- Only authenticated (admin) users can CREATE / UPDATE / DELETE.
*/

INSERT INTO storage.buckets (id, name, public) VALUES
  ('candidate-images', 'candidate-images', true),
  ('category-images', 'category-images', true),
  ('event-images', 'event-images', true),
  ('event-videos', 'event-videos', true)
ON CONFLICT (id) DO NOTHING;

-- ---------- candidate-images ----------
DROP POLICY IF EXISTS "public_read_candidate_images" ON storage.objects;
CREATE POLICY "public_read_candidate_images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'candidate-images');

DROP POLICY IF EXISTS "admin_write_candidate_images" ON storage.objects;
CREATE POLICY "admin_write_candidate_images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'candidate-images');

DROP POLICY IF EXISTS "admin_update_candidate_images" ON storage.objects;
CREATE POLICY "admin_update_candidate_images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'candidate-images') WITH CHECK (bucket_id = 'candidate-images');

DROP POLICY IF EXISTS "admin_delete_candidate_images" ON storage.objects;
CREATE POLICY "admin_delete_candidate_images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'candidate-images');

-- ---------- category-images ----------
DROP POLICY IF EXISTS "public_read_category_images" ON storage.objects;
CREATE POLICY "public_read_category_images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'category-images');

DROP POLICY IF EXISTS "admin_write_category_images" ON storage.objects;
CREATE POLICY "admin_write_category_images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'category-images');

DROP POLICY IF EXISTS "admin_update_category_images" ON storage.objects;
CREATE POLICY "admin_update_category_images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'category-images') WITH CHECK (bucket_id = 'category-images');

DROP POLICY IF EXISTS "admin_delete_category_images" ON storage.objects;
CREATE POLICY "admin_delete_category_images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'category-images');

-- ---------- event-images ----------
DROP POLICY IF EXISTS "public_read_event_images" ON storage.objects;
CREATE POLICY "public_read_event_images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'event-images');

DROP POLICY IF EXISTS "admin_write_event_images" ON storage.objects;
CREATE POLICY "admin_write_event_images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-images');

DROP POLICY IF EXISTS "admin_update_event_images" ON storage.objects;
CREATE POLICY "admin_update_event_images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'event-images') WITH CHECK (bucket_id = 'event-images');

DROP POLICY IF EXISTS "admin_delete_event_images" ON storage.objects;
CREATE POLICY "admin_delete_event_images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'event-images');

-- ---------- event-videos ----------
DROP POLICY IF EXISTS "public_read_event_videos" ON storage.objects;
CREATE POLICY "public_read_event_videos"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'event-videos');

DROP POLICY IF EXISTS "admin_write_event_videos" ON storage.objects;
CREATE POLICY "admin_write_event_videos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-videos');

DROP POLICY IF EXISTS "admin_update_event_videos" ON storage.objects;
CREATE POLICY "admin_update_event_videos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'event-videos') WITH CHECK (bucket_id = 'event-videos');

DROP POLICY IF EXISTS "admin_delete_event_videos" ON storage.objects;
CREATE POLICY "admin_delete_event_videos"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'event-videos');
