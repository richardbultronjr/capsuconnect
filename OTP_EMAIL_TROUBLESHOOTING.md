# Registration OTP email troubleshooting

The `/api/registration/send-otp` route uses Resend. A 502 from this endpoint means the email provider call failed; a 429 from the app means the registration OTP cooldown/rate limit was reached.

## Render environment variables

In Render > your CAPSU Connect API service > Environment, verify:
- `RESEND_API_KEY`: active Resend API key (keep it server-side; never put it in Vercel frontend code)
- `RESEND_FROM_EMAIL`: sender identity authorized by Resend
- `APP_NAME`: `CAPSU Connect`
- `JWT_SECRET`: configured (also used to HMAC the OTP unless `OTP_HASH_SECRET` is set)

For a Resend test sender, `CAPSU Connect <onboarding@resend.dev>` can only send to the email address associated with the Resend account. For arbitrary student/faculty addresses, verify a domain in Resend and use a sender at that verified domain. Do not use a Gmail address as the sender unless the provider explicitly verifies/authorizes it.

## Steps
1. Open the Render service logs and inspect `RESEND REGISTRATION OTP ERROR`. This patch logs provider status and provider error name/message without logging the OTP or API key.
2. Verify the Resend API key is active and belongs to the correct account.
3. Verify `RESEND_FROM_EMAIL` is a sender/domain authorized by that account.
4. Save environment changes and redeploy/restart the Render service.
5. Wait for the cooldown to expire, then request one OTP only. Check spam/junk if Resend reports success.

The route now restores the prior OTP record (or deletes the failed attempt record) when Resend fails, so failed sends do not unnecessarily trigger the one-minute cooldown. Successful sends remain rate-limited.
