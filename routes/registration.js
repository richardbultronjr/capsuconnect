"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { getDb, nextId } = require("../database/mongo");
const { isEmailConfigured, sendRegistrationOtp } = require("../services/email");

const router = express.Router();
const clean = (value) => String(value ?? "").trim();
const normalizeEmail = (value) => clean(value).toLowerCase();
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_VERIFICATION_WINDOW_MS = 60 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_SENDS_PER_HOUR = 5;

function makeOtpHash(email, code) {
  const secret = process.env.OTP_HASH_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error("OTP_HASH_SECRET or JWT_SECRET must be configured.");
  return crypto.createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
}

function equalHashes(left, right) {
  const a = Buffer.from(String(left || ""), "hex");
  const b = Buffer.from(String(right || ""), "hex");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

// Save a validated school-ID data URL under public/assets/<student ID>/.
// Filenames are deterministic: F-<student ID>.<ext> and B-<student ID>.<ext>.
const LEGACY_ASSETS_DIR = path.join(__dirname, "..", "public", "assets");
const IMAGE_TYPES = {
  "image/jpeg": { extension: "jpg", signature: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { extension: "png", signature: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/webp": { extension: "webp", signature: (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" }
};

function safeStudentFolder(studentId) {
  // Keep only filename-safe characters; never permit traversal or nested paths.
  const folder = String(studentId || "").trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  if (!folder || folder === "." || folder === "..") throw new Error("Invalid student ID for photo storage.");
  return folder;
}

// Decode and validate before writing anything. Each side is stored in its own
// MongoDB document, avoiding the BSON 16 MB document limit for two 15 MB photos.
function decodeImage(image, label, maxBytes) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(image?.data || ""));
  if (!match || match[1] !== image.mime_type) throw new Error(`Invalid ${label} image format.`);
  const type = IMAGE_TYPES[match[1]];
  const bytes = Buffer.from(match[2], "base64");
  if (!type || !bytes.length || bytes.length > maxBytes || !type.signature(bytes)) {
    throw new Error(`Invalid ${label} image or file too large (maximum ${Math.floor(maxBytes / 1048576)} MB).`);
  }
  return { bytes, mime_type: match[1] };
}

async function savePrivateSchoolIdImage(db, userId, side, decoded) {
  await db.collection("school_id_images").updateOne({ user_id: userId, side },
    { $set: { user_id: userId, side, content_type: decoded.mime_type, image_data: decoded.bytes, updated_at: new Date() } },
    { upsert: true });
  return { uploaded_at: new Date(), protected: true, side };
}

async function isEmailDomainAllowed(db, email) {
  const at = String(email || "").lastIndexOf("@");
  const domain = at >= 0 ? String(email).slice(at + 1).toLowerCase() : "";
  if (!domain) return { allowed: false, configured: true };
  const collection = db.collection("email_domains");
  const configuredCount = await collection.countDocuments({});
  // Preserve current behavior until an administrator configures the allowlist.
  if (configuredCount === 0) return { allowed: true, configured: false };
  const entry = await collection.findOne({ domain });
  return { allowed: Boolean(entry && (entry.is_allowed === 1 || entry.is_allowed === true)), configured: true };
}

async function emailAvailable(db, email) {
  const user = await db.collection("users").findOne({ email });
  if (!user || user.account_status === "rejected") return { available: true, existing: user || null };
  const message = user.account_status === "pending"
    ? "This email already has a registration waiting for administrator approval."
    : user.account_status === "suspended"
      ? "This account has been suspended."
      : user.account_status === "archived"
        ? "This account has been archived."
        : "An account with this email already exists.";
  return { available: false, message };
}

