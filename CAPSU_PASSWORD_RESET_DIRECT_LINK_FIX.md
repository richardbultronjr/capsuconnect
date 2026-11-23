# CAPSU Connect — Password Reset Direct-Link Fix

## Problem

Brevo was rewriting the HTML **Reset password** button to a `*.sendibt2.com` tracking redirect. That redirect timed out for the recipient, before the CAPSU Connect reset page could load.

## Fix

- Password reset emails are now **plain text only** and contain a direct `https://capsuconnect.vercel.app/reset-password.html?token=...` URL.
- The shared Brevo email service only sends `htmlContent` when an HTML body was supplied. Other announcement and meeting emails retain their existing HTML formatting.
- One-time token hashing, 20-minute expiry, generic responses, and session invalidation remain unchanged.

## Deploy and test

1. Back up the project, apply the two updated backend files, and push to GitHub.
2. Redeploy **Render**. No Vercel change is needed for this patch.
3. Confirm `APP_URL=https://capsuconnect.vercel.app` in Render and ensure Brevo sender/API settings remain configured.
4. Request a **new** password reset email. The previous link may be expired.
5. Confirm the email shows the direct CAPSU Connect URL (not a `sendibt2.com` redirect), open it, set a new password, and sign in.
6. Do not share password reset URLs or tokens publicly.

## Limitations

Brevo may enforce tracking for some accounts; there is no universally supported per-message API switch to disable click tracking. Plain-text-only messages avoid the HTML anchor rewriting that caused this failure. If Brevo still rewrites links in your account, contact Brevo support or switch the password-reset delivery provider. Do not use a third-party URL shortener for reset links.

The patch was tested offline, not against your production Brevo account.
