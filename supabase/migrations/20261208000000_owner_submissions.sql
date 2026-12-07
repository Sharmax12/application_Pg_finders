-- Owner onboarding and moderation queue. Does not change public properties or photo policies.
BEGIN;
CREATE TABLE public.owner_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_clerk_id text NOT NULL DEFAULT (auth.jwt()->>'sub') CHECK (length(owner_clerk_id) > 0),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  address text NOT NULL CHECK (char_length(btrim(address)) BETWEEN 3 AND 300),
  city text NOT NULL CHECK (char_length(btrim(city)) BETWEEN 2 AND 100),
  monthly_rent numeric(12,2) NOT NULL CHECK (monthly_rent BETWEEN 1 AND 10000000),
  security_deposit numeric(12,2) CHECK (security_deposit BETWEEN 0 AND 10000000),
  room_type text NOT NULL CHECK (room_type IN ('single_room','shared_room','private_room','entire_pg')),
  gender_preference text NOT NULL DEFAULT 'any' CHECK (gender_preference IN ('any','male','female')),
  food_included boolean NOT NULL,
  amenities text NOT NULL DEFAULT '' CHECK (char_length(amenities) <= 1000),
  available_from date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending','changes_requested','approved')),
  review_note text CHECK (char_length(review_note) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.owner_submissions ENABLE ROW LEVEL SECURITY;
CREATE INDEX owner_submissions_owner_idx ON public.owner_submissions (owner_clerk_id, updated_at DESC);
CREATE INDEX owner_submissions_queue_idx ON public.owner_submissions (status, updated_at DESC);

REVOKE ALL ON public.owner_submissions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.owner_submissions TO authenticated;
GRANT INSERT (title,description,address,city,monthly_rent,security_deposit,room_type,gender_preference,food_included,amenities,available_from,status)
  ON public.owner_submissions TO authenticated;
GRANT UPDATE (title,description,address,city,monthly_rent,security_deposit,room_type,gender_preference,food_included,amenities,available_from,status)
  ON public.owner_submissions TO authenticated;

CREATE POLICY "Owner reads own submissions" ON public.owner_submissions
  FOR SELECT TO authenticated USING (owner_clerk_id = (SELECT auth.jwt()->>'sub'));
CREATE POLICY "Admin reads moderation queue" ON public.owner_submissions
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.users u WHERE u.clerk_id = (SELECT auth.jwt()->>'sub') AND u.is_admin IS TRUE
  ));
CREATE POLICY "Owner creates draft or submits" ON public.owner_submissions
  FOR INSERT TO authenticated WITH CHECK (
    owner_clerk_id = (SELECT auth.jwt()->>'sub') AND status IN ('draft','pending')
    AND review_note IS NULL AND reviewed_at IS NULL
  );
CREATE POLICY "Owner edits unlocked submissions" ON public.owner_submissions
  FOR UPDATE TO authenticated
  USING (owner_clerk_id = (SELECT auth.jwt()->>'sub') AND status IN ('draft','changes_requested'))
  WITH CHECK (owner_clerk_id = (SELECT auth.jwt()->>'sub') AND status IN ('draft','pending'));

CREATE FUNCTION public.owner_submission_touch() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.owner_submission_touch() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER owner_submission_updated BEFORE UPDATE ON public.owner_submissions
FOR EACH ROW EXECUTE FUNCTION public.owner_submission_touch();

-- Only this narrow, authenticated admin operation can change moderation fields.
-- Explicitly does not publish a property; an administrator must verify the
-- listing and use the existing publication workflow separately.
CREATE FUNCTION public.review_owner_submission(p_id uuid, p_decision text, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'authenticated' OR NOT EXISTS (
    SELECT 1 FROM public.users u WHERE u.clerk_id = (SELECT auth.jwt()->>'sub') AND u.is_admin IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('approved','changes_requested') THEN
    RAISE EXCEPTION 'Invalid review decision' USING ERRCODE = '22023';
  END IF;
  IF char_length(coalesce(p_note,'')) > 1000 OR
     (p_decision = 'changes_requested' AND char_length(btrim(coalesce(p_note,''))) = 0) THEN
    RAISE EXCEPTION 'A valid review note is required for requested changes' USING ERRCODE = '22023';
  END IF;
  UPDATE public.owner_submissions SET status=p_decision,
    review_note=nullif(btrim(coalesce(p_note,'')),''), reviewed_at=now()
  WHERE id=p_id AND status='pending' AND owner_clerk_id <> (SELECT auth.jwt()->>'sub');
  IF NOT FOUND THEN RAISE EXCEPTION 'Submission is not reviewable' USING ERRCODE='P0001'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_owner_submission(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_owner_submission(uuid,text,text) TO authenticated;
COMMIT;