router.post("/check-email", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) return res.status(400).json({ success: false, message: "Email address is required." });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: "Invalid email address." });
    const db = await getDb();
    const domainStatus = await isEmailDomainAllowed(db, email);
    if (!domainStatus.allowed) return res.status(403).json({ success: false, message: "This email domain is not approved for CAPSU Connect registration. Please use an approved school email address." });
    const result = await emailAvailable(db, email);
    if (!result.available) return res.status(409).json({ success: false, message: result.message });
    return res.json({ success: true, available: true, message: "Email is available." });
  } catch (error) {
    console.error("POST /api/registration/check-email ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to check email address." });
  }
});

router.post("/send-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) return res.status(400).json({ success: false, message: "Email address is required." });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    if (!isEmailConfigured()) {
      return res.status(503).json({ success: false, message: "Email verification is not configured yet. Contact the administrator." });
    }

    const db = await getDb();
    const domainStatus = await isEmailDomainAllowed(db, email);
    if (!domainStatus.allowed) return res.status(403).json({ success: false, message: "This email domain is not approved for CAPSU Connect registration. Please use an approved school email address." });
    const availability = await emailAvailable(db, email);
    if (!availability.available) return res.status(409).json({ success: false, message: availability.message });

    const collection = db.collection("registration_otps");
    const now = new Date();
    const current = await collection.findOne({ email });
    const lastSentAt = current?.lastSentAt ? new Date(current.lastSentAt) : null;
    if (lastSentAt && Number.isFinite(lastSentAt.getTime()) && now - lastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.max(1, Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - lastSentAt)) / 1000));
      return res.status(429).json({ success: false, message: `Please wait ${waitSeconds} seconds before requesting another code.`, retry_after: waitSeconds });
    }

    const previousWindow = current?.sendWindowStartedAt ? new Date(current.sendWindowStartedAt) : null;
    const withinWindow = previousWindow && Number.isFinite(previousWindow.getTime()) && now - previousWindow < 60 * 60 * 1000;
    const sendWindowStartedAt = withinWindow ? previousWindow : now;
    const sendCount = withinWindow ? Number(current.sendCount || 0) : 0;
    if (sendCount >= OTP_MAX_SENDS_PER_HOUR) {
      return res.status(429).json({ success: false, message: "Too many verification emails were requested. Please try again in an hour." });
    }

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    const codeHash = makeOtpHash(email, code);
    const record = {
      email,
      codeHash,
      sentAt: now,
      lastSentAt: now,
      otpExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
      // Keep the record beyond the verification window; TTL expiry is separate from code expiry.
      expiresAt: new Date(now.getTime() + OTP_VERIFICATION_WINDOW_MS + OTP_TTL_MS),
      attempts: 0,
      verifiedAt: null,
      usedAt: null,
      sendCount: sendCount + 1,
      sendWindowStartedAt,
      updatedAt: now
    };
    await collection.updateOne({ email }, { $set: record, $setOnInsert: { createdAt: now } }, { upsert: true });

    try {
      await sendRegistrationOtp(email, code);
    } catch (emailError) {
      // Do not lock out the applicant for a failed provider request. Restore the
      // previous OTP state (if any), or remove the failed attempt's record.
      try {
        if (current) {
          await collection.replaceOne({ email }, current);
        } else {
          await collection.deleteOne({ email, codeHash });
        }
      } catch (rollbackError) {
        console.error("OTP STATE ROLLBACK ERROR:", rollbackError.message);
      }
      console.error("BREVO REGISTRATION OTP ERROR:", {
        message: emailError.message,
        statusCode: emailError.statusCode || null,
        providerMessage: emailError.providerResponse?.message || null,
        providerName: emailError.providerResponse?.name || null
      });
      return res.status(502).json({
        success: false,
        message: "We couldn't send the verification email. The email service rejected or could not deliver the request. Please check the email service configuration."
      });
    }

    return res.json({ success: true, message: `A verification code was sent to ${email}. It expires in 10 minutes.`, expires_in_seconds: 600, retry_after: 60 });
  } catch (error) {
    console.error("POST /api/registration/send-otp ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to send verification email." });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const code = clean(req.body?.otp || req.body?.code);
    if (!validEmail(email)) return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ success: false, message: "Enter the six-digit verification code." });

    const db = await getDb();
    const collection = db.collection("registration_otps");
    const record = await collection.findOne({ email });
    if (!record) return res.status(400).json({ success: false, message: "No verification code was found. Request a new code." });
    if (record.usedAt) return res.status(400).json({ success: false, message: "This verification code has already been used. Request a new code." });

    const now = new Date();
    if (record.verifiedAt && now - new Date(record.verifiedAt) <= OTP_VERIFICATION_WINDOW_MS) {
      return res.json({ success: true, verified: true, message: "Email already verified. Continue with registration." });
    }
    if (!record.otpExpiresAt || new Date(record.otpExpiresAt) <= now) {
      return res.status(410).json({ success: false, message: "This verification code has expired. Request a new code." });
    }
    if (Number(record.attempts || 0) >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ success: false, message: "Too many incorrect attempts. Request a new verification code." });
    }

    const matches = equalHashes(record.codeHash, makeOtpHash(email, code));
    if (!matches) {
      await collection.updateOne({ email, codeHash: record.codeHash }, { $inc: { attempts: 1 }, $set: { updatedAt: now } });
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - Number(record.attempts || 0) - 1);
      return res.status(400).json({ success: false, message: remaining ? `Incorrect code. ${remaining} attempt(s) remaining.` : "Too many incorrect attempts. Request a new code." });
    }

    await collection.updateOne({ email, codeHash: record.codeHash }, { $set: { verifiedAt: now, attempts: 0, expiresAt: new Date(now.getTime() + OTP_VERIFICATION_WINDOW_MS), updatedAt: now } });
    return res.json({ success: true, verified: true, message: "Email verified successfully. Continue with registration." });
  } catch (error) {
    console.error("POST /api/registration/verify-otp ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to verify email code." });
  }
});

