# CAPSU Connect · Phase 5 (meeting invitations, registration photos, account security and visual palette)

This package is cumulative: it contains the files from the Phase 4 archive plus the Phase 5 modifications. The older Phase 1–4 notes are preserved. It is **not a verified production deployment**.

## Implemented

### 1. Meeting invitation through login / registration
- `/meeting/:code` continues to use the existing meeting page and backend. If the visitor has no token, the LiveKit client redirects to `/student-login.html?redirect=/meeting/<code>`.
- On login screens, a local meeting URL (`/meeting/<code>`) remains attached to registration and login links. After successful login, the existing role login handler returns users to that meeting rather than redirecting to their dashboard.
- Registration preserves the link through `/pending.html`. **New applicants cannot automatically join until an administrator approves their registration.** This is deliberate; the meeting API still checks authorization and invitation membership.
- Redirect targets are limited to a same-origin `/meeting/<code>` URL; arbitrary external redirects are not permitted.

### 2. Registration portrait and protected school-ID photo review
- An optional JPG/PNG/WEBP portrait upload (maximum 5 MB) is available to students and faculty during registration, with a client-side preview. Once approved, the avatar uses the existing `/assets/:id/profile.jpg` API endpoint and `profile_images` MongoDB collection; it survives Render redeploys.
- **New school-ID front/back files** (up to 15 MB per side) are now validated and stored in separate **private MongoDB `school_id_images` documents**, not `public/assets`. Each is a binary buffer in its own document to stay under MongoDB's 16 MB document size limit. The JSON request size limit is now 55 MB for two ID photos plus a portrait.
- An administrator can review each ID side and the portrait from the existing Pending Approvals photo modal. The frontend uses authenticated fetches and temporary object URLs; images are not linked directly from public static assets.
- Public direct requests for old `/assets/<folder>/F-*` or `B-*` ID files are blocked. Admins can access legacy ID files through a read-only authenticated fallback if those files still exist on the API host. **Legacy ID files lost during Render restarts cannot be recovered from the legacy path alone.**
- Rejected applicants' MongoDB ID and portrait images are deleted when the admin sets status to `rejected`. Other record retention remains governed by existing application behavior.
- A MongoDB unique index is added to `(user_id, side)` for school-ID images.

### 3. Admin account password controls
- Admin Account Management has a **Reset password** button for accounts other than the current administrator.
- It generates a **unique cryptographically random temporary password**, hashes it with bcrypt, increments `auth_version` to invalidate prior sessions on the updated API/socket code paths, and shows the temporary password once in an administrator dialog.
- Administrators must copy and privately deliver that credential to the account owner; no automatic email of plain-text credentials is performed.
- Newly admin-created accounts with an administrator-specified password are marked `must_change_password` so they must change it on the first login. Existing self-registered users **retain the password they created** after approval; approval does not replace it.
- Sign-in with an admin-issued temporary password returns a 15-minute password-change-only JWT. The new `/change-password.html` page requires a new 12+ character password with uppercase, lowercase and digits. On completion the API hashes it, clears `must_change_password`, increments `auth_version`, issues a new normal token, and routes to the meeting invitation or role dashboard.
- The API middleware, meetings API, messages API, and chat/meeting sockets deny temporary password-change tokens and sessions invalidated by a reset.
- **Security difference from the original request:** the common known password `Pass.1234` is **not** assigned to everyone. A shared password for all newly approved accounts would make takeovers predictable. Each reset instead gets its own one-time credential.

### 4. Gold / blue / white design
- New `/css/phase5-blue-gold.css` is referenced from 21 existing non-empty HTML pages and the password-change page.
- Uses navy/royal blue glass panels, restrained gold accents and calls-to-action, white text, keyboard focus outlines and responsive rules without replacing existing page logic or layouts.
- Existing deep custom inline styles may need additional page-by-page visual QA. This is a shared visual theme rather than a component-by-component UI rebuild.

### 5. Supporting fixes
- Existing `/admin/users.html` had a stylesheet link to a non-existent `/css/admin.css`; it now references `/admin/css/admin.css`.
- Four HTML pages reference Socket.IO client JS on the Render API host instead of assuming the frontend Vercel host serves `/socket.io/socket.io.js`.

## What remains unchanged
- Email OTP verification is still required for registration; **phone number has no OTP request or verification**. It is simply normalized and stored.
- Existing invitation authorization and meeting scheduling rules remain enforced by the backend.
- Existing Phase 1–4 notification and meeting functionality is preserved, with the limitations described in their notes (including pending in-meeting extension dialogs, moderator screen-sharing controls and notification integrations).

## Deploy / manual QA checklist
1. Back up the production MongoDB database before deployment. **Do not upload `.env` or secrets** to a public Git repository.
2. Apply the entire cumulative project to the repository, then deploy the Node backend to Render and the `public/` frontend to Vercel. Verify Render MongoDB indexes run successfully. No package.json dependency changes are needed.
3. Try registration as student with two ID photos and an optional portrait; verify Pending Approvals can show each image and unauthorized access to ID photos returns 401/403/404. Repeat as faculty with portrait only.
4. Approve the applicant; sign in with the user's original self-chosen password; verify profile portrait and existing role dashboard.
5. From Admin Account Management, reset another test account password. Copy the temporary password, log out, sign in as the target account, confirm the forced change screen, set a private password, and verify subsequent login and expired session behavior.
6. Open a real meeting invitation in a logged-out browser: verify login, register and pending links retain `redirect`; verify approved invitees reach the same meeting and uninvited users receive a denial.
7. Test both desktop and mobile display widths, including faculty, student, admin, registration, in-meeting and pending screens. Run a live LiveKit and MongoDB integration test before presenting these changes as production-ready.

## Verification performed for the archive
- Syntax checks using `node --check` for every `.js` file, including server and browser code.
- HTML resource link audit for local scripts and styles.
- No live database, email provider, push provider, LiveKit room, Render instance or Vercel deployment was available in this isolated working environment.
