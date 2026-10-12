# CAPSU Connect meeting deployment fixes

This package includes meeting-specific fixes for a Vercel frontend and Render backend:

1. The meeting HTML loads the Socket.IO client from the Socket.IO CDN rather than `/socket.io/socket.io.js` on the Vercel static domain. The Socket.IO server itself remains on Render.
2. The meeting client handles `meeting:joined`, which is the initial room-state event sent by the backend.
3. The meeting client handles the backend's `meeting:user-left` object payload and server participant-count events.
4. Microphone/camera state uses the `meeting:state` event expected by the backend.
5. The backend relays screen-share state only to authenticated participants already in that meeting room.

## Deploy

Replace the corresponding files in the GitHub repository connected to Render/Vercel with the files from this package, then push the changes. Render should deploy the backend changes; Vercel should deploy the frontend changes. Check that the Vercel project serves `public/` as its output directory and that `CLIENT_URL` in Render includes the production Vercel origin.

## Test

1. Open a meeting as the host and check browser Console for `Socket.IO client library is not loaded`; that message should be gone.
2. Check Console for `Meeting socket connected` and `Joined meeting room`.
3. Join from a second invited account/device and check for `Participant joined`, `Received WebRTC offer`, and `Remote track received` logs.
4. If Socket.IO connects but ICE remains `checking` or becomes `failed`, a TURN relay may be needed for networks that don't permit direct WebRTC connections. This package does not include TURN credentials.
