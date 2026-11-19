# CAPSU Connect — Meeting Moderation + Announcement Targeting and Formatting

## What's included

### LiveKit meeting controls
- Authenticated **Admin** and invited **Faculty** can open **Manage students** in an active meeting.
- Each connected student has **Block / Allow Mic, Camera, Share, Chat** actions. A restriction remains stored in MongoDB (`meeting_student_permissions`) until a moderator allows the feature again.
- LiveKit participant permission updates enforce the microphone, camera, screen-share, and data-publishing restrictions on the server. The student UI also disables restricted controls and polls for changes.
- **Student joining settings** let moderators choose whether microphone, camera and screen sharing start OFF. Defaults are OFF. This is a startup setting, **not** a permanent lock: use Block to prevent enabling.
- **Chat restriction:** LiveKit's `canPublishData` permission controls all data messages. As a result, blocking meeting chat also temporarily disables **reactions and raised-hand signals** for that student.
- Staff/other non-faculty roles cannot moderate student permissions. Students cannot change their own restrictions.
- Moderation applies only to active meetings and invited active student accounts. Moderation is denied when the meeting ends.

### Important LiveKit setup for reconnect enforcement
In your LiveKit dashboard, add a webhook endpoint:

`https://capsuconnect-api.onrender.com/api/livekit/webhook`

Enable the `participant_joined` event. The webhook is verified with your existing `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` and reapplies stored restrictions on participant reconnects, including with previously issued tokens. **Without this webhook, already-issued LiveKit tokens may temporarily restore old permissions after a reconnect.** Configure this before relying on restrictions for production.

The Render backend must be publicly reachable for webhook delivery. Review LiveKit's webhook delivery logs if reconnect permissions do not apply.

### Announcement audiences
- Student audience now supports **Course → Year → Section**. `All courses`, `All years`, `All sections` remain available.
- Sections are loaded from the active student records matching the selected course and year. Choose a year before selecting a specific section.
- The same recipient predicate is used for announcement visibility, initial email queueing, and email retry/revalidation. New emails are sent only to active students matching all selected fields.
- `Selected users`, `Faculty`, `Faculty & Staff`, and `Everyone` continue working as before.
- If an announcement was already published and emails already sent, editing its audience **does not unsend old emails** or send a second batch. A new announcement is required for a new email broadcast.

### Announcement editor
- Both Faculty and Admin can format content with **Bold, Italic, Heading, Bullets, Numbers, Link, Preview**.
- Formatting is stored as a safe subset of Markdown; raw HTML is escaped on display and in email HTML.
- Admin can now click **Edit** on an existing announcement. Faculty's existing Edit action remains.
- Markdown syntax examples:
  - `**Important**` = bold
  - `*Reminder*` = italic
  - `## Heading` = heading
  - `- Item` = bullet
  - `1. Item` = numbered item
  - `[Campus website](https://example.com)` = clickable link

## Deployment
1. Back up the CAPSU Connect project and MongoDB data.
2. Extract the patch into the project root (or use the full ZIP), preserving folder paths.
3. Push to GitHub. Redeploy **Render** (new API routes/webhook) and **Vercel** (new UI).
4. Configure the signed LiveKit webhook in the LiveKit dashboard.
5. In a test meeting, join with Admin/Faculty and Student in different browsers. Confirm each Block action immediately stops the media and prevents re-enabling; Allow restores access. Test disconnect/reconnect.
6. Test a student announcement for one course/year/section, verify another section does not see it and is not emailed. Use test accounts before broadcasting to the campus.
7. Test editing and previewing formatting in both Admin and Faculty, then check Student view and email HTML.

## Verification scope
- Local Node.js syntax checks and offline tests validate the code structure, audience matching, permission grants and safe Markdown formatting.
- A local Chromium browser test validates formatting controls and Admin course/year/section form behavior.
- **Not verified:** live MongoDB writes, LiveKit permission updates/webhooks, Vercel/Render deployment, actual student device tracks, Brevo delivery. Do not treat offline tests as proof of production enforcement.
