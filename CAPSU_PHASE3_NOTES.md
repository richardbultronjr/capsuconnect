# CAPSU Connect — Phase 3 notes

## Included

1. **Five-minute meeting-end warning scheduler** (`services/meeting-lifecycle.js`)
   - Runs in the Express/Render process every 30 seconds after MongoDB indexes initialize.
   - Finds approved/ongoing meetings ending within five minutes.
   - Uses an atomic MongoDB claim (`ending_warning_sent_at`) to avoid duplicate sends across multiple server instances.
   - Sends a web-push notification to the host and an email when Brevo is configured.
   - Delivery errors are logged and recorded as `ending_warning_delivery_error`.
   - Extending a meeting clears the warning marker so the newly extended end time can receive its own five-minute warning.

2. **Server-authorized student screen-share stop endpoint**
   - `POST /api/meetings/:id/screen-share/stop`
   - Requires a valid CAPSU bearer token.
   - Requires faculty/admin role and meeting host/admin authorization.
   - Only permits stopping a target whose account role is `student`.
   - Uses LiveKit's RoomServiceClient to unpublish the specified track server-side.
   - Request JSON: `{ "participantIdentity": "capsu-user-123", "trackSid": "TRACK_SID_FROM_LIVEKIT" }`.

3. **Email template**
   - Adds the five-minute end warning email content.

## Required deployment configuration

- `MONGODB_URI` and `JWT_SECRET` must already be configured.
- For email warnings: `BREVO_API_KEY` and `BREVO_FROM_EMAIL`.
- For web-push warnings: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`.
- For screen-share moderation: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET`.

## Important limitations / next integration

- The warning scheduler runs only while this Render service process is alive. It is not a durable external job queue. A Render restart near the warning window can delay the notification until the next scan; the atomic claim prevents duplicate delivery once claimed.
- The current LiveKit browser UI still needs a moderator action control that obtains the target's screen-share publication `trackSid` and calls the endpoint. This phase provides the server-enforced endpoint, not a finished moderation button in every participant tile.
- Mobile screen sharing remains dependent on browser/OS support. A website cannot force iOS Safari or an Android browser to expose screen capture when the platform does not support it.
- The Socket.IO `meeting:ending-soon` event is emitted to `meeting-<id>` for clients that join that room; the existing LiveKit page does not yet subscribe to that event. Push/email are the active delivery paths in this phase.

## Verification

Run:

```bash
node --check server.js
node --check routes/meetings.js
node --check services/meeting-lifecycle.js
node --check services/email.js
```

Then deploy to a staging environment and test with a meeting ending in 6–7 minutes. Confirm one host push/email arrives at the five-minute threshold. Test screen-share moderation using a student participant's actual LiveKit `trackSid`; verify faculty/admin can stop it and student accounts receive HTTP 403.
