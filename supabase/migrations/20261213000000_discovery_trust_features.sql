BEGIN;

ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS ac_included boolean,
  ADD COLUMN IF NOT EXISTS near_metro boolean;

ALTER TABLE public.owner_submissions
  ADD COLUMN IF NOT EXISTS ac_included boolean,
  ADD COLUMN IF NOT EXISTS near_metro boolean;

GRANT SELECT (ac_included, near_metro)
  ON public.properties TO anon, authenticated;
GRANT INSERT (ac_included, near_metro), UPDATE (ac_included, near_metro)
  ON public.owner_submissions TO authenticated;

CREATE OR REPLACE FUNCTION public.legacy_ac_included(p_amenities text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1
      FROM pg_catalog.unnest(coalesce(p_amenities, ARRAY[]::text[])) AS item(value)
      WHERE item.value ~* '(^|[^[:alnum:]])(non[- ]?ac|(no|without|not)[[:space:]-]+(ac|air[[:space:]-]*conditioning)|(ac|air[[:space:]-]*conditioning)[[:space:]-]+((is[[:space:]-]+)?(extra|additional|paid)|not[[:space:]-]+included))([^[:alnum:]]|$)'
    ) THEN false
    WHEN EXISTS (
      SELECT 1
      FROM pg_catalog.unnest(coalesce(p_amenities, ARRAY[]::text[])) AS item(value)
      WHERE item.value ~* '(^|[^[:alnum:]])(ac|air[[:space:]-]*conditioning)([^[:alnum:]]|$)'
    ) THEN true
    ELSE NULL
  END
$$;

CREATE OR REPLACE FUNCTION public.legacy_near_metro(p_amenities text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1
      FROM pg_catalog.unnest(coalesce(p_amenities, ARRAY[]::text[])) AS item(value)
      WHERE item.value ~* '(^|[^[:alnum:]])(not|no|without)[[:space:]-]+((near|close[[:space:]-]+to)[[:space:]-]+)?(the[[:space:]-]+)?metro([^[:alnum:]]|$)'
    ) THEN false
    WHEN EXISTS (
      SELECT 1
      FROM pg_catalog.unnest(coalesce(p_amenities, ARRAY[]::text[])) AS item(value)
      WHERE item.value ~* '(^|[^[:alnum:]])(near|close[[:space:]-]+to|walking[[:space:]-]+distance[[:space:]-]+to)[[:space:]-]+(the[[:space:]-]+)?metro([^[:alnum:]]|$)|(^|[^[:alnum:]])metro([[:space:]-]+station)?[[:space:]-]+nearby([^[:alnum:]]|$)'
    ) THEN true
    ELSE NULL
  END
$$;

CREATE OR REPLACE VIEW public.active_rent_properties
WITH (security_invoker = true)
AS
SELECT
  p.id,
  p.publisher_key,
  p.title,
  p.description,
  p.room_type,
  p.monthly_rent,
  p.security_deposit,
  p.gender_preference,
  p.food_included,
  p.amenities,
  coalesce(p.ac_included, public.legacy_ac_included(p.amenities)) AS ac_included,
  coalesce(p.near_metro, public.legacy_near_metro(p.amenities)) AS near_metro,
  p.available_from,
  p.bedrooms,
  p.bathrooms,
  p.area_sqft,
  p.address,
  p.city,
  p.latitude,
  p.longitude,
  p.images,
  p.is_featured,
  p.is_sold,
  p.created_at
FROM public.properties AS p
WHERE p.is_sold IS FALSE
  AND p.monthly_rent IS NOT NULL;

GRANT SELECT ON public.active_rent_properties TO anon, authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS saved_properties_user_property_uidx
  ON public.saved_properties (user_clerk_id, property_id);

CREATE OR REPLACE FUNCTION public.campus_listing_counts(
  p_campuses jsonb,
  p_cities text[]
)
RETURNS TABLE(campus_name text, listing_count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH campus_areas AS (
    SELECT campus.name AS campus_name, area.term AS area_term
    FROM pg_catalog.jsonb_to_recordset(p_campuses)
      AS campus(name text, areas jsonb)
    CROSS JOIN LATERAL pg_catalog.jsonb_array_elements_text(campus.areas)
      AS area(term)
  )
  SELECT
    campus_areas.campus_name,
    pg_catalog.count(DISTINCT listing.id) AS listing_count
  FROM campus_areas
  LEFT JOIN public.active_rent_properties AS listing
    ON listing.city ILIKE ANY (coalesce(p_cities, ARRAY[]::text[]))
    AND (
      listing.title ILIKE '%' || campus_areas.area_term || '%'
      OR listing.address ILIKE '%' || campus_areas.area_term || '%'
    )
  GROUP BY campus_areas.campus_name
$$;

REVOKE ALL ON FUNCTION public.campus_listing_counts(jsonb, text[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.campus_listing_counts(jsonb, text[])
  TO anon, authenticated;

CREATE SCHEMA IF NOT EXISTS habirove_private;
REVOKE ALL ON SCHEMA habirove_private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS habirove_private.daily_discovery_events (
  event_day date NOT NULL,
  event_name text NOT NULL CHECK (
    event_name IN (
      'search_result_nonzero',
      'search_result_zero',
      'email_draft_tapped',
      'guest_save_signin'
    )
  ),
  event_count bigint NOT NULL DEFAULT 0 CHECK (event_count >= 0),
  PRIMARY KEY (event_day, event_name)
);

REVOKE ALL ON TABLE habirove_private.daily_discovery_events
  FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_discovery_event(p_event text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_event IS NULL OR p_event NOT IN (
    'search_result_nonzero',
    'search_result_zero',
    'email_draft_tapped',
    'guest_save_signin'
  ) THEN
    RAISE EXCEPTION 'Unsupported discovery event'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO habirove_private.daily_discovery_events
    (event_day, event_name, event_count)
  VALUES (
    (pg_catalog.now() AT TIME ZONE 'UTC')::date,
    p_event,
    1
  )
  ON CONFLICT (event_day, event_name)
  DO UPDATE SET event_count =
    LEAST(habirove_private.daily_discovery_events.event_count + 1, 1000000000);
END;
$$;

REVOKE ALL ON FUNCTION public.record_discovery_event(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_discovery_event(text)
  TO anon, authenticated;

COMMIT;
