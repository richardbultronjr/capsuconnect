# CAPSU Connect — Dashboard Counters Fix

## What was wrong

- Student dashboard loaders and the notification script wrote different meanings into the same statistic elements. For example, `statMessages` could show the unread count or the total message count depending on which request finished last.
- The announcement loader wrote the total announcement count into the notification bell, even when the announcements had already been read.
- Meeting notifications represent **events** (invitation, change, reminder), not distinct meetings. Therefore the number of unread meeting updates can be greater than the number of meetings.
- Group-chat read state was global (`messages.is_read`), so one group member could clear another member's unread badge.
- The Upcoming meetings dashboard included completed and expired meetings.

## Fixed behavior

The authenticated endpoint `GET /api/notifications/summary` now returns both:

- `totals.announcements`: announcements visible to the account (including drafts for faculty/admin).
- `totals.meetings`: upcoming/ongoing meetings accessible to the account (not expired or completed).
- `totals.messages`: total messages in conversations to which the account belongs.
- `totals.faculty` / `totals.students`: active account counts for the relevant portal.
- `counts.unread_messages`: incoming messages not read by this user.
- `counts.unread_announcements`: visible published announcements without a read receipt.
- `counts.unread_meeting_notifications`: unread meeting events (not distinct meetings).
- `counts.total`: sum of the three unread categories.

Student and Faculty statistic endpoints reuse the same calculation. The shared dashboard script refreshes on Socket.IO notifications, tab focus, dashboard navigation, and every 30 seconds as a fallback. Opening a conversation and reading an announcement refreshes the unread counts immediately.

### Group-message compatibility

New per-member read cursors (`conversation_participants.last_read_message_id`) ensure that group members have independent unread counts going forward. Existing conversations without a cursor continue to use the legacy `messages.is_read` flag until each member opens a conversation. Read states already incorrectly cleared by the old implementation cannot be reconstructed automatically.

## Deployment

1. Back up the current project and MongoDB database.
2. Extract the patch into the repository root, keeping the existing folders. Or use the complete ZIP.
3. Commit and push the changes to GitHub.
4. Redeploy **both Render (backend) and Vercel (frontend)**.
5. Hard-refresh Student and Faculty dashboards, then sign in again if the token has expired.
6. Open DevTools > Network and check `GET /api/notifications/summary` returns HTTP 200 with `counts` and `totals`.

## Quick acceptance test

1. Student A sees 0 unread messages after opening a conversation; Student B's group unread count is unchanged.
2. Faculty sends a new message to Student A: Student A's unread Messages caption and badge increase, and the total Messages count increases.
3. Student A opens the conversation: the unread count decreases, while total Messages stays the same.
4. Faculty publishes an announcement addressed to Student A: the unread announcement count increases. Opening the announcement marks it as read and decreases the unread count.
5. A meeting expires: the Upcoming meetings count decreases after the next refresh. Old meeting links are handled by the existing expiry system.
6. Multiple updates about one meeting can produce multiple **unread updates**, even though the meeting itself is counted only once in Upcoming meetings.

## Test status

Automated tests cover summary calculations, announcement audience, meeting status, per-member unread queries, and prevention of duplicate counter writers. They do not replace a live MongoDB / Socket.IO / Render / Vercel integration test.
