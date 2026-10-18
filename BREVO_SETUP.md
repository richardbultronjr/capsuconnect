# CAPSU Connect — Brevo Transactional Email Setup

Email OTP and meeting notifications use Brevo transactional email through its HTTP API. No Brevo SDK dependency is required; the backend uses Node.js built-in `fetch`.

## Render environment variables

Configure these on the Render backend service (not in Vercel frontend variables):

- `BREVO_API_KEY`: a new Brevo API key. Revoke any key that was exposed in chat or source control.
- `BREVO_FROM_EMAIL`: a sender address verified in Brevo. A display-name form such as `CAPSU Connect <notifications@your-domain.example>` is also accepted.
- `APP_NAME`: `CAPSU Connect` (optional).
- `APP_URL`: `https://capsuconnect.vercel.app` (adjust if your frontend URL differs).
- `APP_TIME_ZONE`: `Asia/Manila` (optional).

Keep `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, `OTP_HASH_SECRET`, and `CLIENT_URL` as currently configured. Do not put API keys or database credentials in client-side code.

## Registration OTP flow

1. The frontend calls `POST /api/registration/send-otp`.
2. The backend emails a six-digit OTP through Brevo.
3. The OTP expires after 10 minutes and is stored as an HMAC hash.
4. The user calls `POST /api/registration/verify-otp`; registration requires a recently verified OTP.

The route retains the existing verification attempts, resend cooldown, send-rate limits, and rollback when a provider send fails.

## Meeting notifications and reminders

Meeting invitation/status emails use the same Brevo service. Approved meeting reminders are scheduled using Brevo's transactional email API. Brevo supports scheduled transactional emails up to 72 hours ahead; meetings outside that window will not get a scheduled reminder from this flow. Existing reminder records may still have the legacy `resend_email_id` field; cancellation handles that field for compatibility.

## Deploy and test

1. Set the Render environment variables above.
2. Deploy the backend code.
3. Register with an email address you can access and test OTP delivery.
4. Check Render logs for `BREVO REGISTRATION OTP ERROR` if sending fails, and check Brevo transactional logs. Never log or share the API key or OTP.

Official docs: https://developers.brevo.com/docs/send-a-transactional-email and https://developers.brevo.com/docs/schedule-batch-sendings
