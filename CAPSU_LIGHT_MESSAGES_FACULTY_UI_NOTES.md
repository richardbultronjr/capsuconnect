# CAPSU Connect — Light Mobile Messages + Faculty UI

## What's changed

1. `public/css/capsu-mobile-messenger-v4.css` — retains the Messenger-inspired mobile inbox/chat layout, All/Unread/Groups filters, unread indicators, avatars, and conversation navigation, but replaces the dark-only palette with light backgrounds, dark readable text, blue accents and white message composer. No messaging API logic changed.
2. `public/faculty/faculty-student-style.css` — new scoped Faculty stylesheet that matches the Student portal's blue sidebar, profile panel, Sign out placement, blue-gradient header, welcome card, metrics, content cards, responsive navigation and light desktop messaging.
3. `public/faculty/faculty.html` — adds Faculty-only styling hook, sidebar navigation group labels and new stylesheet; keeps existing element IDs, section names and JS events.
4. `public/student/student.html` and `public/messages.html` — bump the mobile Messenger CSS version from v1 to v2 so browsers fetch the new light palette.

## Install

- **Patch ZIP:** Extract into the root of the existing `capsuconnect` project, preserving `public/` subfolders and overwriting the files above.
- **Full ZIP:** Contains the cumulative project from the latest Mobile Messenger UI release plus this update.
- Commit and push to GitHub; redeploy the **Vercel frontend**. These changes do not require a Render backend redeploy.
- On phones and desktop, hard-refresh the page or clear the site's cached files. Confirm `capsu-mobile-messenger-v4.css?v=2` is loaded in Network.

## Checks performed

- Browser simulation at 390px mobile and 1280px desktop: Student Messages conversation list, filters, open chat, send, Back; Faculty mobile Messages open/Back; standalone Messages open/send/Back.
- Faculty static browser layout reviewed at 1440px and 390px, including Dashboard, Announcements, Meetings, Messages and Profile.
- `node --test tests/*.test.js`: 13/13 offline tests passed.
- `node --check` on 71 JavaScript files: 0 syntax errors.

## Limits

- Browser checks used sample/mocked data and do not prove that deployed MongoDB, Socket.IO, image assets or user accounts work end to end.
- Existing authentication, notification, registration and meeting APIs are not modified by this visual update.
