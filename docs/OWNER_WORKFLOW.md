# Habirove Owner V1

Owner access is via Profile. Any signed-in account can submit accommodation details; ownership is not verified by signup. Owners can save valid drafts, edit drafts/returned submissions, submit for review, and see feedback. Approved submissions are immutable; a new revision request can be prepared from an approved submission.

Admin users can review pending submissions (excluding their own), approve for publication or request changes with a note. Approval does not publish to the public properties table. Existing admin listing/photo workflow is retained. Photos, owner verification, linking revisions to live properties, owner-managed live availability and automatic publication are intentionally deferred.

## Deployment gates
Apply the new migration only to a reviewed staging Supabase project with the preceding migrations and Clerk integration configured. Do not apply automatically to production. Test with two distinct ordinary Clerk accounts, a trusted admin and anonymous access. Verify owners cannot read or modify each other's submissions, self-approve, edit pending/approved requests, manipulate review fields, or publish directly. Verify admins cannot review their own requests and stale decisions fail. Verify anonymous users cannot access the queue. Check existing users admin-flag protection and public properties RLS independently. Validate that current admin publication still works. Run npm lint, typecheck, tests and Android/iOS/web smoke tests before merge/release. No new dependencies.
