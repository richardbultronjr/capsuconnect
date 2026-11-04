"use strict";
const { getDb } = require("../database/mongo");

async function saveProfileImage(req, res, allowedRoles) {
  try {
    const role = String(req.user?.role || "").toLowerCase();
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ success: false, message: "You cannot change this profile image." });
    }
    const id = Number(req.user?.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: "Invalid account ID." });
    }

    const match = String(req.body?.image || "").match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return res.status(400).json({ success: false, message: "Choose a valid image. Images are saved as JPEG." });

    const buffer = Buffer.from(match[1], "base64");
    if (buffer.length < 4 || buffer.length > 5 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "Profile images must be smaller than 5 MB." });
    }
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9) {
      return res.status(400).json({ success: false, message: "The uploaded file is not a valid JPEG image." });
    }

    const db = await getDb();
    const user = await db.collection("users").findOne({ id }, { projection: { _id: 0, password: 0 } });
    if (!user || !allowedRoles.includes(String(user.role || "").toLowerCase())) {
      return res.status(404).json({ success: false, message: "Account not found." });
    }

    // Stored in MongoDB so it survives Render restarts/redeploys.
    await db.collection("profile_images").updateOne(
      { user_id: id },
      { $set: { user_id: id, content_type: "image/jpeg", data_base64: match[1], size: buffer.length, updated_at: new Date() } },
      { upsert: true }
    );

    // ?v= makes browsers fetch the new photo instead of a cached old one.
    const avatar = `/assets/${id}/profile.jpg?v=${Date.now()}`;
    await db.collection("users").updateOne({ id }, { $set: { avatar, updated_at: new Date() } });
    return res.json({ success: true, message: "Profile photo updated successfully.", avatar, user: { ...user, avatar } });
  } catch (error) {
    console.error("PROFILE IMAGE UPLOAD ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to upload profile photo." });
  }
}
module.exports = { saveProfileImage };