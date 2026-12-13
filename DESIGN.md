# Habirove Mobile Design System

Habirove helps students compare Delhi PG listings and their real costs. Keep the interface calm, clear and evidence-led. Prefer a short path to search, visible listing evidence and honest limits over decorative or promotional content.

## Tokens

| Purpose | Token |
| --- | --- |
| Page canvas | `#FBF9F4` |
| Card and input surface | `#FFFDF8` |
| Primary brand green | `#173D32` |
| Heading green-black | `#162D26` |
| Main body text | `#34463D` |
| Secondary body text | `#46564D` |
| Mint selection/live wash | `#E7F0EA` |
| Muted gold | `#80591E` |
| Hairline border | `#89978F` |

Use the green for primary actions and links, mint for selected or live states, and gold sparingly for emphasis. Do not use pale text on cream or white. Borders that communicate control boundaries must remain visible against the surface.

## Components and layout

- Use cream page backgrounds, warm-white cards and inputs, and visible hairline borders. Prefer flat surfaces to elevation.
- Keep content within consistent horizontal padding. Cards use near-square to moderately rounded corners; avoid pill-shaped containers except for filter chips.
- Primary and secondary controls should have at least a 48 px hit area. Selected controls use both a visible checkmark and an accessibility selected state; do not rely on color alone.
- Keep headings and body text distinct. Body copy should use the main or secondary body token, not faint placeholder gray.
- Search should be directly available. Empty, loading, error and result states should be explicit and announced with a polite accessibility live region when they change.
- Use actual listing photos in listing cards. If no real photo exists, show the app's honest unavailable-photo state; never substitute stock imagery.
- Campus and area cards are independent search shortcuts, not route or distance claims. Keep the live count tied to active, rent-bearing listings and label zero results “No listings yet.”
- Comparison previews are illustrations, not listing data. Mark all sample amounts “Illustrative.”

## Content and trust rules

- Do not use stock photos.
- Do not claim commute time, walking distance, proximity, or “nearest” unless a reliable route measurement exists and is shown with its source. Use “search listings mentioning these areas” for text mappings.
- Label owner-entered gender, amenity, price and availability details as “Owner-reported.” Do not imply independent verification or safety certification.
- Do not imply ownership verification, availability, safety, or a booking guarantee unless the relevant process actually proves it.
- Use “No listings yet” for an empty campus or area. Use “Coming soon” only when a delivery commitment exists.
- Mark every example amount as “Illustrative” or “Example.” Never present an illustrative price as a live quote.
- Gender-specific filters must include only listings that explicitly state the requested preference. Do not treat “Any” or unspecified as women-only or men-only.
- Keep recents, guest saves and local privacy behavior consistent with the Privacy Policy. Analytics events must not include query text or account identifiers.
