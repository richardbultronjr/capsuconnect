"use strict";
const { getMemberships, countUnreadForUser } = require('./message-unread');

function canViewPublishedAnnouncement(announcement, user) {
  const role = String(user?.role || '').toLowerCase();
  const userId = Number(user?.id);
  if (role === 'admin' || Number(announcement.author_id) === userId) return true;
  const audience = String(announcement.audience || 'all').toLowerCase();
  if (audience === 'selected') return (announcement.participant_ids || []).map(Number).includes(userId);
  if (audience === 'faculty_staff') return ['faculty', 'staff', 'admin'].includes(role);
  if (audience === 'students') {
    if (role !== 'student') return false;
    const course = String(announcement.target_course || '').trim().toLowerCase();
    return !course || course === '__all_courses__' || course === 'all courses' ||
      course === String(user?.course || '').trim().toLowerCase();
  }
  return ['student', 'faculty', 'staff', 'admin'].includes(role);
}

function isUpcomingOrOngoing(meeting, now = new Date()) {
  const status = String(meeting.status || '').toLowerCase();
  if (['completed', 'cancelled', 'canceled', 'ended', 'rejected'].includes(status)) return false;
  const end = new Date(meeting.end_time);
  return Number.isFinite(end.getTime()) && end > now;
}

async function dashboardSummary(db, userId) {
  const id = Number(userId);
  const user = await db.collection('users').findOne({ id }, { projection: { _id: 0, id: 1, role: 1, course: 1 } });
  if (!user) throw new Error('Dashboard user was not found.');
  const role = String(user.role || '').toLowerCase();
  const [memberships, meetingLinks, published, meetingNotices, faculty, students] = await Promise.all([
    getMemberships(db, id),
    db.collection('meeting_participants').find({ user_id: id }, { projection: { _id: 0, meeting_id: 1 } }).toArray(),
    db.collection('announcements').find({},
      { projection: { _id: 0, id: 1, author_id: 1, is_published: 1, audience: 1, target_course: 1, participant_ids: 1 } }).toArray(),
    db.collection('notifications').countDocuments({ user_id: id, is_read: { $in: [0, false, null] }, type: { $in: ['meeting', 'meeting_update', 'meeting_reminder'] } }),
    db.collection('users').countDocuments({ role: 'faculty', account_status: 'active' }),
    db.collection('users').countDocuments({ role: 'student', account_status: 'active' })
  ]);

  const visible = published.filter(a => canViewPublishedAnnouncement(a, user) &&
    (role !== 'student' || [1, true].includes(a.is_published)));
  const eligible = visible.filter(a => [1, true].includes(a.is_published));
  const eligibleIds = eligible.map(a => Number(a.id)).filter(n => Number.isSafeInteger(n) && n > 0);
  const conversationIds = [...new Set(memberships.map(m => Number(m.conversation_id)).filter(n => Number.isSafeInteger(n) && n > 0))];
  const meetingIds = [...new Set(meetingLinks.map(m => Number(m.meeting_id)).filter(n => Number.isSafeInteger(n) && n > 0))];
  const meetingQuery = role === 'admin' ? {} : role === 'student'
    ? { id: { $in: meetingIds }, status: { $ne: 'cancelled' } }
    : { $or: [{ host_id: id }, { id: { $in: meetingIds } }] };

  const [readDocs, unreadMessages, totalMessages, meetings] = await Promise.all([
    eligibleIds.length ? db.collection('announcement_reads').find({ user_id: id, announcement_id: { $in: eligibleIds } }, { projection: { _id: 0, announcement_id: 1 } }).toArray() : [],
    countUnreadForUser(db, id, memberships),
    conversationIds.length ? db.collection('messages').countDocuments({ conversation_id: { $in: conversationIds } }) : 0,
    db.collection('meetings').find(meetingQuery, { projection: { _id: 0, id: 1, status: 1, end_time: 1 } }).toArray()
  ]);
  const readIds = new Set(readDocs.map(d => Number(d.announcement_id)));
  const unreadAnnouncements = eligibleIds.filter(aid => !readIds.has(aid)).length;
  const upcomingMeetings = meetings.filter(m => isUpcomingOrOngoing(m)).length;
  const counts = {
    unread_messages: unreadMessages,
    unread_announcements: unreadAnnouncements,
    unread_meeting_notifications: meetingNotices,
    total: unreadMessages + unreadAnnouncements + meetingNotices
  };
  const totals = {
    announcements: visible.length,
    meetings: upcomingMeetings,
    messages: totalMessages,
    faculty,
    students
  };
  return { counts, totals };
}
module.exports = { canViewPublishedAnnouncement, isUpcomingOrOngoing, dashboardSummary };
