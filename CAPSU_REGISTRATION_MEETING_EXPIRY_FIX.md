# CAPSU Connect — Optional Phone + Automatic Meeting Expiry

## Changes

### Registration
- Phone number is optional at the form and API layers.
- The visible `+63` prefix remains fixed in the form.
- Common mobile inputs (`9171234567`, `09171234567`, `+639171234567`) normalize to the international format.
- Other filled phone inputs are stored without blocking registration; administrators may correct them later. The optional field is **not** phone-number verification.
- Existing email verification, required registration fields and photo requirements are unchanged.

### Meeting lifecycle
- The server checks scheduled meeting end times every 30 seconds while the Render process is running.
- At expiry, meetings are marked `completed` and the LiveKit room is deleted to disconnect all participants (student, faculty, admin). A failed LiveKit deletion is retried.
- Ended meetings cannot be reopened through the API. A direct old `/meeting/{code}` link is rejected, even after login.
- New LiveKit JWTs expire no later than the scheduled meeting end, reducing the risk of reconnecting with a previously issued token.
- A valid extension changes the end time and prevents expiry at the original time. Expiry uses an atomic database condition to avoid ending a concurrently extended meeting.
- Meeting list responses include `can_join` and an effective `completed` status for expired meetings.
- Student, faculty, and admin dashboards disable ended meeting Join buttons and refresh their meeting cards when schedule/status changes are detected.
- The in-meeting client listens for authenticated meeting-end events and disconnects; it also polls the server as a fallback.
- Notifications for ended meetings point to the dashboard, not an inactive room.

## Deploy
1. Back up the project and MongoDB first.
2. Extract the **patch ZIP** into the existing project root, preserving directory paths (or use the full ZIP).
3. Commit and push changes. Redeploy **both** Render backend and Vercel frontend.
4. Confirm Render logs contain `[MEETING LIFECYCLE] Meeting warnings and room expiry enabled`.
5. Hard-refresh the browser with Ctrl+Shift+R.

## Acceptance test
1. Register once with a blank phone number and once with a filled number. Both should submit after completing other required fields and email verification.
2. Create a meeting for 5 minutes from now, lasting 5–10 minutes, and approve it if required.
3. Join from separate student and faculty accounts; optionally join as admin.
4. Do **not** extend. At the scheduled end, confirm all participants disconnect, the meeting status becomes Completed, and Join is unavailable in each dashboard.
5. Try opening the old meeting URL: the API must reject it.
6. Create another meeting and extend it **before** its original end. Confirm it remains active until the new end time.

## Limits / operational notes
- The ZIP passed offline checks, but has **not** been tested with your production MongoDB, LiveKit, Render, or Vercel services.
- Render must be running to execute the 30-second background check. When idle or asleep, the next request still rejects an expired link and triggers expiry cleanup. The in-room client polls the API every 12 seconds, helping keep the backend active during sessions.
- LiveKit room deletion requires `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` to be configured on Render.
- JWTs minted by an older deployed version may remain valid until their original expiration; the new bounded TTL applies to newly issued tokens.
- No changes were made to existing account approvals or school-ID photo storage.
