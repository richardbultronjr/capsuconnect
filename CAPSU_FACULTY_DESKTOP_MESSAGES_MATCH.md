# CAPSU Connect — Faculty Desktop Messages Matches Student UI

## Scope
- Faculty desktop Messages now matches the Student desktop Messages layout: plain page heading, white two-column chat panel, 320px conversation list, compact rows with circular initials, blue selected conversation, readable incoming/outgoing bubbles, and a bottom message composer.
- The existing Faculty conversation API, search, message submission, and new-message button remain unchanged.
- The existing mobile Faculty Messages styling and behavior are retained. This stylesheet only applies at viewport widths >= 801px.

## Changed files
- `public/faculty/faculty.html` — adds the conversation-list subtitle and loads the desktop-only stylesheet last.
- `public/faculty/faculty-desktop-messages-student-match.css` — desktop-specific Student-style UI rules.

## Install
Copy both files to the same paths in your CAPSU Connect project. Push to GitHub and redeploy the frontend on Vercel. Hard-refresh to clear cached CSS. Render/backend changes are not required for this visual update.

## Tests
Simulated Chromium browser tests covered the Faculty desktop and mobile message UI, conversation selection, search, unread/group filters, message display, reply submission, and mobile Back navigation. Live messaging on Vercel/Render was not tested.
