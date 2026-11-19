"use strict";

const { DEFAULT_COURSES } = require("./course-catalog");
const VALID_AUDIENCES = new Set(["all", "students", "faculty", "faculty_staff", "selected"]);
const clean = value => String(value ?? "").trim();
const norm = value => clean(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
const COURSE_ALIASES = new Map();
for (const course of DEFAULT_COURSES) {
  COURSE_ALIASES.set(norm(course.code), course.code);
  COURSE_ALIASES.set(norm(course.name), course.code);
}
for (const [alias, code] of Object.entries({
  "BS COMPUTER SCIENCE": "BSCS", "BS OFFICE ADMINISTRATION": "BSOA",
  "BS FOOD TECHNOLOGY": "BSFT", "BA ENGLISH LANGUAGE": "BAEL",
  "BS INFORMATION TECHNOLOGY": "BSIT"
})) COURSE_ALIASES.set(norm(alias), code);

function normalizeAudience(value) {
  const audience = clean(value || "all").toLowerCase();
  return VALID_AUDIENCES.has(audience) ? audience : null;
}
function normalizeCourse(value) {
  const key = norm(value);
  return COURSE_ALIASES.get(key) || key;
}
function allCourses(value) {
  const key = norm(value);
  return !key || key === "ALLCOURSES";
}
function normalizeYear(value) {
  const v = clean(value).toLowerCase();
  if (!v || v === "__all_years__" || v === "all") return "";
  const m = v.match(/(?:^|\b)([1-4])(?:st|nd|rd|th)?(?:\s*year)?(?:$|\b)/);
  if (m) return m[1];
  return ({ first: "1", second: "2", third: "3", fourth: "4" })[v.replace(/\s*year$/, "")] || "INVALID";
}
function normalizeSection(value) {
  const v = clean(value).toUpperCase().replace(/\s+/g, " ");
  return !v || v === "__ALL_SECTIONS__" || v === "ALL" ? "" : v;
}
function studentMatches(user, announcement) {
  return (allCourses(announcement.target_course) || normalizeCourse(user.course) === normalizeCourse(announcement.target_course)) &&
    (!normalizeYear(announcement.target_year) || normalizeYear(user.year_level || user.yearLevel || user.year) === normalizeYear(announcement.target_year)) &&
    (!normalizeSection(announcement.target_section) || normalizeSection(user.section) === normalizeSection(announcement.target_section));
}
function isAnnouncementRecipient(user, announcement) {
  if (!user || !announcement) return false;
  const role = clean(user.role).toLowerCase();
  const audience = normalizeAudience(announcement.audience || "all");
  if (!audience) return false;
  if (audience === "selected") {
    return Array.isArray(announcement.participant_ids) &&
      announcement.participant_ids.some(id => Number(id) === Number(user.id));
  }
  if (audience === "faculty") return role === "faculty";
  if (audience === "faculty_staff") return role === "faculty" || role === "staff";
  if (audience === "students") {
    return role === "student" && studentMatches(user, announcement);
  }
  return ["student", "faculty", "staff", "admin"].includes(role);
}
function canViewAnnouncement(user, announcement) {
  if (!user || !announcement) return false;
  // Administrators may moderate all announcements; authors may review their
  // own announcements. Neither exception adds an email recipient.
  if (clean(user.role).toLowerCase() === "admin") return true;
  if (Number(announcement.author_id) === Number(user.id)) return true;
  return isAnnouncementRecipient(user, announcement);
}
module.exports = { normalizeAudience, normalizeCourse, normalizeYear, normalizeSection, studentMatches, allCourses, isAnnouncementRecipient, canViewAnnouncement };
