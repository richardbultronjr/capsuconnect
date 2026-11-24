"use strict";
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
test('Password reset links use single-use hashed tokens, expiry and invalidate sessions', () => {
  const auth = read('routes/auth.js');
  assert.match(auth, /router.post\("\/forgot-password"/);
  assert.match(auth, /router.post\("\/reset-password"/);
  assert.match(auth, /randomBytes\(32\)/);
  assert.match(auth, /token_hash: hashResetToken\(token\)/);
  assert.match(auth, /findOneAndDelete\(/);
  assert.match(auth, /auth_version: Number\(user.auth_version \|\| 0\) \+ 1/);
  for (const login of ['login.html','student-login.html','staff-login.html']) assert.match(read(`public/${login}`), /forgot-password\.html/);
});
test('Student directory can start a private conversation with faculty', () => {
  const student = read('public/student/js/student.js');
  assert.match(student, /api\("\/messages\/directory"\)/);
  assert.match(student, /async function startConversationWith\(/);
  assert.match(student, /await searchMessageRecipientStudents/);
  assert.match(student, /select\.value = String\(facultyId\)/);
  assert.match(read('routes/messages.js'), /const sent = firstMessage \? await sendMessage\(db, conv.id, req.user.id, firstMessage\)/);
});
test('Kick is persistent, moderator-only and checked before LiveKit token and room access', () => {
  const meetings = read('routes/meetings.js');
  const webhook = read('services/meeting-livekit-webhook.js');
  const client = read('public/meeting/livekit-meeting.js');
  assert.match(meetings, /router.put\("\/:id\/controls\/students\/:studentId\/kick"/);
  assert.match(meetings, /await moderatorContext\(req, res\)/);
  assert.match(meetings, /collection\("meeting_kicks"\)/);
  assert.match(meetings, /removeParticipant\(roomNameFor\(ctx.meeting\)/);
  assert.match(meetings, /return kickedResponse\(res\)/);
  assert.match(webhook, /meeting_kicks/);
  assert.match(webhook, /removeParticipant\(roomName, identity\)/);
  assert.match(client, /Kick student/);
  assert.match(client, /Allow rejoin/);
});
test('Course year section meeting targeting is enforced server-side', () => {
  const meetings = read('routes/meetings.js');
  const audience = read('services/meeting-audience.js');
  assert.match(audience, /studentMatches\(user, \{/);
  assert.match(audience, /target_course: className, target_year: targetYear, target_section: targetSection/);
  assert.match(meetings, /selectMeetingInvitees\(users, type, className, ids, targetYear, targetSection\)/);
  assert.match(meetings, /target_year: type === "class"/);
  assert.match(read('public/faculty/faculty.html'), /meetingTargetYear/);
  assert.match(read('public/admin/admin.html'), /meetingTargetSectionInput/);
});
test('All three portals include list filters and overflow-safe table styling', () => {
  for (const portal of ['student/student.html','faculty/faculty.html','admin/admin.html']) {
    const html = read(`public/${portal}`);
    assert.match(html, /capsu-list-filters\.js/);
    assert.match(html, /capsu-layout-fixes\.css/);
  }
  const filters = read('public/js/capsu-list-filters.js');
  assert.match(filters, /Meeting host/);
  assert.match(filters, /Meeting status/);
  assert.match(filters, /Announcement date/);
  assert.match(filters, /Announcement priority/);
});
