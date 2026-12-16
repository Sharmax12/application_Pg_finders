BEGIN;

CREATE TABLE public.owner_verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_clerk_id text NOT NULL CHECK (char_length(owner_clerk_id) BETWEEN 1 AND 128),
  property_id text NOT NULL CHECK (char_length(property_id) BETWEEN 1 AND 80),
  listing_title text NOT NULL CHECK (char_length(listing_title) BETWEEN 1 AND 120),
  listing_address text NOT NULL CHECK (char_length(listing_address) BETWEEN 1 AND 300),
  listing_city text NOT NULL CHECK (char_length(listing_city) BETWEEN 1 AND 100),
  owner_status text NOT NULL DEFAULT 'pending'
    CHECK (owner_status IN ('pending', 'verified', 'changes_requested', 'rejected')),
  listing_status text NOT NULL DEFAULT 'pending'
    CHECK (listing_status IN ('pending', 'verified', 'changes_requested', 'rejected')),
  identity_document_path text NOT NULL,
  authority_document_path text NOT NULL,
  property_photo_paths text[] NOT NULL,
  review_note text CHECK (char_length(review_note) <= 1000),
  owner_verified_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (cardinality(property_photo_paths) BETWEEN 1 AND 6)
);

ALTER TABLE public.owner_verification_requests ENABLE ROW LEVEL SECURITY;
CREATE INDEX owner_verification_requests_owner_idx
  ON public.owner_verification_requests (owner_clerk_id, created_at DESC);
CREATE INDEX owner_verification_requests_queue_idx
  ON public.owner_verification_requests (created_at)
  WHERE owner_status = 'pending' OR listing_status = 'pending';
CREATE UNIQUE INDEX owner_verification_one_pending_per_listing_idx
  ON public.owner_verification_requests (owner_clerk_id, property_id)
  WHERE owner_status = 'pending' OR listing_status = 'pending';

REVOKE ALL ON public.owner_verification_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.owner_verification_requests TO authenticated;

CREATE POLICY "Owners read their verification requests"
  ON public.owner_verification_requests
  FOR SELECT TO authenticated
  USING (owner_clerk_id = (SELECT auth.jwt()->>'sub'));

CREATE POLICY "Admins read verification requests"
  ON public.owner_verification_requests
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.users AS admin_user
    WHERE admin_user.clerk_id = (SELECT auth.jwt()->>'sub')
      AND admin_user.is_admin IS TRUE
  ));

CREATE TABLE public.listing_verification_status (
  property_id text PRIMARY KEY CHECK (char_length(property_id) BETWEEN 1 AND 80),
  owner_status text CHECK (owner_status IN ('verified', 'changes_requested', 'rejected')),
  listing_status text CHECK (listing_status IN ('verified', 'changes_requested', 'rejected')),
  owner_verified_at timestamptz,
  last_verified_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (owner_status IS NOT NULL OR listing_status IS NOT NULL)
);

ALTER TABLE public.listing_verification_status ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.listing_verification_status FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.listing_verification_status TO anon, authenticated;

CREATE POLICY "Listing verification statuses are public"
  ON public.listing_verification_status
  FOR SELECT TO public
  USING (true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'owner-verification-documents',
  'owner-verification-documents',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Owners and admins read verification evidence"
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'owner-verification-documents'
    AND (
      split_part(name, '/', 1) = (SELECT auth.jwt()->>'sub')
      OR EXISTS (
        SELECT 1 FROM public.users AS admin_user
        WHERE admin_user.clerk_id = (SELECT auth.jwt()->>'sub')
          AND admin_user.is_admin IS TRUE
      )
    )
  );

CREATE POLICY "Owners upload verification evidence"
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'owner-verification-documents'
    AND split_part(name, '/', 1) = (SELECT auth.jwt()->>'sub')
    AND cardinality(storage.foldername(name)) = 2
    AND split_part(name, '/', 2) ~ '^[A-Za-z0-9_-]{12,64}$'
    AND split_part(name, '/', 3) ~ '^(identity|authority|property_[1-6])\.(jpg|jpeg|png|webp)$'
    AND split_part(name, '/', 4) = ''
  );

