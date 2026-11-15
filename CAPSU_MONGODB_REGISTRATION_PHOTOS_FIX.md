# CAPSU Connect — MongoDB Registration Photos Fix

## Why account 9 returned 404

A 404 from `/api/users/9/registration-photo` or `/api/users/9/school-id/front` means the backend could not find that image. The original project already stored **some** registration images in MongoDB, but older records may reference files in `public/assets/<student_id>` on Render's ephemeral filesystem. Those files can disappear on redeploy. An optional portrait may also never have been uploaded.

The patch does not invent or recover missing image bytes. Ask the applicant to supply a copy and upload it through Admin > Account Management > View attachments.

## New behavior

- All new student front/back ID images are stored in `school_id_images` as MongoDB binary (`image_data`), one document per side.
- New registration portraits and updated profile photos are stored in `profile_images` as MongoDB binary.
- `users.registration_attachments.portrait`, `.front`, `.back` contain metadata and a protected **API URL** (not a disk path).
- Image URLs are `/api/users/:id/registration-photo`, `/api/users/:id/school-id/front`, and `/api/users/:id/school-id/back`. They require an administrator Bearer token.
- `GET /api/users/:id/attachments` reports which images actually exist. The admin UI checks this first and no longer requests absent images (avoiding expected 404 console noise).
- `POST /api/users/:id/attachments/:kind` accepts `{ "image": "data:image/jpeg;base64,..." }` for `kind` of `portrait`, `front`, or `back` (admins only). Use the admin UI instead of manually composing this request.
- The admin attachment viewer includes **Upload / replace** controls. Uploading a new photo overwrites the previous photo for that account and kind.
- Existing base64 profile images remain readable; old school-ID files are readable only if the original disk file still exists. If the old file is gone, the applicant must provide a replacement.

## Deployment

1. Back up MongoDB first (especially the `users`, `school_id_images`, and `profile_images` collections).
2. Deploy the changed backend files to Render, including `services/registration-images.js`.
3. Deploy `public/admin/admin.html` and `public/admin/js/admin.js` to Vercel.
4. Hard-refresh Admin (`Ctrl+Shift+R`) and sign in with an administrator account.
5. Open **Account Management > View attachments** for account 9.
6. For a missing image, choose a JPEG, PNG, or WebP file and click **Save image**. The image is stored in MongoDB and can then be previewed.
7. Repeat for school ID back if missing. A profile photo is optional.

### Limits

Portrait: 5 MiB. Each school ID side: 15 MiB. Files are validated by MIME type and signature. School-ID images are private and must not be placed under publicly served `/assets` paths.

### Troubleshooting

- 401/403: admin token missing, expired, or user lacks admin role.
- 404 on `GET /api/users/9/attachments`: account 9 does not exist in the database used by the deployed API.
- `available: false`: no image bytes in MongoDB and no usable legacy disk file. Upload a replacement.
- 500: inspect Render logs and verify `MONGODB_URI`, `MONGODB_DB`, database permissions and available Atlas storage.
- 413: image exceeds configured upload limits.

The `url` field is an application URL that streams bytes **from MongoDB** after authorization. A `mongodb://` connection string must never be placed in the browser or exposed to clients.

Offline tests are not a substitute for testing with the live MongoDB/Render/Vercel setup.
