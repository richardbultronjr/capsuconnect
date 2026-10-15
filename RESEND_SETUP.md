# CAPSU Connect: Resend Email OTP and Meeting Email Notifications

This version removes SMS OTP from the registration flow. Email OTP and meeting email notifications are sent by the Render backend using Resend's HTTP API and Node's built-in `fetch`; no Resend npm package is needed.

## 1. Set up Resend

1. Create/sign in to your account at https://resend.com/.
2. Create an API key in the Resend dashboard. Keep it private.
3. For real student email addresses, add a domain you own under Resend Domains and configure the DNS records Resend gives you. Once verified, use a sender address on that domain, such as `CAPSU Connect <notifications@your-verified-domain.example>`. Do not use a domain you do not own.
4. The shared `onboarding@resend.dev` sender is intended for limited initial tests and may restrict recipients according to Resend's account/testing rules; do not assume it can deliver to every student address.

Official references:
- Node.js quickstart: https://resend.com/nodejs
- Send Email API: https://resend.com/docs/api-reference/emails/send-email
- Cancel scheduled email: https://resend.com/docs/api-reference/emails/cancel-email

## 2. Configure Render

Open Render Dashboard → the `capsuconnect-api` web service → Environment, and add/update these values:

- `RESEND_API_KEY`: the API key created in Resend.
- `RESEND_FROM_EMAIL`: the exact sender address/name accepted by Resend.
- `MONGODB_URI`: your rotated MongoDB Atlas URI.
- `MONGODB_DB`: `capsuconnect`.
- `JWT_SECRET`: a long random secret; keep stable between deploys.
- `OTP_HASH_SECRET`: optional separate random secret used to HMAC OTPs; if omitted, `JWT_SECRET` is used.
- `APP_NAME`: `CAPSU Connect` (optional).
- `APP_URL`: `https://capsuconnect.vercel.app` (update if the Vercel domain changes).
- `APP_TIME_ZONE`: `Asia/Manila` (optional).
- `CLIENT_URL`: your active Vercel origins, comma-separated if multiple.

Never place `RESEND_API_KEY`, `MONGODB_URI`, or `JWT_SECRET` in Vercel frontend environment variables or client-side JavaScript. Save and redeploy the Render service after changing variables.

## 3. Registration flow

1. Student enters an email address.
2. Frontend calls `POST /api/registration/send-otp`.
3. A six-digit code is emailed to that address and expires in 10 minutes.
4. Frontend calls `POST /api/registration/verify-otp` with `email` and `otp`.
5. `POST /api/registration/register` requires a recent, verified OTP record before creating the pending student account.

Protection includes HMAC-hashed OTP storage (not plaintext), a 10-minute code expiry, five verification attempts, a 60-second resend cooldown, and a maximum of five sends per email per hour. The verified record remains valid for up to one hour, so users have time to complete the rest of the form. OTP records have a MongoDB TTL index. SMS is not used by this flow.

## 4. Meeting emails

Invited participant emails are sent when a meeting is created, approved, updated, or cancelled. If approved, a one-hour-before reminder is scheduled through Resend when the meeting is eligible for Resend's scheduling window. The reminder is stored in `meeting_email_reminders` with the provider email ID so the backend can attempt to cancel it when a meeting is changed or cancelled. Email delivery failures are logged but do not roll back a meeting operation.

Class meetings notify the users in `meeting_participants`; users not invited to the meeting are not mailed. The meeting's existing participant-access rules remain unchanged.

## 5. How to verify

1. Deploy the updated code to the GitHub branch connected to Render and Vercel.
2. Wait for both deployments to finish.
3. Register using an email you can access. Check the inbox and spam folder for the OTP.
4. Enter the OTP and complete registration. The registration should still remain `pending` for administrator approval.
5. Create a meeting with invited users whose email addresses are valid. Check the Resend dashboard Logs to confirm sends. Approved meetings scheduled more than an hour from now and within Resend's advance scheduling window should also have a scheduled reminder.
6. If Resend rejects an email, check the Render logs for `RESEND REGISTRATION OTP ERROR` or `MEETING EMAIL FAILED`, and check the Resend dashboard for the corresponding API error. Do not share your API key in screenshots or logs.
