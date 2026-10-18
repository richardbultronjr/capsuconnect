# CAPSU Connect — School ID Photo Storage

Student registration now writes the actual front/back ID photo files on the backend instead of saving their base64 contents in MongoDB.

## Folder and filenames

For student ID `2026-00123`, files are written as:

```text
public/assets/2026-00123/F-2026-00123.jpg
public/assets/2026-00123/B-2026-00123.jpg
```

The extension is selected from the validated image type (`jpg`, `png`, or `webp`). The user's MongoDB `school_id_photos` field stores each file's name, MIME type, relative path, and upload timestamp.

## Validation

- Front and back photos are both required for student registration.
- JPEG, PNG, and WEBP are supported.
- Each file is limited to 15 MB. The JSON body parser allows 45 MB to accommodate both images encoded as base64.
- The server checks the image signature and sanitizes the student ID before using it as a folder/file name.
- Registration frontend logs no longer print photo data URLs.

## Deployment warning

Render's ordinary service filesystem is ephemeral. Files written to `public/assets` can be lost when the service is redeployed, restarted, or moved. For persistent production storage, use a persistent disk or object storage (such as S3/Cloudinary) and update the save function accordingly.

Also, `public/assets` is served by Express static middleware. School ID photos are sensitive personal information; files stored there may be publicly reachable by URL. For production, use private storage and an authenticated admin-only endpoint rather than publicly serving these images.