router.post("/register", async (req, res) => {
  try {
    const b = req.body || {};
    const email = normalizeEmail(b.email);
    const role = clean(b.role || "student").toLowerCase();
    if (!["student", "faculty"].includes(role)) return res.status(400).json({ success: false, message: "Choose Student or Faculty / Teacher registration." });
    const first_name = clean(b.first_name || b.firstName);
    const last_name = clean(b.last_name || b.lastName);
    const phoneRaw = clean(b.phone_number || b.phone || b.mobile_number);
    const phoneDigits = phoneRaw.replace(/\D/g, "");
    const phone_number = !phoneDigits ? "" : phoneDigits.startsWith("63") && phoneDigits.length === 12
      ? `+${phoneDigits}` : phoneDigits.startsWith("09") && phoneDigits.length === 11
      ? `+63${phoneDigits.slice(1)}` : phoneDigits.startsWith("9") && phoneDigits.length === 10
      ? `+63${phoneDigits}` : phoneRaw;
    const student_id = clean(b.student_id || b.studentId);
    const course = clean(b.course);
    const year_level = clean(b.year_level || b.yearLevel);
    const section = clean(b.section);
    const password = String(b.password || "");
    const school_id_front = b.school_id_front;
    const school_id_back = b.school_id_back;
    const avatar_image = b.avatar_image;
    const allowedCourses = new Set(["BSCS", "BSFT", "BSOA", "BAEL"]);

    if (!email || !first_name || !last_name || !password) return res.status(400).json({ success: false, message: "Please complete all required fields." });
    if (phone_number && !/^\+639\d{9}$/.test(phone_number)) return res.status(400).json({ success: false, message: "Enter a valid Philippine mobile number in +639XXXXXXXXX format." });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    if (role === "student") {
      if (!student_id || !course || !year_level || !section) return res.status(400).json({ success: false, message: "Complete your student ID, course, year and section." });
      if (!allowedCourses.has(course)) return res.status(400).json({ success: false, message: "Please select a valid course." });
      if (!school_id_front || !school_id_back) return res.status(400).json({ success: false, message: "Upload both front and back school ID photos." });
    } else if (!clean(b.faculty_id) || !clean(b.department)) {
      return res.status(400).json({ success: false, message: "Faculty / Employee ID and department are required." });
    }
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });

    const db = await getDb();
    const domainStatus = await isEmailDomainAllowed(db, email);
    if (!domainStatus.allowed) return res.status(403).json({ success: false, message: "This email domain is not approved for CAPSU Connect registration. Please use an approved school email address." });
    const verification = await db.collection("registration_otps").findOne({
      email,
      verifiedAt: { $type: "date" },
      $or: [{ usedAt: { $exists: false } }, { usedAt: null }]
    });
    if (!verification || Date.now() - new Date(verification.verifiedAt).getTime() > OTP_VERIFICATION_WINDOW_MS) {
      return res.status(403).json({ success: false, message: "Please verify your email with the OTP before submitting registration." });
    }

    const exists = await db.collection("users").findOne({ $or: [{ email }, { student_id }] });
    if (exists && exists.account_status !== "rejected") return res.status(409).json({ success: false, message: "An account using this email or student ID already exists." });
    const base = clean(b.username) || email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
    let username = base || `student${Date.now()}`;
    let suffix = 1;
    const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    while (await db.collection("users").findOne({ username: { $regex: `^${escapeRegExp(username)}$`, $options: "i" }, ...(exists ? { id: { $ne: exists.id } } : {}) })) {
      username = `${base}${suffix++}`;
    }
    // Validate school ID and optional portrait images before account insertion.
    const frontImage = role === "student" ? decodeImage(school_id_front, "front school ID", 15 * 1024 * 1024) : null;
    const backImage = role === "student" ? decodeImage(school_id_back, "back school ID", 15 * 1024 * 1024) : null;
    const portrait = avatar_image ? decodeImage(avatar_image, "profile photo", 5 * 1024 * 1024) : null;
    const userId = exists?.account_status === "rejected" ? exists.id : await nextId("users");
    const now = new Date();
    let schoolIdPhotos = null;
    if (role === "student") {
      const front = await savePrivateSchoolIdImage(db, userId, "front", frontImage);
      const back = await savePrivateSchoolIdImage(db, userId, "back", backImage);
      schoolIdPhotos = { front, back };
    }
    const doc = {
      id: userId, username, email, password: await bcrypt.hash(password, 12),
      first_name, last_name, role, campus: clean(b.campus), department: clean(b.department),
      ...(role === "student" ? { course, year_level, section, student_id, advisor: clean(b.advisor), school_id_photos: schoolIdPhotos } : { faculty_id: clean(b.faculty_id) }),
      address: clean(b.address), phone_number: phone_number || null, birth_date: b.birth_date || null, age: Number(b.age) || null,
      account_status: "pending", email_verified: 1, avatar: portrait ? `/assets/${userId}/profile.jpg` : null, is_online: 0,
      last_seen: null, created_at: now, updated_at: now
    };
    if (exists?.account_status === "rejected") await db.collection("users").replaceOne({ id: exists.id }, doc);
    else await db.collection("users").insertOne(doc);
    if (portrait) {
      await db.collection("profile_images").updateOne({ user_id: userId },
        { $set: { user_id: userId, content_type: portrait.mime_type, data_base64: portrait.bytes.toString("base64"), size: portrait.bytes.length, updated_at: now } },
        { upsert: true });
    }
    await db.collection("registration_otps").deleteOne({ email, verifiedAt: verification.verifiedAt });
    return res.status(201).json({ success: true, message: "Email verified. Registration submitted; please wait for administrator approval.", user: { id: doc.id, username, email, role: doc.role, account_status: doc.account_status } });
  } catch (error) {
    console.error("POST /api/registration/register ERROR:", error.message);
    if (error.code === 11000) return res.status(409).json({ success: false, message: "An account with these details already exists." });
    if (/school ID image|student ID|profile photo|Invalid front|Invalid back|Invalid student ID/i.test(error.message || "")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Unable to register account." });
  }
});

module.exports = router;
