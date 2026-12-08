# Impeccable — onboarding source critique

Target: src/app/index.tsx, src/app/(auth)/sign-up.tsx, src/app/(auth)/sign-in.tsx. Native Expo app; no web detector is applicable. Simulator and live authentication were unavailable; these are source-based findings, not a measured usability study.

Strengths: guest browsing on welcome; existing email verification and resend controls; brand and legal links.

| Priority | Finding | Proposed fix |
|---|---|---|
| P1 | Signup Start over resets Clerk but not local verificationSent, code or errors | Reset both local and remote state; guard pending requests |
| P1 | Verification resend and restart remain available during asynchronous operations | Guard concurrent requests and communicate resend progress |
| P1 | Clerk currentTask only logged; users may not know the next step | Route supported session tasks or give clear recovery |
| P2 | Placeholder-only labels disappear during typing | Persistent field labels, autofill hints and accessible names |
| P2 | Verification uses a fixed non-scroll layout | Safe-area, scroll and keyboard-aware layout for small screens |
| P2 | Signup lacks local empty-input validation | Validate email and required fields before calling Clerk |
| P2 | Raw technical status text reaches users | Plain-language messages and actionable recovery |
| P2 | Welcome does not explicitly label browsing as guest access | Clarify that account creation can wait until saving a listing |
| P2 | No confirmation when a new code is sent | Announce success and show the destination |

Checkout: no payment or booking checkout route was found. The existing property enquiry is not a transaction; hardening is limited to its actual support handoff and availability states. Do not add payment collection until pricing, booking, payment provider, cancellation and refunds are designed and verified.
