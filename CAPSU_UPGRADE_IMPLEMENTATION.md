# CAPSU Connect upgrade implementation

This package is the first safe implementation batch for the requested full upgrade. Existing routes and UI are retained.

## Implemented in this batch

- Meeting room lookup now checks the scheduled start/end window on the server.
- Attendance recording now rejects joining before the scheduled start, after the scheduled end, while pending approval, or after cancellation/completion.
- LiveKit token issuance applies the same meeting-window checks. A frontend-only Join-button restriction is not relied upon.
- An expired meeting is marked completed when an access/attendance/token request reaches the API after its scheduled end.
- Added `POST /api/meetings/:id/extend` for the meeting host or an administrator. It accepts `{ "minutes": 15 }` (5–120 minutes), persists the new end time, increments the extension count, and notifies invitees using the existing meeting notification path.
- LiveKit participant metadata now identifies faculty/admin pin and student-share moderation capability. Client-side controls still need to enforce these metadata flags; server-side moderation signaling must also be added before treating this as complete.

## Remaining requested work (not yet implemented)

1. A reliable scheduled five-minute warning, host extend/end prompt, in-app notification, and email delivery. This requires a persistent scheduler/lease so multiple Render instances do not send duplicates and the process does not rely on a browser timer.
2. Auto-completion at the exact meeting end even when no one calls the API, and an idempotent ended-meeting notification.
3. Public meeting-link landing/redirect flow that preserves the room code through login/registration, then returns to the meeting after authentication.
4. Gallery cap of ten tiles plus `+N more`, participant prioritization, and responsive tile reflow.
5. Screen-share moderation enforcement, selected-tab/surface handling, and mobile browser/device capability messaging. The current LiveKit metadata is informational only until the client controls and moderation events are updated.
6. Real-time unread counters across messages, announcements, meeting notices, and dashboard widgets, including read acknowledgements and reconnect reconciliation.
7. Registration/profile image field integration with the admin review UI. Existing school-ID image upload remains separate from the profile avatar requirement.
8. Admin password management, approval-time initial password issuance, and forced password change on first login. Do not store or email plaintext passwords; use a one-time setup/reset token and bcrypt hash.
9. Gold/blue/white responsive visual redesign across student, faculty, admin, registration, and meeting pages.
10. Automated API/browser tests, migration checks, and deployment verification.

## Important existing behavior preserved

- Email OTP verification remains enabled. The phone number is stored as a normal field and does not use phone OTP.
- Existing school-ID front/back photo upload is not removed.
- Existing meeting invitation, approval, email, and push-notification flows are retained.

## Deployment note

Deploy the backend changes to Render and the frontend unchanged for this first batch. The meeting extension API is available at `POST /api/meetings/:id/extend`. It requires the existing Bearer JWT. Do not advertise the complete upgrade as finished until the remaining items above are implemented and tested.
