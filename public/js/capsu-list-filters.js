/* CAPSU Connect — consistent list filters for student, faculty and admin. */
(function () {
  'use strict';
  const portal = document.querySelector('#section-announcements') ? 'student'
    : document.querySelector('#announcementsSection') ? 'faculty' : 'admin';
  const configs = {
    student: { announcements: '#announcementsList', meetings: '#meetingList' },
    faculty: { announcements: '#announcementsList', meetings: '#meetingsList' },
    admin: { announcements: '#announcementsTable', meetings: '#meetingsTable' }
  };
  const cache = { announcements: [], meetings: [] };
  const key = type => `capsu-${type}-filters`;
  const field = (type, name) => document.getElementById(`${key(type)}-${name}`);
  const norm = value => String(value ?? '').trim().toLowerCase();
  const dateMs = value => { const t = new Date(value || 0).getTime(); return Number.isFinite(t) ? t : 0; };
  const phDate = value => { const t = dateMs(value); return t ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)) : ''; };
  const meetingStatus = meeting => {
    const status = norm(meeting.status);
    if (['completed', 'cancelled', 'canceled', 'ended', 'rejected'].includes(status) || (dateMs(meeting.end_time || meeting.endTime) && dateMs(meeting.end_time || meeting.endTime) <= Date.now())) return 'ended';
    if (status === 'ongoing' || (dateMs(meeting.start_time || meeting.scheduled_at) <= Date.now() && dateMs(meeting.end_time) > Date.now())) return 'ongoing';
    return 'upcoming';
  };
  const announcementDate = a => a.created_at || a.published_at || a.updated_at;
  const meetingDate = m => m.start_time || m.scheduled_at || m.start_at;
  const host = m => m.host_name || m.host_username || m.host || m.created_by_name || (m.host_id ? `Host #${m.host_id}` : 'Unknown host');
  const course = m => m.class_name || m.target_course || m.course || m.course_name || '';
  function select(type, name, label, options) {
    const el = document.createElement('select'); el.id = `${key(type)}-${name}`;
    el.setAttribute('aria-label', label); el.title = label;
    options.forEach(([value, text]) => el.add(new Option(text, value)));
    el.addEventListener('change', () => apply(type));
    return el;
  }
  function controls(type) {
    const target = document.querySelector(configs[portal]?.[type] || 'no-element');
    if (!target) return;
    let bar = document.getElementById(key(type));
    if (bar) return bar;
    bar = document.createElement('div'); bar.className = 'capsu-list-filterbar'; bar.id = key(type);
    if (type === 'announcements') {
      const date = document.createElement('input'); date.type = 'date'; date.id = `${key(type)}-date`; date.title = 'Filter by announcement date'; date.setAttribute('aria-label','Announcement date'); date.addEventListener('change', () => apply(type)); bar.append(date);
      bar.append(select(type, 'sort', 'Sort announcements', [['recent','Newest first'],['oldest','Oldest first']]));
      if (portal !== 'student') {
        bar.append(select(type, 'course', 'Announcement course', [['','All courses']]));
        bar.append(select(type, 'priority', 'Announcement priority', [['','All priorities'],['normal','Normal'],['high','High'],['urgent','Urgent'],['low','Low']]));
      }
    } else {
      bar.append(select(type, 'sort', 'Sort meetings', [['upcoming','Upcoming first'],['recent','Most recent first'],['oldest','Oldest first']]));
      bar.append(select(type, 'host', 'Meeting host', [['','All hosts']]));
      bar.append(select(type, 'status', 'Meeting status', [['','All statuses'],['upcoming','Upcoming'],['ongoing','Ongoing'],['ended','Ended']]));
      if (portal !== 'student') {
        bar.append(select(type, 'course', 'Meeting course', [['','All courses']]));
        bar.append(select(type, 'year', 'Meeting year', [['','All years'],['1','1st year'],['2','2nd year'],['3','3rd year'],['4','4th year']]));
        bar.append(select(type, 'section', 'Meeting section', [['','All sections']]));
      }
    }
    const clear = document.createElement('button'); clear.type = 'button'; clear.textContent = 'Clear filters'; clear.className = 'capsu-filter-clear';
    clear.addEventListener('click', () => {
      bar.querySelectorAll('input').forEach(el => el.value = '');
      bar.querySelectorAll('select').forEach(el => el.selectedIndex = 0);
      const search = document.getElementById(type === 'meetings' ? 'meetingSearch' : 'announcementSearch'); if (search) search.value = '';
      apply(type);
    });
    bar.append(clear);
    const section = target.closest('section.page-section,section.section');
    if (section) {
      const header = section.querySelector('.section-head,.page-header,.toolbar,.filter-bar');
      if (header) header.insertAdjacentElement('afterend', bar); else section.insertBefore(bar, target);
    } else if (target.closest('.panel')) target.closest('.panel').insertAdjacentElement('beforebegin', bar);
    else target.insertAdjacentElement('beforebegin', bar);
    const search = document.getElementById(type === 'meetings' ? 'meetingSearch' : 'announcementSearch');
    if (search) search.addEventListener('input', () => apply(type));
    return bar;
  }
  function updateOptions(type, name, values, defaultLabel) {
    const el = field(type,name); if (!el) return;
    const current = el.value;
    el.replaceChildren(new Option(defaultLabel, ''));
    [...new Set(values.map(String).map(x => x.trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b)).forEach(value => el.add(new Option(value, value)));
    el.value = current; if (!el.value) el.selectedIndex = 0;
  }
  function nodes(type) {
    const target = document.querySelector(configs[portal]?.[type] || 'no-element');
    if (!target) return [];
    return [...target.querySelectorAll(type === 'meetings' ? (portal === 'admin' ? 'tr[data-meeting-id]' : '.meeting-card[data-meeting-id]') : (portal === 'admin' ? 'tr[data-announcement-id]' : '.announcement-card[data-announcement-id]'))];
  }
  function apply(type) {
    const items = cache[type]; const elements = nodes(type);
    if (!elements.length) return;
    const map = new Map(items.map(item => [String(item.id), item]));
    const search = norm(document.getElementById(type === 'meetings' ? 'meetingSearch' : 'announcementSearch')?.value);
    const date = field(type, 'date')?.value || '';
    const sort = field(type, 'sort')?.value || 'recent';
    const selectedCourse = norm(field(type, 'course')?.value);
    const selectedPriority = norm(field(type, 'priority')?.value);
    const selectedHost = norm(field(type, 'host')?.value);
    const selectedStatus = norm(field(type, 'status')?.value);
    const selectedYear = norm(field(type, 'year')?.value);
    const selectedSection = norm(field(type, 'section')?.value);
    const matching = [];
    for (const element of elements) {
      const id = element.dataset[type === 'meetings' ? 'meetingId' : 'announcementId'];
      const item = map.get(id);
      if (!item) continue;
      const haystack = type === 'meetings' ? [item.title,item.description,host(item),course(item),item.room_id,item.status].join(' ') : [item.title,item.content,item.author,item.priority].join(' ');
      let visible = !search || norm(haystack).includes(search);
      if (type === 'announcements') {
        visible &&= (!date || phDate(announcementDate(item)) === date);
        visible &&= (!selectedPriority || norm(item.priority || 'normal') === selectedPriority);
        visible &&= (!selectedCourse || norm(item.target_course || '') === selectedCourse);
      } else {
        visible &&= (!selectedHost || norm(host(item)) === selectedHost);
        visible &&= (!selectedStatus || meetingStatus(item) === selectedStatus);
        visible &&= (!selectedCourse || norm(course(item)) === selectedCourse);
        visible &&= (!selectedYear || norm(item.target_year || '') === selectedYear);
        visible &&= (!selectedSection || norm(item.target_section || '') === selectedSection);
      }
      element.hidden = !visible;
      element.classList.toggle('capsu-filter-hidden', !visible);
      if (visible) matching.push({ element, item });
    }
    matching.sort((a,b) => {
      const left = dateMs(type === 'meetings' ? meetingDate(a.item) : announcementDate(a.item));
      const right = dateMs(type === 'meetings' ? meetingDate(b.item) : announcementDate(b.item));
      if (type === 'meetings' && sort === 'upcoming') {
        const la = meetingStatus(a.item) === 'ended' ? 1 : 0, lb = meetingStatus(b.item) === 'ended' ? 1 : 0;
        return la - lb || (la ? right - left : left - right);
      }
      return sort === 'oldest' ? left - right : right - left;
    });
    // Move the rows/cards in the same parent; preserve their original click handlers.
    const parent = elements[0].parentNode;
    matching.forEach(({ element }) => parent.appendChild(element));
    // Move hidden entries after visible ones so clearing filters restores all.
    elements.filter(el => el.hidden).forEach(el => parent.appendChild(el));
    const bar = document.getElementById(key(type));
    if (bar) {
      let count = bar.querySelector('.capsu-filter-result');
      if (!count) { count = document.createElement('span'); count.className = 'capsu-filter-result'; count.setAttribute('aria-live','polite'); bar.appendChild(count); }
      count.textContent = `${matching.length} of ${elements.length} shown`;
    }
  }
  function register(type, data) {
    if (!['announcements','meetings'].includes(type)) return;
    cache[type] = Array.isArray(data) ? data : [];
    controls(type);
    if (type === 'announcements' && portal !== 'student') updateOptions(type,'course',cache[type].map(a => a.target_course).filter(v => v && !String(v).startsWith('__')),'All courses');
    if (type === 'meetings') {
      updateOptions(type,'host',cache[type].map(host),'All hosts');
      if (portal !== 'student') {
        updateOptions(type,'course',cache[type].map(course),'All courses');
        updateOptions(type,'section',cache[type].map(m => m.target_section).filter(v => v && !String(v).startsWith('__')),'All sections');
      }
    }
    apply(type);
  }
  window.CAPSUListFilters = { register, apply };
  document.addEventListener('DOMContentLoaded', () => { controls('announcements'); controls('meetings'); });
})();
