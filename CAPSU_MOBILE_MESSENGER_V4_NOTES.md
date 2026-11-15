# CAPSU Connect — Mobile Messages (Messenger-inspired UI)

## Scope
- Mobile (<= 800px) only: Student, Faculty, and standalone Messages pages.
- Desktop two-column layout is retained.
- Rest of CAPSU Connect remains in light mode; the Messages interface has a fixed dark surface to match the supplied reference. No theme switch is added.
- Uses existing messaging API, send handlers, read receipts, and navigation.

## Included UI
- Dark Chats header and round compose button (uses the existing New Message action).
- Dark rounded search bar and touch-friendly conversation rows.
- Circular initials avatars (existing profile-photo integration can be added separately if the API supplies photos).
- Last-message previews and blue unread-count badges.
- Working All, Unread, and Groups filters (Groups matches backend-marked group conversations).
- Tapping a row opens the conversation; the existing Back to conversations control returns to the inbox.
- Dark chat view with blue sent bubbles and visible composer.

The reference shows a Communities tab. This is **not** included because the current CAPSU Connect messages backend does not provide a communities inbox. A nonfunctional tab was intentionally avoided.

## Changed files
- `public/css/capsu-mobile-messenger-v4.css` (new)
- `public/js/capsu-mobile-messenger-v4.js` (new)
- `public/student/student.html`
- `public/student/js/student.js`
- `public/faculty/faculty.html`
- `public/faculty/js/faculty.js`
- `public/messages.html`
- `public/js/messages.js`

## Installation
1. Back up your current project.
2. Extract the patch ZIP into the project root, merging `public/` and preserving folder structure. Do not extract it as a nested folder inside `public/`.
3. Commit and push to GitHub. Redeploy the frontend on Vercel.
4. Refresh mobile Chrome or open an incognito tab to bypass stale CSS/JS caches.
5. Test inbox filters, search, opening a conversation, sending a reply, and returning to the inbox on a real phone.

## Verification performed
- 13 existing Node offline tests passed.
- 66 JavaScript files passed syntax checks.
- Chromium simulated mobile tests passed at 320px and 390px for Student (filters, opening, reading, sending, back).
- Chromium simulated Faculty and standalone Messages tests passed for opening, viewing, and back; standalone also tested reply.
- Desktop Student Messages tested at 1280px to verify the two-column layout was retained.
- **Not tested:** actual production Socket.IO message delivery, production database records, or physical devices.
