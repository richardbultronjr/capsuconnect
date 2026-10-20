# CAPSU Connect Admin Role & Email List Fix

## Role Management
- Shows counts for the supported roles: student, faculty, and admin.
- Searches user accounts and lets an administrator save a role change.
- API remains admin-only; the backend blocks self-role changes and prevents demoting the last administrator.
- A changed role takes effect for a new login/token; existing JWTs may retain the old role until expiry.

## Email List Management
- Add, list, mark verified/unverified, and delete individual email entries.
- Add, list, allow/block, and delete email domains.
- Routes are protected by the existing authenticateToken + requireAdmin middleware.
- Once at least one domain record exists, registration OTP and registration endpoints only accept domains marked allowed. If no domains have been configured, existing registration behavior is preserved.

## Deploy
1. Merge these files into the current repository; do not overwrite any unrelated changes.
2. Commit and push to the Render-connected Git repository.
3. Confirm Render deploy completes successfully.
4. Log in as an administrator and test Role Management and Email List Management.

## API routes added/used
- `GET /api/roles`
- `GET /api/users?search=...`
- `PUT /api/users/:id/role`
- `GET/POST /api/email-lists`
- `PUT/DELETE /api/email-lists/:id`
- `GET/POST /api/email-lists/domains`
- `PUT/DELETE /api/email-lists/domains/:id`
