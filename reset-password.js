"use strict";
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { getDb } = require("./database/mongo");

async function main() {
  const identifier = String(process.env.RESET_USER || "").trim();
  const password = String(process.env.RESET_PASSWORD || "");
  if (!identifier) throw new Error("Set RESET_USER to the target username or email.");
  if (password.length < 8) throw new Error("Set RESET_PASSWORD to a password of at least 8 characters.");
  const db = await getDb();
  const escaped = identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const user = await db.collection("users").findOne({ $or: [{ username: { $regex: `^${escaped}$`, $options: "i" } }, { email: identifier.toLowerCase() }] });
  if (!user) throw new Error("User not found.");
  await db.collection("users").updateOne({ id: user.id }, { $set: { password: await bcrypt.hash(password, 12), updated_at: new Date() } });
  console.log(`Password reset successfully for ${user.username}.`);
}
main().catch(error => { console.error("RESET PASSWORD ERROR:", error.message); process.exitCode = 1; });
