# CAPSU Connect OTP email troubleshooting (Brevo)

The `/api/registration/send-otp` endpoint sends email through Brevo. A 502 from this endpoint means the provider request failed; a 429 from CAPSU Connect means the application cooldown or rate limit was reached.

## Render environment

- `BREVO_API_KEY`: active Brevo API key. Keep it server-side; never put it in Vercel frontend code.
- `BREVO_FROM_EMAIL`: sender address registered and verified in Brevo.
- `APP_NAME`: optional display name (`CAPSU Connect`).

## If OTP delivery fails

1. Check Render logs for `BREVO REGISTRATION OTP ERROR`. Logs include provider status details but should never include the API key or OTP.
2. Verify the API key is active in Brevo and configured in Render. If it was exposed in chat or source control, revoke it and create a replacement.
3. Confirm the sender email is verified in Brevo and transactional sending is enabled.
4. Check Brevo's transactional email logs for the recipient and provider response.
5. Check the recipient's spam/junk folder.
6. After a failed provider request, the route restores the prior OTP state or removes the failed attempt, so a failed send does not unnecessarily trigger the one-minute cooldown. Successful sends remain rate-limited.

Official docs: https://developers.brevo.com/docs/send-a-transactional-email
