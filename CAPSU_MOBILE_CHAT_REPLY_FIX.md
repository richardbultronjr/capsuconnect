# CAPSU Connect — Mobile Messages: View & Reply Fix

## What changed

- Mobile inbox uses a reliable conversation-selection handler during the capture phase, before older handlers redraw conversation rows.
- Student, Faculty, and standalone Messages pages explicitly switch to the chat when a conversation is selected, including programmatic selection after starting a new conversation.
- The chat shows the selected user's name, existing messages, a reply field, Send, and a Back to Conversations button.
- Chat messages scroll within the panel and the reply field remains at the bottom.
- Desktop messaging stays in its two-column layout.
- The new v3 stylesheet and script replace the old v2 references to avoid cached old behavior.
- No backend routes, authentication, or message storage were changed.

## Files updated

- `public/student/student.html`
- `public/student/js/student.js`
- `public/faculty/faculty.html`
- `public/faculty/js/faculty.js`
- `public/messages.html`
- `public/js/messages.js`
- `public/css/capsu-mobile-messages-v3.css` (new)
- `public/js/capsu-mobile-messages-v3.js` (new)

## Deploy

1. Back up your current source code.
2. Extract the small patch over your project root (the folder containing `public`), preserving the folder structure.
3. Commit and push to GitHub. Deploy the frontend to Vercel.
4. On your phone, close/reopen the site or clear cached data; the new script and stylesheet use a new filename.
5. Log in as a student and open Messages. Tap a conversation, check the history, type a reply, tap Send, and use Back to Conversations.
6. Repeat for Faculty. If you use the standalone `/messages.html` page, test it as well.

## Verification and limitations

- JavaScript syntax checked locally.
- Browser simulation tested Student at 390px and 1280px, Faculty at 390px, and standalone Messages at 390px using mocked API responses.
- The tests exercised tap/select, message visibility, send handler (student and standalone), and Back navigation.
- Not tested with production MongoDB, Socket.IO, Render, Vercel, or a physical phone. Existing message permissions and delivery still depend on the deployed backend and network.
