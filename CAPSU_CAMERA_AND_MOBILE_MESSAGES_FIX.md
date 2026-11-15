# CAPSU Connect — camera overlay + mobile Messages fix

## Changes

### Meeting camera video

- `public/meeting/livekit-meeting.js` now updates the camera/initials state only when the camera video has actual frames (`readyState >= 2` and nonzero `videoWidth`).
- It listens for video metadata, first data, playback, resizing and pausing, including desktop webcams enabled after joining.
- `public/meeting/camera-layer-fix.css` explicitly hides the avatar and camera-off label when the video is active, and puts the video in front of old overlay layers.
- The video gallery keeps responsive participant tiles; screen-sharing behavior is unchanged.

### Mobile Messages

- The previous Student and Faculty mobile styles hid the conversation list. The new `capsu-mobile-messages-v2.css` makes the inbox the default mobile view.
- `capsu-mobile-messages-v2.js` switches from the conversation list to the chat when a conversation is selected and adds a Back button.
- Applies to Student, Faculty, and the standalone Messages page. Desktop layouts remain two-column.
- Uses white cards, blue accents and compact spacing inspired by the supplied mobile reference.

## Deployment

1. Back up your current code before applying changes.
2. Apply the patch with the folder structure intact, or use the full project ZIP.
3. Commit and push to the GitHub branch connected to Vercel. These changes are frontend-only; a Render redeploy is not required for this patch.
4. Hard-refresh browser pages, or clear mobile Chrome's site cache if old CSS remains.
5. Test a meeting with two users: enable the desktop camera and verify initials disappear from that tile while the video is playing; disable the camera and verify initials return.
6. On mobile, open Student Messages, confirm the conversation list is visible, tap a conversation, send a message, then tap Back. Repeat on Faculty Messages if used.

## Testing limits

The CSS/JS and offline DOM behavior were checked. The actual live camera, mobile Chrome on a real phone, LiveKit subscriptions, and deployed Vercel pages were not tested with real users.
