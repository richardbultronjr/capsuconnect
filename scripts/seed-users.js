"use strict";
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { getDb, nextId, ensureIndexes } = require("../database/mongo");

async function main() {
  const specs = [
    { username: "admin", email: "admin@capsuconnect.test", first_name: "System", last_name: "Administrator", role: "admin", course: "", department: "", year_level: "", section: "", student_id: "", password: process.env.SEED_ADMIN_PASSWORD },
    { username: "teacher1", email: "teacher@capsuconnect.test", first_name: "Test", last_name: "Teacher", role: "faculty", course: "BS Information Technology", department: "Information Technology", year_level: "", section: "", student_id: "", password: process.env.SEED_TEACHER_PASSWORD },
    { username: "student1", email: "student@capsuconnect.test", first_name: "Test", last_name: "Student", role: "student", course: "BS Information Technology", department: "Information Technology", year_level: "1st Year", section: "A", student_id: "STU-0001", password: process.env.SEED_STUDENT_PASSWORD }
  ];
  for (const spec of specs) {
    if (!spec.password || String(spec.password).length < 12) {
      throw new Error(`Set ${spec.role === "admin" ? "SEED_ADMIN_PASSWORD" : spec.role === "faculty" ? "SEED_TEACHER_PASSWORD" : "SEED_STUDENT_PASSWORD"} to a unique password of at least 12 characters before running this script.`);
    }
  }
  await ensureIndexes();
  const db = await getDb();
  const users = db.collection("users");
  const now = new Date();
  for (const spec of specs) {
    const old = await users.findOne({ $or: [{ username: spec.username }, { email: spec.email }] });
    const record = {
      id: old?.id || await nextId("users"),
      username: spec.username,
      email: spec.email,
      password: await bcrypt.hash(String(spec.password), 12),
      first_name: spec.first_name,
      last_name: spec.last_name,
      role: spec.role,
      age: spec.role === "student" ? 18 : null,
      birth_date: null,
      address: "",
      advisor: "",
      campus: "Main Campus",
      department: spec.department,
      course: spec.course,
      year_level: spec.year_level,
      section: spec.section,
      student_id: spec.student_id,
      account_status: "active",
      email_verified: 1,
      avatar: null,
      is_online: 0,
      last_seen: null,
      created_at: old?.created_at || now,
      updated_at: now
    };
    // These accounts are intentionally maintained by username; unrelated users are untouched.
    if (old) await users.replaceOne({ id: old.id }, record);
    else await users.insertOne(record);
    console.log(`Seeded ${spec.role} account: ${spec.username}`);
  }
  console.log("Seed complete. Do not use development accounts for real users.");
}

main().catch(error => {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
});
