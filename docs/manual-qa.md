# Discovery and Saved Places Manual QA

## iOS local-data lifecycle

- Save several listings as a guest and submit recent searches.
- Uninstall and reinstall the app with the same bundle identifier.
- Confirm the old recent searches and guest shortlist do not return.
- Sign out after signing in and confirm recent searches are cleared.
- Sign in as a different account on the same device; confirm the first account's cached Saved places are not shown.

## Saved places and sync

- Open Saved as a guest, save and remove a place, then relaunch and confirm the shortlist persists.
- Sign in with guest saves; confirm each active place syncs and the confirmation reports the number added.
- Include one unpublished or stale saved ID; confirm other IDs sync, the stale item remains pending, and the UI says it could not sync.
- Add another guest save while a sync is in progress; confirm it remains in the guest shortlist.
- Sign in with an existing server-side duplicate; confirm it is not duplicated and the UI does not claim it was newly added.
- Sign in, open Saved once online, enable airplane mode and reopen Saved; confirm account-scoped cached places remain visible with an offline warning and no false sync success.

## Search and trust

- Open Search without a query; confirm campuses, recent searches and live listings appear without a “0 PGs found” dead end.
- Search an area with no matches; confirm clear-filter and budget guidance.
- Search a campus with no inventory; confirm the campus-specific message, an explicitly live alternative if available, email draft, configured WhatsApp and generic form options.
- Compare each campus count with the unfiltered Search results for the same campus mapping. Confirm overlapping area terms do not count one listing twice within a tile.
- Check women-only and men-only filters against explicitly matched, “Any” and missing-preference listings.
- Check owner-reported AC and metro filters against structured values and legacy text including “non-AC,” “no AC,” “AC extra,” “not near metro” and “close to metro.”
- Use VoiceOver to confirm result and empty-state announcements, selected filter state and checkmark cues.

## Contact fallback

- On a device with no email client, select Email the housing team; confirm request details are copied and the generic enquiry form is offered.
- With a configured support number, confirm WhatsApp opens through the HTTPS `wa.me` link. With no configured number, confirm no WhatsApp action is shown.
