"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const { unreadQuery, countUnreadInConversation } = require('../services/message-unread');
const { dashboardSummary, canViewPublishedAnnouncement, isUpcomingOrOngoing } = require('../services/dashboard-counts');

function matches(row, query = {}) {
  return Object.entries(query).every(([key, condition]) => {
    if (key === '$or') return condition.some(q => matches(row, q));
    const value = row[key];
    if (condition && typeof condition === 'object' && !Array.isArray(condition) && !(condition instanceof Date)) {
      return Object.entries(condition).every(([operator, expected]) => {
        if (operator === '$in') return expected.some(v => v === value || (v === null && value === undefined));
        if (operator === '$ne') return value !== expected;
        if (operator === '$gt') return value > expected;
        throw new Error(`Unexpected operator: ${operator}`);
      });
    }
    return value === condition;
  });
}
function mockDb(collections) {
  return { collection(name) {
    const rows = collections[name] || [];
    return {
      findOne: async query => rows.find(row => matches(row, query)) || null,
      find: query => ({ toArray: async () => rows.filter(row => matches(row, query)) }),
      countDocuments: async query => rows.filter(row => matches(row, query)).length
    };
  } };
}

test('announcement visibility follows audience, course, author and admin access', () => {
  const student = { id: 7, role: 'student', course: 'BSCS' };
  assert.equal(canViewPublishedAnnouncement({ audience: 'students', target_course: 'BSCS' }, student), true);
  assert.equal(canViewPublishedAnnouncement({ audience: 'students', target_course: 'BSOA' }, student), false);
  assert.equal(canViewPublishedAnnouncement({ audience: 'selected', participant_ids: [7, 9] }, student), true);
  assert.equal(canViewPublishedAnnouncement({ audience: 'faculty_staff' }, student), false);
  assert.equal(canViewPublishedAnnouncement({ audience: 'faculty_staff', author_id: 7 }, student), true);
  assert.equal(canViewPublishedAnnouncement({ audience: 'faculty_staff' }, { id: 1, role: 'admin' }), true);
});

test('only meetings with a future end and nonterminal status count as upcoming', () => {
  const now = new Date('2026-11-16T03:00:00Z');
  assert.equal(isUpcomingOrOngoing({ status: 'ongoing', end_time: '2026-11-16T04:00:00Z' }, now), true);
  assert.equal(isUpcomingOrOngoing({ status: 'approved', end_time: '2026-11-16T02:00:00Z' }, now), false);
  assert.equal(isUpcomingOrOngoing({ status: 'completed', end_time: '2026-11-16T04:00:00Z' }, now), false);
});

test('per-member message cursor counts only unread incoming messages, regardless of group legacy flag', async () => {
  const db = mockDb({ messages: [
    { id: 10, conversation_id: 1, sender_id: 8, is_read: 1 },
    { id: 11, conversation_id: 1, sender_id: 7, is_read: 0 },
    { id: 12, conversation_id: 1, sender_id: 8, is_read: 1 },
    { id: 13, conversation_id: 1, sender_id: 9, is_read: 0 }
  ] });
  assert.deepEqual(unreadQuery(1, 7, { last_read_message_id: 11 }), { conversation_id: 1, sender_id: { $ne: 7 }, id: { $gt: 11 } });
  assert.equal(await countUnreadInConversation(db, 1, 7, { last_read_message_id: 11 }), 2);
  assert.equal(await countUnreadInConversation(db, 1, 7, {}), 1);
});

test('dashboard totals and unread counters reflect different facts without overwriting each other', async () => {
  const future = new Date(Date.now() + 3600_000);
  const past = new Date(Date.now() - 3600_000);
  const db = mockDb({
    users: [{ id: 7, role: 'student', course: 'BSCS', account_status: 'active' },
      { id: 8, role: 'faculty', account_status: 'active' }],
    conversation_participants: [{ user_id: 7, conversation_id: 4, last_read_message_id: 2 }],
    messages: [
      { id: 1, conversation_id: 4, sender_id: 8, is_read: 1 },
      { id: 2, conversation_id: 4, sender_id: 7, is_read: 0 },
      { id: 3, conversation_id: 4, sender_id: 8, is_read: 0 }
    ],
    meeting_participants: [{ user_id: 7, meeting_id: 2 }, { user_id: 7, meeting_id: 3 }],
    meetings: [{ id: 2, status: 'ongoing', end_time: future }, { id: 3, status: 'completed', end_time: past }],
    announcements: [
      { id: 1, is_published: 1, audience: 'students', target_course: 'BSCS' },
      { id: 2, is_published: 1, audience: 'selected', participant_ids: [7] },
      { id: 3, is_published: 1, audience: 'faculty_staff' }
    ],
    announcement_reads: [{ user_id: 7, announcement_id: 1 }],
    notifications: [
      { user_id: 7, type: 'meeting', is_read: 0 },
      { user_id: 7, type: 'meeting_update', is_read: false },
      { user_id: 7, type: 'meeting', is_read: 1 }
    ]
  });
  const summary = await dashboardSummary(db, 7);
  assert.deepEqual(summary.totals, { announcements: 2, meetings: 1, messages: 3, faculty: 1, students: 1 });
  assert.deepEqual(summary.counts, { unread_messages: 1, unread_announcements: 1, unread_meeting_notifications: 2, total: 4 });
});

test('faculty totals include visible drafts but unread announcements include published only', async () => {
  const db = mockDb({
    users: [{ id: 8, role: 'faculty', account_status: 'active' }],
    announcements: [
      { id: 11, author_id: 8, is_published: 0, audience: 'students' },
      { id: 12, author_id: 8, is_published: 1, audience: 'students' }
    ]
  });
  const summary = await dashboardSummary(db, 8);
  assert.equal(summary.totals.announcements, 2);
  assert.equal(summary.counts.unread_announcements, 1);
});

test('dashboard page no longer replaces unread badges with total announcements or messages', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const student = fs.readFileSync(path.join(__dirname, '../public/student/js/student.js'), 'utf8');
  const unread = fs.readFileSync(path.join(__dirname, '../public/js/unread-notifications.js'), 'utf8');
  const messageBadge = student.split('function updateMessageBadge()')[1].split('function openNewConversation()')[0];
  assert.doesNotMatch(messageBadge, /setText\(\s*"statMessages"/);
  assert.match(unread, /data\.totals\.messages/);
  assert.match(unread, /unread updates/);
});
