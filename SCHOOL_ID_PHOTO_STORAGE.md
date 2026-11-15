# School ID photo storage (current)

CAPSU Connect stores new student ID photos **privately in MongoDB** as binary image bytes. Each side is saved as a separate document in the `school_id_images` collection with `user_id`, `side`, `image_data`, `content_type`, `size`, `url`, and timestamps. New profile/registration portraits are saved in `profile_images`.

MongoDB also stores attachment metadata and protected API URLs under `users.registration_attachments`. Example: `/api/users/9/school-id/front`. The URL is **not** a MongoDB connection string and is only usable with an authenticated administrator session. A MongoDB URL or credentials must never be sent to the browser.

Older registrations may have saved images on Render's ephemeral filesystem. The administrator viewer will show a missing-image state if the old file has disappeared. An administrator can upload a replacement image through **Account Management > View attachments**. The file is then saved directly to MongoDB, without writing to `public/assets`.

See `CAPSU_MONGODB_REGISTRATION_PHOTOS_FIX.md` for the API routes, limits, testing, and deployment steps.