CREATE POLICY "Owners and admins delete verification evidence"
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'owner-verification-documents'
    AND (
      split_part(name, '/', 1) = (SELECT auth.jwt()->>'sub')
      AND NOT EXISTS (
        SELECT 1
        FROM public.owner_verification_requests AS request
        WHERE request.owner_clerk_id = (SELECT auth.jwt()->>'sub')
          AND (
            request.identity_document_path = storage.objects.name
            OR request.authority_document_path = storage.objects.name
            OR storage.objects.name = ANY (request.property_photo_paths)
          )
      )
      OR EXISTS (
        SELECT 1 FROM public.users AS admin_user
        WHERE admin_user.clerk_id = (SELECT auth.jwt()->>'sub')
          AND admin_user.is_admin IS TRUE
      )
    )
  );

-- Restrictive policies ensure older broad storage policies cannot expose this bucket.
CREATE POLICY "Restrict verification evidence reads"
  ON storage.objects
  AS RESTRICTIVE
  FOR SELECT TO public
  USING (
    bucket_id <> 'owner-verification-documents'
    OR (
      auth.role() = 'authenticated'
      AND (
        split_part(name, '/', 1) = (SELECT auth.jwt()->>'sub')
        OR EXISTS (
          SELECT 1 FROM public.users AS admin_user
          WHERE admin_user.clerk_id = (SELECT auth.jwt()->>'sub')
            AND admin_user.is_admin IS TRUE
        )
      )
    )
  );

CREATE POLICY "Restrict verification evidence inserts"
  ON storage.objects
  AS RESTRICTIVE
  FOR INSERT TO public
  WITH CHECK (
    bucket_id <> 'owner-verification-documents'
    OR (
      auth.role() = 'authenticated'
      AND split_part(name, '/', 1) = (SELECT auth.jwt()->>'sub')
      AND cardinality(storage.foldername(name)) = 2
      AND split_part(name, '/', 2) ~ '^[A-Za-z0-9_-]{12,64}$'
      AND split_part(name, '/', 3) ~ '^(identity|authority|property_[1-6])\.(jpg|jpeg|png|webp)$'
      AND split_part(name, '/', 4) = ''
    )
  );

CREATE POLICY "Restrict verification evidence updates"
  ON storage.objects
  AS RESTRICTIVE
  FOR UPDATE TO public
  USING (bucket_id <> 'owner-verification-documents')
  WITH CHECK (bucket_id <> 'owner-verification-documents');

CREATE POLICY "Restrict verification evidence deletes"
  ON storage.objects
  AS RESTRICTIVE
  FOR DELETE TO public
  USING (
    bucket_id <> 'owner-verification-documents'
    OR (
      auth.role() = 'authenticated'
      AND (
        split_part(name, '/', 1) = (SELECT auth.jwt()->>'sub')
        AND NOT EXISTS (
          SELECT 1
          FROM public.owner_verification_requests AS request
          WHERE request.owner_clerk_id = (SELECT auth.jwt()->>'sub')
            AND (
              request.identity_document_path = storage.objects.name
              OR request.authority_document_path = storage.objects.name
              OR storage.objects.name = ANY (request.property_photo_paths)
            )
        )
        OR EXISTS (
          SELECT 1 FROM public.users AS admin_user
          WHERE admin_user.clerk_id = (SELECT auth.jwt()->>'sub')
            AND admin_user.is_admin IS TRUE
        )
      )
    )
  );

