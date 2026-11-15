# CAPSU Connect Phase 4 — unread notifications

## Included
- `GET /api/notifications/summary`: authenticated unified unread totals for messages, eligible published announcements, and meeting notification records.
- `POST /api/notifications/announcements/:id/read`: authenticated, audience-checked, idempotent announcement read receipt stored in `announcement_reads`.
- Chat sockets join a private `user:<id>` room and emit `notification:changed` to other conversation members after a message is sent.
- Publishing an announcement emits `notification:changed` to each eligible recipient's private room.
- `public/js/unread-notifications.js` refreshes counts on page load, focus, visibility changes, socket events, and every 30 seconds; it updates common badge selectors and dispatches `capsu:unread-counts`.
- The unread-count script is included on student, faculty, and admin dashboard pages.
- Opening a conversation marks its messages read and refreshes the global counts.

## Frontend announcement read integration
For each announcement card or open action, add `data-announcement-id="<numeric id>"` to the clickable element. The shared unread script will submit the read receipt and refresh totals. Existing announcement templates should use the announcement's real numeric ID; do not hardcode IDs.

## Meeting notification count
The summary reads unread meeting records from the existing `notifications` collection with `type` in `meeting`, `meeting_update`, or `meeting_reminder`, and `is_read` unset/false/zero. Ensure meeting notification writers use these fields for inclusion in the total. If meeting notifications are stored in another collection or use other type names, map them before deployment.

## Deployment
1. Deploy the backend and frontend together.
2. Confirm the frontend's Socket.IO client library is loaded on each dashboard page for instant updates. If it is not, the 30-second/focus refresh still updates counts.
3. Verify each authenticated role can call `/api/notifications/summary`.
4. Test with two users: send a message, verify the recipient's badge increments, open the conversation, and verify it decrements.
5. Publish an announcement to each audience type, attach `data-announcement-id` to its open/read action, and verify only eligible recipients count it.
6. Verify meeting notification records use the documented collection/fields.

## Notes
- Existing message unread counts are conversation-level and rely on the existing `messages.is_read` field.
- Announcement read receipts are per-user and do not alter the announcement document.
- Counts are refreshed from the server; the browser does not guess or locally mutate authoritative totals.
- Real-time announcement/message events require the authenticated Socket.IO connection. Polling remains as a fallback.
