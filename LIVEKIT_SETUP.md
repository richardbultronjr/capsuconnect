# CAPSU Connect — LiveKit video meeting migration

This migration replaces the meeting page's custom mesh-WebRTC/Socket.IO media signaling with LiveKit. It keeps CAPSU Connect's Express API, JWT login, MongoDB meeting records, existing `room_id` values, invite checks, meeting status, and dashboard links.

## 1. Create a LiveKit project

1. Create a project in LiveKit Cloud: https://cloud.livekit.io/
2. In the project settings, copy the WebSocket URL, API key, and API secret.
3. In the Render service that runs CAPSU Connect, add these environment variables:

```env
LIVEKIT_URL=wss://YOUR-PROJECT.livekit.cloud
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret
```

Use the exact URL from the LiveKit project. Keep the API secret on Render only; never put it in Vercel environment variables or browser JavaScript.

## 2. Install the server SDK

From the project root, run:

```bash
npm install livekit-server-sdk@^2.19.1
```

Commit both `package.json` and the newly regenerated `package-lock.json`. This is important if your deployment uses `npm ci`.

## 3. Deploy

Deploy the updated project to Render and let it install dependencies. Deploy the updated `public/meeting/meetings.html` and `public/meeting/livekit-meeting.js` to Vercel as part of the frontend project. If your frontend and backend are deployed from the same repository, follow your existing deployment setup.

The meeting HTML now loads LiveKit's browser SDK and `livekit-meeting.js`; it no longer loads the old meeting-page Socket.IO client. The existing `public/meeting/meetings.js` file is left in place as a rollback reference, but is no longer used by the updated meeting page.

## 4. What the backend endpoint does

`POST /api/meetings/:id/livekit-token`:

- validates the existing CAPSU JWT;
- loads the existing meeting from MongoDB;
- checks that the user is invited, is the host, or is an administrator;
- rejects completed/cancelled meetings;
- creates a one-hour LiveKit token with a stable opaque participant identity;
- returns the LiveKit URL, room name, and token to the authenticated browser.

No new database collection or schema migration is required. LiveKit room names are derived from the existing meeting ID and room ID; CAPSU's `room_id` does not change.

## 5. Test checklist

1. Confirm Render has all three `LIVEKIT_*` variables and the service has redeployed.
2. Sign in to CAPSU Connect normally and open an existing invited meeting.
3. Confirm the page status changes to `Connected` and the browser console logs `CAPSU Connect joined LiveKit room`.
4. Join the same meeting from a second browser/device on another network.
5. Confirm each participant appears and audio/video works.
6. Test a device with no camera/microphone: joining should still work; the unavailable media should only log a warning.
7. Test microphone, camera, screen share, leave, and host/admin “End Meeting For Everyone”.
8. Test that a non-invited user receives HTTP 403 from the token endpoint and that completed/cancelled meetings cannot be joined.

## 6. Important deployment notes

- The LiveKit Cloud URL must be the secure `wss://...` URL provided by LiveKit for production.
- The API key and secret belong only in Render's server-side environment.
- The frontend still calls `https://capsuconnect-api.onrender.com/api`, matching the current meeting client configuration. If your backend's public URL changes, update `API_BASE` in `public/meeting/livekit-meeting.js`.
- LiveKit handles media transport/reconnection; Render still handles CAPSU authentication and meeting records. A sleeping/free backend can still delay token issuance even though LiveKit manages the media session.
- This code was syntax-checked, but it has not been exercised against your real LiveKit project. You must configure the credentials and test using two real devices before production use.
