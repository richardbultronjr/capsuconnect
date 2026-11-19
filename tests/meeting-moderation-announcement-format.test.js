"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { livekitGrant, cleanPermissions, cleanJoinDefaults, studentPermissions } = require("../services/meeting-permissions");
const { isAnnouncementRecipient, normalizeYear, normalizeSection } = require("../services/announcement-audience");
const { render } = require("../public/js/announcement-format");
const read = rel => fs.readFileSync(path.join(__dirname, "..", rel), "utf8");

test("LiveKit student media restrictions only grant permitted sources", () => {
  const p = { mic: false, camera: true, screen: false, chat: false };
  const grant = livekitGrant(p);
  assert.deepEqual(grant.canPublishSources, [1]);
  assert.equal(grant.canPublishData, false);
  assert.equal(grant.canSubscribe, true);
  const none = livekitGrant({ mic: false, camera: false, screen: false, chat: false });
  assert.equal(none.canPublish, false);
  assert.deepEqual(none.canPublishSources, []);
  assert.equal(cleanPermissions({ mic: false }).camera, true);
});

test("New student join settings default to camera/mic/screen off", () => {
  assert.deepEqual(cleanJoinDefaults(), { mic_off: true, camera_off: true, screen_off: true });
  assert.equal(cleanJoinDefaults({ mic_off: false }).mic_off, false);
});

test("Saved student permissions are retrieved from the database", async () => {
  const db = { collection(name) { assert.equal(name, "meeting_student_permissions"); return {
    findOne(query) { assert.deepEqual(query, { meeting_id: 12, user_id: 9 }); return { permissions: { mic: false, camera: false, screen: true, chat: false } }; }
  }; } };
  assert.deepEqual(await studentPermissions(db, 12, 9), { mic: false, camera: false, screen: true, chat: false });
});

test("Student course, year, section audience matches only intended students", () => {
  const a = { audience: "students", target_course: "BSCS", target_year: "3", target_section: "A" };
  assert.equal(isAnnouncementRecipient({ id: 1, role: "student", course: "BSCS", year_level: "3rd Year", section: "a" }, a), true);
  assert.equal(isAnnouncementRecipient({ id: 2, role: "student", course: "BSCS", year_level: "2nd Year", section: "A" }, a), false);
  assert.equal(isAnnouncementRecipient({ id: 3, role: "student", course: "BSOA", year_level: "3rd Year", section: "A" }, a), false);
  assert.equal(isAnnouncementRecipient({ id: 4, role: "student", course: "BSCS", year_level: "3rd Year", section: "B" }, a), false);
  assert.equal(isAnnouncementRecipient({ id: 5, role: "faculty", course: "BSCS", year_level: "3rd Year", section: "A" }, a), false);
  assert.equal(isAnnouncementRecipient({ id: 6, role: "student", course: "BSCS", year_level: "3rd Year", section: "A" }, { audience: "selected", participant_ids: [6] }), true);
  assert.equal(normalizeYear("4th Year"), "4");
  assert.equal(normalizeSection(" a "), "A");
});

test("Announcement formatter escapes HTML and does not allow javascript: links", () => {
  const html = render("## Welcome\n**Important** *notice*\n- item\n[Safe](https://example.org)\n[Bad](javascript:alert(1))\n<img src=x onerror=alert(1)>");
  assert.match(html, /<h4>Welcome<\/h4>/);
  assert.match(html, /<strong>Important<\/strong>/);
  assert.match(html, /<em>notice<\/em>/);
  assert.match(html, /<li>item<\/li>/);
  assert.match(html, /href="https:\/\/example.org"/);
  assert.doesNotMatch(html, /href="javascript:/);
  assert.doesNotMatch(html, /<img /);
  assert.match(html, /&lt;img/);
});

test("Meeting controls and announcement filters are wired to frontend and backend", () => {
  const html = read("public/meeting/meetings.html");
  const js = read("public/meeting/livekit-meeting.js");
  for (const id of ["studentJoinSettings", "joinMicOff", "joinCameraOff", "joinScreenOff", "saveJoinDefaults", "studentRestrictionNotice"])
    assert.ok(html.includes(`id="${id}"`), `missing ${id}`);
  assert.match(js, /syncMeetingControls/);
  assert.match(js, /moderateStudent/);
  assert.match(read("routes/meetings.js"), /controls\/students\/:studentId/);
  assert.match(read("server.js"), /api\/livekit\/webhook/);
  for (const [page, prefix] of [["public/admin/admin.html", "adminAnnouncement"], ["public/faculty/faculty.html", "announcementTarget"]]) {
    assert.ok(read(page).includes(`id="${prefix}Year"`));
    assert.ok(read(page).includes(`id="${prefix}Section"`));
  }
  assert.match(read("services/announcement-email-delivery.js"), /year_level: 1, section: 1/);
});
