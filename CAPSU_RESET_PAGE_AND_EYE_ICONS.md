# CAPSU Connect — Password reset page and eye icons

## Changes

- `public/forgot-password.html`: responsive light-mode email request page.
- `public/reset-password.html`: new responsive reset form, read-only registered email, new and confirm password, success state.
- `routes/auth.js`: reset link contains a one-time token **and URL-encoded registered email**. The server binds the submitted email to the stored token hash before consuming it. Existing token-only links remain supported until expiry.
- `public/js/password-reset-form.js`: reads the email and token from the link, fills the read-only email field, removes both from the browser address bar, validates the password and sends it securely to the API.
- `public/js/auth-password-tools.js` and `public/css/capsu-auth-password.css`: accessible eye/eye-off icon buttons (no Show/Hide text), centered inside password fields without overlapping text.
- Updated HTML references to `?v=3` so browser caches use the latest password styles and scripts.

## How it works

1. User opens `https://capsuconnect.vercel.app/forgot-password.html`.
2. User enters the registered email and submits.
3. The Render backend sends a text-only email via Brevo, with a direct link like:
   `https://capsuconnect.vercel.app/reset-password.html?token=<ONE_TIME_TOKEN>&email=<ENCODED_EMAIL>`.
4. The reset page displays the email as read-only, plus two password fields with eye icons.
5. The backend checks the one-time token **and** the bound email. It rejects an invalid or expired token or an email mismatch.
6. On success, the password is hashed, existing sessions are invalidated via `auth_version`, and the user can sign in.

**Security:** Reset tokens are valid for 20 minutes and one use. Do not share reset links. The token and email are removed from browser history on page load; the token is never placed in localStorage. The email field is for display and does not authorize a reset by itself.

## Deployment

1. Back up the project and database.
2. Extract the small patch into the project root, preserving `routes/` and `public/` paths.
3. Push to GitHub and deploy **Render and Vercel**.
4. Confirm Render environment variables: `APP_URL=https://capsuconnect.vercel.app`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, `MONGODB_URI` and `JWT_SECRET`.
5. Request a **fresh** password-reset email (older links may have expired).
6. Check that the email link opens the new reset page and the registered email is prefilled.
7. Reset a test account password, sign in, and confirm the link cannot be reused.
8. Verify eye icons on Student, Faculty, Admin login, registration, and password-change pages.

## Testing notes

- Node offline test suite and syntax checks passed locally.
- Chromium simulated DOM tests passed for desktop/mobile reset layout, eye-icon toggling, and mocked reset/forgot API submissions.
- Real Brevo delivery and production MongoDB/Render/Vercel integration have **not** been tested here.
- Brevo may still rewrite URLs if click tracking is enforced on the provider account; if that occurs, disable click tracking for transactional security emails in the Brevo account or consult Brevo support.
