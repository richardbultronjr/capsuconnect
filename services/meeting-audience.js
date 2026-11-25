"use strict";
const { normalizeCourse, normalizeYear, normalizeSection, studentMatches, allCourses } = require('./announcement-audience');
const clean = v => String(v ?? '').trim();
const bad = message => Object.assign(new Error(message), { status: 400 });
const positiveId = v => Number.isSafeInteger(Number(v)) && Number(v) > 0;

// New forms do not require a subject course. Accept it optionally for older clients.
function resolveMeetingAudience(body, activeCourses) {
  const audience = clean(body.meeting_for).toLowerCase();
  const type = ({ all: 'all_users', student: 'class', faculty: 'faculty', selected: 'selected' })[audience];
  if (!['all', 'student', 'faculty', 'selected'].includes(audience)) throw bad('Choose who the meeting is for.');
  const codes = new Set(activeCourses.filter(c => c.active !== false).map(c => normalizeCourse(c.code || c)));
  const course = clean(body.meeting_course);
  if (course && course !== '__GENERAL__' && !codes.has(normalizeCourse(course))) throw bad('Select a valid meeting course or General.');
  const className = audience === 'student' ? clean(body.student_course) : '';
  const rawYear = clean(body.target_year);
  const rawSection = clean(body.target_section);
  if (audience === 'student') {
    if (!className || (!allCourses(className) && !codes.has(normalizeCourse(className)))) throw bad('Select a valid student course.');
    if (!['1','2','3','4','__ALL_YEARS__'].includes(rawYear)) throw bad('Select a year level.');
    if (!rawSection) throw bad('Select a section.');
    if (rawYear === '__ALL_YEARS__' && rawSection !== '__ALL_SECTIONS__') throw bad('Select a year before selecting a specific section.');
  }
  return { type, audience, course: course === '__GENERAL__' ? 'General' : (course || null), className,
    targetYear: audience === 'student' ? normalizeYear(rawYear) : '',
    targetSection: audience === 'student' ? normalizeSection(rawSection) : '' };
}

// Only active accounts are eligible; admins are added independently of audience.
// Existing meeting types remain supported for older clients.
function selectMeetingInvitees(users, type, className, ids, targetYear, targetSection) {
  const active = users.filter(u => u.account_status === 'active' && positiveId(u.id));
  if (type === 'selected' && (!Array.isArray(ids) || !ids.length || ids.some(id => !['number','string'].includes(typeof id) || !positiveId(id)))) {
    throw bad('Select at least one valid participant.');
  }
  const selected = new Set((ids || []).map(Number));
  let invitees;
  if (type === 'all_users') {
    invitees = active.filter(u => ['student','faculty','admin'].includes(u.role));
  } else if (type === 'class') {
    if (!className) throw bad('Select a course or choose All Courses.');
    invitees = active.filter(user => user.role === 'student' && studentMatches(user, {
      target_course: className, target_year: targetYear, target_section: targetSection
    }));
    if (!invitees.length) throw bad('No active students match the selected course, year and section.');
  } else if (type === 'faculty') {
    if (!selected.size) throw bad('Select at least one faculty member.');
    invitees = active.filter(u => u.role === 'faculty' && selected.has(Number(u.id)));
    if (invitees.length !== selected.size) throw bad('One or more selected faculty members are unavailable.');
  } else if (type === 'selected') {
    invitees = active.filter(u => ['student','faculty','staff'].includes(u.role) && selected.has(Number(u.id)));
    if (invitees.length !== selected.size) throw bad('One or more selected people are unavailable. Refresh the list and try again.');
  } else if (['interview','other','group'].includes(type)) {
    if (type === 'interview' && selected.size !== 1) throw bad('Select exactly one interview participant.');
    if (!selected.size) throw bad('Select at least one participant.');
    invitees = active.filter(u => selected.has(Number(u.id)));
    if (invitees.length !== selected.size) throw bad('One or more selected participants are unavailable.');
  } else throw bad('Invalid meeting type.');
  return [...new Set([...invitees, ...active.filter(u => u.role === 'admin')].map(u => Number(u.id)))];
}
module.exports = { resolveMeetingAudience, selectMeetingInvitees };
