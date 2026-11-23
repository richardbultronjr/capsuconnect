# CAPSU Connect — Authentication, Meeting Kick, Filters and Layout Update

## Implemented

- **Forgot password** on Student, Faculty and Admin sign-in pages. A request emails a 20-minute, single-use password reset link through Brevo. The token is randomly generated and stored only as a SHA-256 hash in MongoDB. Reset invalidates old login sessions (`auth_version` increment). Responses do not reveal whether an account exists.
- **Show / Hide password** buttons on the sign-in and registration forms and reset page.
- **Student → Faculty direct messaging**: the New Conversation directory now includes active Faculty/Staff as well as Students; the Faculty contact button preselects the faculty recipient rather than clearing it.
- **Kick / Allow rejoin** in the in-meeting Faculty/Admin participant controls. Kick state is stored in `meeting_kicks`; room details, LiveKit token, attendance, status and controls endpoints reject kicked students. LiveKit removeParticipant disconnects a connected student. The **signed LiveKit webhook** removes any kicked student who tries to reconnect using a previously issued token. Token validity at connection is shortened to 45 seconds.
- **Faculty meeting targeting**: course → year → section cascading choices, validated on the server when creating class meetings. Admin class meeting creation also has course/year/section fields.
- **Student list filters**: announcement date + newest/oldest; meetings upcoming-first/recent/oldest, host, upcoming/ongoing/ended.
- **Faculty and Admin list filters**: announcements date, sort, course, priority; meetings sort, host, status, course, year, section. All filters are applied to records returned by the authorized API, not used as an access-control substitute.
- **Layout fixes**: shared responsive CSS and admin meeting table column alignment, separators and horizontal scroll on narrow screens.

## Deployment

1. Back up the project and MongoDB database. Apply the patch or extract the full project.
2. Configure Render environment: `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, `APP_URL=https://capsuconnect.vercel.app`, and existing LiveKit variables.
3. Ensure the **signed LiveKit webhook** is enabled at `https://capsuconnect-api.onrender.com/api/livekit/webhook`. Without the webhook, a previously issued LiveKit JWT might allow a kicked student to reconnect briefly before its expiry. The REST join path is still blocked.
4. Redeploy **Render and Vercel**, then hard-refresh the browser.
5. Verify email delivery and password reset with a test account. Reset links require a verified Brevo sender.
6. Create a test class meeting for a particular course, year and section; confirm only matching students are invited.
7. Join with a Faculty and Student account. Kick the student; confirm disconnection, denied rejoin, and successful rejoin after **Allow rejoin**.
8. Test list filters, sorting and responsive tables on phone and desktop. Existing meetings created before this update may not have year/section metadata and will only appear under All years/All sections.

## Verification scope

The project includes offline Node.js tests and simulated browser checks for the new filters. Production MongoDB, Brevo, LiveKit and mobile-device tests must still be performed. This package does not claim to have verified live service delivery or every device's layout.
