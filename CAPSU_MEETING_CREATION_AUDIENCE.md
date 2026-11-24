# CAPSU Connect — Shared Faculty/Admin meeting creation

Based on CAPSU-Reset-Password-Page-Eye-Icons-FULL.zip. This update retains the prior features.

## Form

Both panels use the same responsive, light-only modal: Meeting Title, Course, Meeting For, conditional audience fields, Date, Time (Philippine time), Duration (30/60/90/120/180 minutes), Description.

- Course is the subject/catalog course, independent of the student audience. Choose General for meetings not tied to a course.
- Meeting For is required and starts unselected to prevent accidental campus-wide invitations.
- All invites active students, faculty, and administrators (not staff).
- Student requires explicit student course, year and section selections. All courses, all years, and all sections are supported. All years implies all sections. Sections are fetched from active student accounts.
- Faculty requires one or more active teachers, selected via searchable checkboxes. Search does not clear existing selections.
- All active administrators and the host are included in every newly created meeting's invitation records. The existing notification pipeline uses these records; the host is not emailed a duplicate invitation to their own meeting.

## Backend

GET /api/meetings/creation-options returns the active course catalog and teacher directory to authorized meeting creators. POST /api/meetings validates the audience and selected accounts on the server. The new fields are meeting_for and meeting_course; class_name remains the student target for class meetings, and target_year/target_section retain their previous meanings. Legacy meeting creation types are supported. Existing meetings are not retroactively changed. The existing admin access exception remains, but approval, schedule windows, cancellation, and meeting expiry still apply. Faculty-created meetings still require admin approval; admin-created meetings are approved on creation.

Invitations are upserted in batches using a reserved numeric ID range. The existing Brevo/push/in-app notification flow is reused. Large audiences can take time to notify and email delivery is subject to provider limits. No new environment variables or database migration are required.

## Deployment and tests

Back up the source and MongoDB. Extract the patch at the project root, preserving directories, or replace the project with the full archive while preserving your local secrets and configuration. Push to GitHub and deploy Render (backend) and Vercel (frontend) together. Hard refresh the browser. Do not upload your .env or credentials.

Offline tests: `npm test` — 51 tests passed. All 92 JavaScript files passed `node --check`. Isolated Chromium form tests with actual modal markup/styles and mocked API passed all three audience flows for both panels at 1280px and 390px, including UTC conversion and multi-select. Full-page browser navigation was unavailable in the test environment. No live MongoDB, LiveKit, Brevo, Render or Vercel tests were performed.

After deployment, create a test meeting with a specific student class and confirm only matching students, the host and active admins have invitations. Approve the meeting if created by faculty. Test multiple selected teachers, then All in a staging database or with a small test audience before sending campus-wide invitations. Check the date/time, meeting notifications and email provider logs. Verify that an uninvited account cannot join and that an invited admin can join during the approved meeting window.
