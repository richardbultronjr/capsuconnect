"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { normalizeAudience, normalizeCourse, isAnnouncementRecipient, canViewAnnouncement } = require('../services/announcement-audience');
const { enqueueAnnouncementEmails, announcementEmailContent, sendClaimedJob } = require('../services/announcement-email-delivery');
const root = path.join(__dirname, '..');
const users = [
  { id: 1, role: 'student', course: 'BSCS', email: 'a@example.com', account_status: 'active' },
  { id: 2, role: 'student', course: 'BSOA', email: 'b@example.com', account_status: 'active' },
  { id: 3, role: 'faculty', email: 'c@example.com', account_status: 'active' },
  { id: 4, role: 'staff', email: 'd@example.com', account_status: 'active' },
  { id: 5, role: 'admin', email: 'e@example.com', account_status: 'active' }
];
const ids = (announcement) => users.filter(user => isAnnouncementRecipient(user, announcement)).map(user => user.id);

test('recipient matrix follows every audience option without admin/author bypass', () => {
  assert.deepEqual(ids({ audience: 'all' }), [1, 2, 3, 4, 5]);
  assert.deepEqual(ids({ audience: 'students', target_course: '__ALL_COURSES__' }), [1, 2]);
  assert.deepEqual(ids({ audience: 'students', target_course: 'BSCS' }), [1]);
  assert.deepEqual(ids({ audience: 'faculty' }), [3]);
  assert.deepEqual(ids({ audience: 'faculty_staff' }), [3, 4]);
  assert.deepEqual(ids({ audience: 'selected', participant_ids: [2, 4] }), [2, 4]);
  assert.deepEqual(ids({ audience: 'selected', participant_ids: [] }), []);
  assert.equal(normalizeAudience('bad audience'), null);
  assert.equal(normalizeAudience('faculty'), 'faculty');
});

test('course names and course codes normalize to the same course', () => {
  assert.equal(normalizeCourse('Bachelor of Science in Computer Science'), 'BSCS');
  assert.equal(normalizeCourse('BS Office Administration'), 'BSOA');
  assert.equal(isAnnouncementRecipient({ ...users[0], course: 'Bachelor of Science in Computer Science' },
    { audience: 'students', target_course: 'BSCS' }), true);
  assert.equal(isAnnouncementRecipient(users[1], { audience: 'students', target_course: 'BSCS' }), false);
});

test('author/admin may review announcements without receiving unaddressed email', () => {
  const announcement = { audience: 'selected', participant_ids: [1], author_id: 3 };
  assert.equal(isAnnouncementRecipient(users[2], announcement), false);
  assert.equal(canViewAnnouncement(users[2], announcement), true);
  assert.equal(isAnnouncementRecipient(users[4], announcement), false);
  assert.equal(canViewAnnouncement(users[4], announcement), true);
});

test('announcement email escapes HTML from the announcement content', () => {
  const message = announcementEmailContent({ title: '<script>alert(1)</script>', content: '<img src=x onerror=alert(1)>' });
  assert.doesNotMatch(message.html, /<script>|<img src=x/);
  assert.match(message.html, /&lt;script&gt;/);
  assert.match(message.text, /<script>/);
});

test('MongoDB job enqueue is unique per announcement and user and skips missing email', async () => {
  const records = new Map();
  const db = { collection(name) {
    assert.equal(name, 'announcement_email_jobs');
    return { async bulkWrite(operations) {
      let upsertedCount = 0;
      for (const op of operations) {
        const { filter, update } = op.updateOne;
        const key = `${filter.announcement_id}:${filter.user_id}`;
        if (!records.has(key)) { records.set(key, update.$setOnInsert); upsertedCount++; }
      }
      return { upsertedCount };
    } };
  } };
  const recipients = [...users.slice(0, 2), { id: 6, role: 'student', email: '' }];
  const first = await enqueueAnnouncementEmails(db, recipients, { id: 55 });
  const second = await enqueueAnnouncementEmails(db, recipients, { id: 55 });
  assert.equal(first.emailQueued, 2);
  assert.equal(first.missingEmail, 1);
  assert.equal(second.emailQueued, 0);
  assert.equal(second.emailAlreadyQueued, 2);
  assert.equal(records.size, 2);
});

test('unpublished announcement cancels a queued email before sending', async () => {
  let updated;
  const db = { collection(name) {
    if (name === 'announcements') return { findOne: async () => ({ id: 77, is_published: 0 }) };
    if (name === 'announcement_email_jobs') return { updateOne: async (_query, update) => { updated = update; } };
    throw new Error(`Unexpected collection ${name}`);
  } };
  await sendClaimedJob(db, { _id: 1, announcement_id: 77, user_id: 1, email: 'a@example.com', attempts: 1 });
  assert.equal(updated.$set.status, 'cancelled');
});

test('faculty and admin forms expose course, faculty-only and selected-user controls', () => {
  const faculty = fs.readFileSync(path.join(root, 'public/faculty/faculty.html'), 'utf8');
  const admin = fs.readFileSync(path.join(root, 'public/admin/admin.html'), 'utf8');
  const editor = fs.readFileSync(path.join(root, 'public/admin/js/announcement-editor.js'), 'utf8');
  assert.match(faculty, /value="faculty"/);
  assert.match(admin, /id="adminAnnouncementRecipientList"/);
  assert.match(admin, /value="faculty"/);
  assert.match(admin, /id="adminAnnouncementCourse"/);
  assert.match(editor, /participant_ids: audience === "selected"/);
});
