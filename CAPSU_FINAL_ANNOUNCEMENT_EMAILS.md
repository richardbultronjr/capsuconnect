# CAPSU Connect — Final Announcement Audience + Email Upgrade

## What changed

A newly published announcement now queues one email per active, matching account in MongoDB (`announcement_email_jobs`). Both Faculty and Admin have an audience selector. Announcements and unread counts use the same audience matching logic as email delivery.

| Audience | In-app recipients / email recipients |
|---|---|
| Everyone | Active students, faculty, staff, and admins |
| Students → All courses | All active students |
| Students → BSCS / BSOA / BSFT / BAEL / other configured course | Active students in that course only |
| Faculty only | Active faculty only |
| Faculty and staff | Active faculty and staff (not admins unless separately targeted) |
| Specific users | Only the checked active accounts |

Admins may still review all announcements, and faculty may review their own posts. **Being allowed to review an announcement does not automatically make that person an email recipient.**

## Email behavior

- Email jobs are created **only on first publication** (including publishing a draft later). Saving edits to an already published announcement does not resend emails.
- Each announcement/user pair is unique, preventing normal duplicate sends.
- Emails are queued in MongoDB, not sent inside the HTTP request. A worker sends batches, retries transient errors (up to five attempts), and resumes pending work after server restart.
- The worker verifies the announcement is still published and the user is still active, still addressed, and still has the same email before sending. Otherwise the job is cancelled.
- Email status: `pending`, `processing`, `retry`, `sent` (accepted by Brevo), `failed`, or `cancelled`.
- Admin and Faculty can select **Email status** to inspect the totals. `sent` means Brevo accepted the message; it does not guarantee arrival in an inbox.
- Existing optional SMS and browser push remain separate from the email queue. Push/SMS are not guaranteed across process restarts.
- **Important:** Do not delete or unpublish an announcement until pending emails have been processed, unless you intend to cancel them.

## Required Render environment variables

```text
MONGODB_URI=<your MongoDB connection string>
MONGODB_DB=capsuconnect
BREVO_API_KEY=<your Brevo transactional email API key>
BREVO_FROM_EMAIL=<a verified sender address in Brevo>
APP_URL=https://capsuconnect.vercel.app
```

Do not paste credentials into GitHub or share them in a ZIP. Brevo sender/domain verification and your plan's daily sending limits must be configured in Brevo. Optional worker tuning:

```text
ANNOUNCEMENT_EMAIL_BATCH_SIZE=5
ANNOUNCEMENT_EMAIL_POLL_MS=10000
```

Default is 5 messages per 10 seconds while the Render server is awake. Increasing the batch size may exceed Brevo plan limits. If Render sleeps, the worker pauses until the service wakes; queued jobs remain in MongoDB.

## Deployment

1. Back up MongoDB and your current project.
2. Apply the patch to the project root, retaining its folder structure. Or use the full ZIP.
3. Run `npm ci` and `npm test` locally.
4. Push to GitHub, redeploy the **Render backend** and **Vercel frontend**.
5. Check Render logs for `MongoDB indexes ready` and `[CAPSU announcement email] MongoDB queue worker started`.
6. Test with two active student accounts in different courses and one faculty account, each with a valid email address.
7. Publish a BSCS-only announcement. Verify only the BSCS student's email job appears and their inbox receives the message.
8. Publish Faculty Only, then Specific Users, then All Courses. Check the Email status button after each test.
9. Confirm saving an edit to an already published announcement does not generate duplicate emails.

## Files changed

- `routes/announcements.js`: publication, audience validation, queued email jobs, delivery-status API.
- `services/announcement-audience.js`: shared audience/course matching.
- `services/announcement-email-delivery.js`: persistent MongoDB email queue and worker.
- `services/announcement-notifications.js`: preserve optional SMS without duplicating queued emails.
- `services/dashboard-counts.js`: reuse the shared audience visibility rules.
- `database/mongo.js`: email-job indexes.
- `server.js`: start/stop the queue worker.
- `public/admin/admin.html`, `public/admin/js/admin.js`, `public/admin/js/announcement-editor.js`: Admin audience/recipient controls and email status.
- `public/faculty/faculty.html`, `public/faculty/js/faculty.js`: Faculty Only option and email status.
- `tests/announcement-email-audience.test.js`: audience, deduplication, cancellation, and UI contract tests.

## Limitations

- Emails are not sent without valid Brevo configuration and a running backend.
- No live Brevo/MongoDB production test was performed when packaging this release.
- A retry after a network timeout can exceptionally produce a duplicate email if Brevo accepted the first request but the response was lost. The database queue prevents normal duplicate jobs, not all provider-level duplicates.
- Email sending follows the account's **current active status** and current announcement audience at the moment of sending. If an audience is changed after publication, newly added users are **not automatically queued**; create a new announcement for a new recipient group.
- Existing old announcements are not mass-emailed retroactively.
