# CAPSU Connect phone push notifications

The web-push library is an optional runtime dependency so the existing application can still boot before push is configured.

1. In the backend project, run:

   ```bash
   npm install web-push
   npx web-push generate-vapid-keys
   ```

2. Add the generated values to the backend environment (Render environment variables or local `.env`):

   ```env
   VAPID_PUBLIC_KEY=your_public_key
   VAPID_PRIVATE_KEY=your_private_key
   VAPID_SUBJECT=mailto:admin@capsu.edu.ph
   APP_URL=https://capsuconnect.vercel.app
   ```

3. Redeploy the backend. Users then open CAPSU Connect on their phone, sign in, and tap **Enable phone notifications**. The browser asks for permission and registers that device.

4. HTTPS is required for service workers and web push, except localhost during development. On iPhone/iPad, users need a supported iOS version and should add the site to their Home Screen before enabling push notifications.

If `web-push` or VAPID configuration is absent, the API returns HTTP 503 for push setup and the rest of CAPSU Connect continues to run.

## Announcement SMS

Set `BREVO_SMS_SENDER=CAPSU` (or another sender ID verified in your Brevo account). Enable transactional SMS and add SMS credits in Brevo. Registration now collects an optional Philippine mobile number in `+639XXXXXXXXX` format; existing accounts can receive SMS after their `phone_number` field is populated in MongoDB.
