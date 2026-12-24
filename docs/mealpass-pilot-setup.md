# MealPass pilot setup

MealPass is a public meal-plan discovery surface inside the Habirove mobile app. Guests can browse active offers and see provider-reported prices and meal terms. Signing in is required to send a subscription request and view private requests or pause history.

## What this migration creates

Apply `supabase/migrations/20261225000000_mealpass.sql` to the same Supabase project used by the app.

- `public.meal_offerings`: public read access to active offers; only Habirove admins can create, update or remove offers.
- `public.meal_subscription_requests`: private customer subscription requests; created only through a validated RPC.
- `public.meal_subscription_events`: private customer pause/issue events; created only through a validated RPC.
- `public.request_meal_subscription(...)`: snapshots the offer price and terms at request time.
- `public.request_meal_subscription_event(...)`: creates a request event for an owned, accepted or active subscription.

The client never receives a Supabase service-role key. Clerk's user ID is taken from the verified JWT, not supplied by the client.

## Add the first real meal offer

Do not publish example prices or sample kitchen names as real offers. Before activating an offer, speak to the provider and record the terms they actually supply:

- Provider's legal/display name and service area.
- Lunch, dinner or both.
- Dietary type.
- Price per meal and the exact number of meals in the billing cycle.
- Included items and the provider's declared serving specification.
- Delivery window and pause-notice policy.
- Applicable FSSAI registration/licence details, checked by the onboarding operator.

The table currently does not expose an admin/provider app for creating offers. During the controlled pilot, an authorised administrator can create an offer from the Supabase SQL Editor after the migration is applied.

Example template — replace every value with details confirmed directly with the provider. Keep `is_active = false` until the provider, menu, pricing, service area and applicable food-business registration/licence have been checked.

```sql
insert into public.meal_offerings (
  provider_name,
  title,
  description,
  service_area,
  service_areas,
  meal_period,
  dietary_type,
  price_per_meal,
  meals_per_cycle,
  billing_cycle,
  included_items,
  portion_description,
  delivery_window,
  pause_cutoff_hours,
  is_active
) values (
  'REPLACE WITH CONFIRMED PROVIDER NAME',
  'REPLACE WITH CONFIRMED PLAN NAME',
  'REPLACE WITH PROVIDER-APPROVED DESCRIPTION',
  'REPLACE WITH SERVED LOCALITY',
  array['REPLACE WITH AREA 1', 'REPLACE WITH AREA 2'],
  'dinner',
  'veg',
  0.00, -- replace with confirmed price per meal
  0,    -- replace with confirmed meals in the cycle
  'monthly',
  array['REPLACE WITH INCLUDED ITEM 1', 'REPLACE WITH INCLUDED ITEM 2'],
  'REPLACE WITH PROVIDER-DECLARED SERVING DETAILS',
  'REPLACE WITH DELIVERY WINDOW',
  12,
  false
);
```

After checking the inserted row, activate it explicitly:

```sql
update public.meal_offerings
set is_active = true, updated_at = now()
where id = 'REPLACE-WITH-VERIFIED-OFFER-UUID';
```

Never activate the placeholder values above. Use a real UUID returned by the insert.

## Current pilot workflow

1. Guest browses active offers.
2. Guest chooses Subscribe. Clerk sign-in or sign-up is opened with the selected offer ID preserved.
3. After authentication, the app returns to the selected plan and asks for a start date and delivery address.
4. Supabase creates a private request with a snapshot of the offer's price and terms.
5. The request is visible to the Habirove pilot operator in the private Supabase project. The operator coordinates with the provider manually; the app does not send an automated provider notification in this release.
6. Payment is made directly to the provider. Habirove does not collect or hold meal-subscription funds.
7. Once the provider has accepted/activated the request through an authorised operational process, the customer can submit a pause request for the next service day.
8. A pause remains pending until the provider acknowledges it. The UI does not tell the customer that an unacknowledged request has taken effect.

## Important limitations before public launch

- Preview offers exist only in development builds when the live offer table is empty. They are visibly labelled PREVIEW ONLY and cannot create orders or payments.
- No production meal plans are seeded by this migration.
- Provider acceptance, activation and pause acknowledgement are manual pilot operations through the restricted Supabase admin workflow; there is no provider dashboard or automated provider notification in this release.
- There is no integrated payment, stored-value wallet, GPS tracking or automatic delivery confirmation.
- The app displays a provider's declared menu, portions and delivery window; it does not independently certify food quantity, quality, hygiene or delivery.
- The migration must be reviewed and applied to the intended Supabase project before shipping the matching app build.
- Review applicable FSSAI/e-commerce obligations and privacy terms with qualified counsel before enabling public food ordering or payment facilitation.

## Smoke test

1. Apply the migration to a staging Supabase project.
2. Insert one verified test offer with `is_active = true`.
3. Open the app signed out and confirm the offer, price, meal terms and Subscribe CTA are visible.
4. Select Subscribe and sign in; confirm the app returns to that plan.
5. Submit a request; confirm it appears only for the signed-in customer.
6. Attempt to read another user's request using a different test account; it must not be visible.
7. As an authorised admin, change the request status to `active` for the pilot.
8. Submit a pause request and confirm it appears as pending.
9. Confirm duplicate pause requests for the same subscription/date are rejected by the database.
10. Confirm a signed-out user cannot call either authenticated RPC successfully.

For the controlled pilot, an authorised operator can activate a request after provider confirmation:

```sql
update public.meal_subscription_requests
set status = 'active', updated_at = now()
where id = 'REPLACE-WITH-REQUEST-UUID'
  and status = 'requested';
```

A pause can be acknowledged only after the provider agrees:

```sql
update public.meal_subscription_events
set status = 'acknowledged'
where id = 'REPLACE-WITH-EVENT-UUID'
  and event_type = 'pause_requested'
  and status = 'pending';
```

Use the Supabase SQL Editor under a trusted administrator account. Never expose service-role credentials in the app or to providers.