CREATE FUNCTION public.submit_owner_verification(
  p_property_id text,
  p_request_key text,
  p_identity_document_path text,
  p_authority_document_path text,
  p_property_photo_paths text[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  subject text := auth.jwt()->>'sub';
  request_id uuid;
  evidence_path text;
  listing_title text;
  listing_address text;
  listing_city text;
BEGIN
  IF auth.role() IS DISTINCT FROM 'authenticated' OR
     coalesce(char_length(subject), 0) = 0 THEN
    RAISE EXCEPTION 'Sign in to submit verification evidence'
      USING ERRCODE = '42501';
  END IF;

  IF p_property_id IS NULL OR char_length(p_property_id) NOT BETWEEN 1 AND 80 THEN
    RAISE EXCEPTION 'Choose an active public listing'
      USING ERRCODE = '22023';
  END IF;
  SELECT property.title, property.address, property.city
    INTO listing_title, listing_address, listing_city
  FROM public.properties AS property
  WHERE property.id::text = p_property_id
    AND property.is_sold IS FALSE
    AND property.monthly_rent IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Choose an active public listing'
      USING ERRCODE = '22023';
  END IF;

  IF p_request_key IS NULL OR p_request_key !~ '^[A-Za-z0-9_-]{12,64}$'
     OR coalesce(cardinality(p_property_photo_paths), 0) NOT BETWEEN 1 AND 6 THEN
    RAISE EXCEPTION 'Verification evidence is incomplete'
      USING ERRCODE = '22023';
  END IF;

  IF split_part(p_identity_document_path, '/', 1) IS DISTINCT FROM subject
     OR split_part(p_identity_document_path, '/', 2) IS DISTINCT FROM p_request_key
     OR split_part(p_identity_document_path, '/', 3) !~ '^identity\.(jpg|jpeg|png|webp)$'
     OR split_part(p_identity_document_path, '/', 4) <> ''
     OR split_part(p_authority_document_path, '/', 1) IS DISTINCT FROM subject
     OR split_part(p_authority_document_path, '/', 2) IS DISTINCT FROM p_request_key
     OR split_part(p_authority_document_path, '/', 3) !~ '^authority\.(jpg|jpeg|png|webp)$'
     OR split_part(p_authority_document_path, '/', 4) <> '' THEN
    RAISE EXCEPTION 'Verification evidence paths are invalid'
      USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id = 'owner-verification-documents'
      AND name = p_identity_document_path
  ) OR NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id = 'owner-verification-documents'
      AND name = p_authority_document_path
  ) THEN
    RAISE EXCEPTION 'Upload both verification documents before submitting'
      USING ERRCODE = '22023';
  END IF;

  FOREACH evidence_path IN ARRAY p_property_photo_paths LOOP
    IF split_part(evidence_path, '/', 1) IS DISTINCT FROM subject
       OR split_part(evidence_path, '/', 2) IS DISTINCT FROM p_request_key
       OR split_part(evidence_path, '/', 3) !~ '^property_[1-6]\.(jpg|jpeg|png|webp)$'
       OR split_part(evidence_path, '/', 4) <> '' THEN
      RAISE EXCEPTION 'Property photo paths are invalid'
        USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM storage.objects
      WHERE bucket_id = 'owner-verification-documents'
        AND name = evidence_path
    ) THEN
      RAISE EXCEPTION 'Upload every property photo before submitting'
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  IF cardinality(p_property_photo_paths) <> (
    SELECT count(DISTINCT photo_path)
    FROM unnest(p_property_photo_paths) AS uploaded(photo_path)
  ) THEN
    RAISE EXCEPTION 'Each property photo must be unique'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.owner_verification_requests (
    owner_clerk_id,
    property_id,
    listing_title,
    listing_address,
    listing_city,
    identity_document_path,
    authority_document_path,
    property_photo_paths
  )
  VALUES (
    subject,
    p_property_id,
    listing_title,
    listing_address,
    listing_city,
    p_identity_document_path,
    p_authority_document_path,
    p_property_photo_paths
  )
  RETURNING id INTO request_id;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_owner_verification(text, text, text, text, text[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_owner_verification(text, text, text, text, text[])
  TO authenticated;

CREATE FUNCTION public.review_owner_verification(
  p_request_id uuid,
  p_owner_decision text,
  p_listing_decision text,
  p_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  subject text := auth.jwt()->>'sub';
  request_row public.owner_verification_requests%ROWTYPE;
BEGIN
  IF auth.role() IS DISTINCT FROM 'authenticated' OR NOT EXISTS (
    SELECT 1 FROM public.users AS admin_user
    WHERE admin_user.clerk_id = subject AND admin_user.is_admin IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required'
      USING ERRCODE = '42501';
  END IF;

  IF p_owner_decision IS NULL
     OR p_listing_decision IS NULL
     OR p_owner_decision NOT IN ('unchanged', 'verified', 'changes_requested', 'rejected')
     OR p_listing_decision NOT IN ('unchanged', 'verified', 'changes_requested', 'rejected')
     OR (p_owner_decision = 'unchanged' AND p_listing_decision = 'unchanged') THEN
    RAISE EXCEPTION 'Choose at least one valid review decision'
      USING ERRCODE = '22023';
  END IF;

  IF (
       p_owner_decision IN ('changes_requested', 'rejected')
       OR p_listing_decision IN ('changes_requested', 'rejected')
     )
     AND char_length(btrim(coalesce(p_note, ''))) = 0 THEN
    RAISE EXCEPTION 'Add a note when requesting changes or rejecting evidence'
      USING ERRCODE = '22023';
  END IF;
  IF char_length(coalesce(p_note, '')) > 1000 THEN
    RAISE EXCEPTION 'Review note is too long'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO request_row
  FROM public.owner_verification_requests
  WHERE id = p_request_id
    AND owner_clerk_id <> subject
  FOR UPDATE;

  IF NOT FOUND
     OR (p_owner_decision <> 'unchanged' AND request_row.owner_status <> 'pending')
     OR (p_listing_decision <> 'unchanged' AND request_row.listing_status <> 'pending') THEN
    RAISE EXCEPTION 'Verification request is not reviewable'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.owner_verification_requests
  SET owner_status = CASE
        WHEN p_owner_decision = 'unchanged' THEN owner_status
        ELSE p_owner_decision
      END,
      listing_status = CASE
        WHEN p_listing_decision = 'unchanged' THEN listing_status
        ELSE p_listing_decision
      END,
      owner_verified_at = CASE
        WHEN p_owner_decision = 'verified' THEN now()
        ELSE owner_verified_at
      END,
      review_note = nullif(btrim(coalesce(p_note, '')), ''),
      reviewed_at = now()
  WHERE id = p_request_id;

  IF p_owner_decision <> 'unchanged' OR p_listing_decision <> 'unchanged' THEN
    INSERT INTO public.listing_verification_status AS current_status (
      property_id,
      owner_status,
      listing_status,
      owner_verified_at,
      last_verified_at,
      updated_at
    )
    VALUES (
      request_row.property_id,
      CASE WHEN p_owner_decision = 'unchanged' THEN NULL ELSE p_owner_decision END,
      CASE WHEN p_listing_decision = 'unchanged' THEN NULL ELSE p_listing_decision END,
      CASE WHEN p_owner_decision = 'verified' THEN now() ELSE NULL END,
      CASE WHEN p_listing_decision = 'verified' THEN now() ELSE NULL END,
      now()
    )
    ON CONFLICT (property_id) DO UPDATE
      SET owner_status = coalesce(EXCLUDED.owner_status, current_status.owner_status),
          listing_status = coalesce(EXCLUDED.listing_status, current_status.listing_status),
          owner_verified_at = CASE
            WHEN EXCLUDED.owner_status = 'verified' THEN EXCLUDED.owner_verified_at
            ELSE current_status.owner_verified_at
          END,
          last_verified_at = CASE
            WHEN EXCLUDED.listing_status = 'verified' THEN EXCLUDED.last_verified_at
            ELSE current_status.last_verified_at
          END,
          updated_at = now();
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.review_owner_verification(uuid, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_owner_verification(uuid, text, text, text)
  TO authenticated;

COMMIT;
