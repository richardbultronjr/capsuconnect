# Faculty Group Chat

## Feature
- Only authenticated accounts with the `faculty` role can create course group chats.
- Faculty can multi-select course, year level, and section filters.
- The student picker lists active student accounts matching all selected filter categories.
- Faculty can select multiple students, then create a named group chat.
- The group contains only the faculty creator and the student IDs selected at creation.
- Group membership is enforced by the existing conversation participant records. Message history and Socket.IO room access remain guarded by membership checks.
- Students and admins cannot use the group creation endpoints.

## Files changed
- `routes/messages.js`: faculty-only group filter, student directory, and group creation APIs; protects the legacy generic group creation endpoint for non-faculty.
- `public/messages.html`: conversation creation modal.
- `public/js/messages.js`: direct-message picker, conversation list, multi-select group creator and chat behavior.
- `public/css/messages.css`: responsive modal and gold-accent styling.

## Deploy
Deploy the updated backend and frontend together. Ensure the JWT contains a `role` claim matching the stored role (`faculty`, `student`, or `admin`), and that active student records have `course`, `year_level`, and `section` fields populated. Test with a faculty account and a student account; confirm a student receives 403 when attempting `POST /api/messages/groups`.
