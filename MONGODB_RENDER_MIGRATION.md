# CAPSU Connect: Render + MongoDB Atlas

This source version replaces active REST route database access with MongoDB Atlas collections. It preserves numeric `id` fields and snake_case document fields to reduce frontend/API changes.

## Environment variables

Set these in Render's backend service Environment settings:

- `MONGODB_URI`: connection string from Atlas (use a rotated password if a prior password was exposed).
- `MONGODB_DB`: `capsuconnect`.
- `JWT_SECRET`: newly generated random secret. Keep it private and stable across restarts so valid tokens continue to verify.
- `CLIENT_URL`: `https://capsuconnect.vercel.app`.

Render's health check path can be `/healthz`. The app also exposes `/api/health`, `/api/test`, and `/api/db-test`.

## Render commands

- Build: `npm install`
- Start: `npm start`

The server binds to `process.env.PORT` and `0.0.0.0`.

## Seed three development accounts

Run locally from the backend project folder with environment variables set in the terminal. Do not hardcode seed passwords in source control.

PowerShell example:

```powershell
$env:MONGODB_URI="<your Atlas URI>"
$env:MONGODB_DB="capsuconnect"
$env:SEED_ADMIN_PASSWORD="<unique-password-at-least-12-characters>"
$env:SEED_TEACHER_PASSWORD="<different-unique-password-at-least-12-characters>"
$env:SEED_STUDENT_PASSWORD="<another-unique-password-at-least-12-characters>"
npm run seed:users
```

The seed script creates or refreshes only `admin`, `teacher1`, and `student1`. It stores bcrypt hashes, never plaintext passwords. These are development accounts; change their passwords and emails before real deployment.

## Collections

The app uses `users`, `announcements`, `meetings`, `meeting_participants`, `conversations`, `conversation_participants`, `messages`, `email_domains`, `email_list`, `guest_access`, and `_counters`.

For class meetings, `meetings.class_name` is compared to `users.course`, ignoring letter case and whitespace. Students can list or open only meetings in `meeting_participants`. Socket.IO authenticates using the JWT passed in the handshake and validates the room invitation against MongoDB; browser-supplied user identity is not trusted.

## Frontend API URL

The frontend's shared API helpers and direct request URLs point to `https://capsuconnect-api.onrender.com/api`. If the Render service URL changes, update those API base values and redeploy the frontend. CORS allows the production Vercel domain plus local development origins.

## Important deployment notes

- Do not include `.env`, `.git`, `node_modules`, or private SQL dump data in a deployment archive.
- MongoDB data is not automatically imported from a MySQL SQL dump. This version is prepared for fresh MongoDB data and the provided seed script; it does not convert historical SQL records into documents.
- Keep a backup of the original source before replacing your repository files.
- Verify login, registration, admin user management, announcements, faculty/student profiles, conversation membership, meeting creation, meeting invitation access, and WebRTC signaling after deployment.


## Resend email OTP + meeting notifications

Set these additional environment variables in the **Render backend service** (not in Vercel):

- `RESEND_API_KEY`: create an API key in the Resend dashboard.
- `RESEND_FROM_EMAIL`: a sender address permitted by Resend, e.g. `CAPSU Connect <onboarding@resend.dev>` for limited testing. To send production mail to arbitrary student email addresses, verify a domain you control in Resend and use an address on that verified domain.
- `APP_NAME`: optional, defaults to `CAPSU Connect`.
- `APP_URL`: optional, defaults to `https://capsuconnect.vercel.app`.
- `APP_TIME_ZONE`: optional, defaults to `Asia/Manila`.
- `OTP_HASH_SECRET`: optional; if omitted, `JWT_SECRET` is used to HMAC OTP values before storing them.

### Registration verification

The public registration flow sends a six-digit email OTP via `POST /api/registration/send-otp`, verifies it with `POST /api/registration/verify-otp`, and requires a recent verified OTP before accepting `POST /api/registration/register`. Codes expire after 10 minutes, the verify endpoint limits attempts, and the send endpoint throttles resend requests. OTP values are stored as HMAC hashes, not plaintext. A verified email registration still enters the existing `pending` approval status. SMS OTP is not used.

### Meeting email notifications

Invited users receive an email when a meeting is created, approved, updated or cancelled. Approved meetings also attempt to schedule an email reminder one hour before start using Resend's scheduled email API, provided the meeting is eligible for Resend's scheduling window. Scheduled reminder IDs are stored in `meeting_email_reminders` so the backend can attempt to cancel them when a meeting is rescheduled, cancelled or deleted. Email failures are logged and do not roll back meeting creation.

Resend's API is called from the backend using Node's built-in `fetch`, so no additional npm package is required. Official docs: https://resend.com/docs/api-reference/emails/send-email and https://resend.com/docs/api-reference/emails/cancel-email.
