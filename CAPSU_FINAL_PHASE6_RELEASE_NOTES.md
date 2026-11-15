# CAPSU Connect — consolidated Phase 6 / Final candidate

This archive contains the cumulative source based on Phase 5, with Phase 6 integration changes. It is a **release candidate**, not a production-verified deployment.

## Added / integrated
- Meeting-end countdown and host extension dialog.
- Server-side meeting expiry, LiveKit room closure with retry, and meeting notifications.
- Screen-share moderation controls connected to server-side authorization.
- Unread message, announcement, and meeting notification wiring and dashboard badges.
- Existing Phase 1–5 registration, authentication, photo, and UI improvements retained.
- Offline integration tests in `tests/final-integration.test.js`.

## Local verification
- `node --test tests/final-integration.test.js` — 5 passed.
- `node --check` on all JavaScript files — passed.
- ZIP archive integrity checked.

## Required before production
1. Back up MongoDB and your current deployed source.
2. Configure environment variables from `.env.example` and existing setup documentation; do not commit `.env` secrets.
3. Install dependencies (`npm ci`), start locally, and exercise student, faculty, and admin accounts.
4. Test real meeting creation, scheduling, join/leave, host extension, expiry, screen sharing, and role restrictions against actual LiveKit credentials.
5. Test notification delivery, email provider, browser push permissions, and reconnect behavior.
6. Test registration, photo approval, first-login password change, and invitation links end-to-end.
7. Deploy to a staging environment before promoting to Render/Vercel production.

Mobile screen sharing depends on browser/OS capture API support and cannot be guaranteed on all mobile devices.
