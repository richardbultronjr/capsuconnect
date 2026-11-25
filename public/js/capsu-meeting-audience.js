(function () {
  'use strict';
  const durations = [30, 60, 90, 120, 180];
  function setup() {
    const admin = Boolean(document.getElementById('adminMeetingForm'));
    const form = document.getElementById(admin ? 'adminMeetingForm' : 'meetingForm');
    if (!form || form.dataset.audienceBound) return;
    form.dataset.audienceBound = 'true';
    const get = name => document.getElementById('meeting' + name + (admin ? 'Input' : ''));
    const studentCourse = get('Class'), year = get('TargetYear'), section = get('TargetSection'), type = get('Type');
    const students = document.getElementById(admin ? 'adminMeetingAudience' : 'meetingYearSectionFilters');
    const teachers = get('FacultyGroup'), list = get('Faculty'), search = get('FacultySearch'), count = get('FacultyCount');
    const people = get('PeopleGroup'), peopleList = get('People'), peopleSearch = get('PeopleSearch'), peopleCount = get('PeopleCount'), peopleRole = get('PeopleRole');
    const error = document.getElementById(admin ? 'createMeetingError' : 'meetingCreatedResult');
    const submit = get('CreateSubmit');
    let optionsGeneration = 0, sectionGeneration = 0, ready = false, sectionsReady = false, busy = false;
    const apiCall = (path, opts) => window.api(path, opts);
    const setError = message => { error.textContent = message || ''; };
    const option = (label, value) => new Option(label, value);
    function updateSubmit() { submit.disabled = busy || !ready || (type.value === 'class' && !sectionsReady); }
    function teacherCount() { count.textContent = `${list.querySelectorAll('input:checked').length} teachers selected`; }
    function visibility() {
      students.hidden = type.value !== 'class'; teachers.hidden = type.value !== 'faculty'; people.hidden = type.value !== 'selected';
      for (const el of [studentCourse, year, section]) { el.disabled = students.hidden; el.required = !students.hidden; }
      search.disabled = teachers.hidden;
      for (const el of list.querySelectorAll('input')) el.disabled = teachers.hidden;
      peopleSearch.disabled = peopleRole.disabled = people.hidden;
      for (const el of peopleList.querySelectorAll('input')) el.disabled = people.hidden;
      updateSubmit();
    }
    function filterTeachers() {
      const q = search.value.trim().toLowerCase();
      for (const row of list.querySelectorAll('label')) row.hidden = !row.textContent.toLowerCase().includes(q);
    }
    function renderTeachers(users) {
      list.replaceChildren();
      for (const user of users) {
        const id = Number(user.id);
        if (!Number.isSafeInteger(id) || id <= 0) continue;
        const row = document.createElement('label');
        const box = document.createElement('input'); box.type = 'checkbox'; box.value = String(id);
        const text = document.createElement('span');
        text.textContent = user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || `Faculty ${id}`;
        if (user.department) text.textContent += ` — ${user.department}`;
        row.append(box, text); list.append(row);
      }
      if (!list.children.length) list.textContent = 'No active faculty accounts found.';
      teacherCount(); filterTeachers(); visibility();
    }
    function updatePeopleCount() { peopleCount.textContent = `${peopleList.querySelectorAll('input:checked').length} people selected`; }
    function filterPeople() {
      const q = peopleSearch.value.trim().toLowerCase();
      for (const row of peopleList.querySelectorAll('label')) {
        row.hidden = (peopleRole.value && row.dataset.role !== peopleRole.value) || !row.textContent.toLowerCase().includes(q);
      }
    }
    function renderPeople(users) {
      peopleList.replaceChildren();
      for (const user of users) {
        const id = Number(user.id);
        if (!Number.isSafeInteger(id) || id <= 0 || !['student','faculty','staff'].includes(user.role)) continue;
        const row = document.createElement('label'); row.dataset.role = user.role;
        const box = document.createElement('input'); box.type = 'checkbox'; box.value = String(id);
        const text = document.createElement('span');
        const name = user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || `User ${id}`;
        const role = user.role[0].toUpperCase() + user.role.slice(1);
        const detail = user.role === 'student' ? [user.course, user.year_level || user.yearLevel || user.year, user.section].filter(Boolean).join(' · ') : user.department;
        text.textContent = [name, role, detail].filter(Boolean).join(' — ');
        row.append(box, text); peopleList.append(row);
      }
      if (!peopleList.children.length) peopleList.textContent = 'No eligible active accounts found.';
      updatePeopleCount(); filterPeople(); visibility();
    }
    async function refreshSections() {
      const generation = ++sectionGeneration;
      sectionsReady = false;
      section.replaceChildren(option('Select section', ''));
      updateSubmit();
      if (type.value !== 'class') return;
      if (!studentCourse.value || !year.value) return;
      if (year.value === '__ALL_YEARS__') {
        section.add(option('All sections','__ALL_SECTIONS__'));
        section.value = '__ALL_SECTIONS__'; sectionsReady = true; updateSubmit(); return;
      }
      section.replaceChildren(option('Loading sections...', ''));
      try {
        const data = await apiCall(`/announcements/student-groups?course=${encodeURIComponent(studentCourse.value)}&year=${encodeURIComponent(year.value)}`);
        if (generation !== sectionGeneration) return;
        section.replaceChildren(option('Select section',''), option('All sections','__ALL_SECTIONS__'));
        for (const name of data.sections || []) section.add(option(name,name));
        sectionsReady = true; setError('');
      } catch (e) {
        if (generation !== sectionGeneration) return;
        section.replaceChildren(option('Unable to load sections',''));
        setError(e.message || 'Unable to load sections. Change the year to retry.');
      } finally { if (generation === sectionGeneration) updateSubmit(); }
    }
    async function reset() {
      if (busy) return;
      const generation = ++optionsGeneration; ++sectionGeneration;
      ready = false; sectionsReady = false;
      form.reset(); type.value = ''; year.value = ''; search.value = ''; peopleSearch.value = ''; peopleRole.value = '';
      studentCourse.replaceChildren(option('Select student course',''));
      section.replaceChildren(option('Select section',''));
      list.replaceChildren(); peopleList.replaceChildren(); teacherCount(); updatePeopleCount(); setError(''); visibility();
      try {
        const data = await apiCall('/meetings/creation-options');
        if (generation !== optionsGeneration) return;
        studentCourse.replaceChildren(option('Select student course',''), option('All courses','__ALL_COURSES__'));
        for (const c of data.courses || []) {
          const code = typeof c === 'string' ? c : c.code;
          if (!code || c.active === false) continue;
          const label = c.name ? `${code} — ${c.name}` : code;
          studentCourse.add(option(label,code));
        }
        renderTeachers(data.faculty || []); renderPeople(data.people || []); ready = true;
        if (type.value === 'class') await refreshSections();
      } catch (e) { if (generation === optionsGeneration) setError(e.message || 'Unable to load meeting options. Close and reopen to retry.'); }
      finally { if (generation === optionsGeneration) updateSubmit(); }
    }
    function payload() {
      if (!ready) throw new Error('Wait for meeting options to load.');
      if (!form.reportValidity()) throw new Error('Complete all required fields.');
      const audience = ({ all: 'all', class: 'student', faculty: 'faculty', selected: 'selected' })[type.value];
      if (!audience) throw new Error('Choose who the meeting is for.');
      const ids = [...(audience === 'selected' ? peopleList : list).querySelectorAll('input:checked')].map(el => Number(el.value));
      if (audience === 'selected' && !ids.length) throw new Error('Select at least one person.');
      if (audience === 'faculty' && !ids.length) throw new Error('Select at least one teacher.');
      if (audience === 'student' && (!sectionsReady || !studentCourse.value || !year.value || !section.value)) throw new Error('Select student course, year level and section.');
      const title = get('Title').value.trim();
      if (!title) throw new Error('Meeting title is required.');
      const duration = Number(get('Duration').value);
      const start = new Date(`${get('Date').value}T${get('Time').value}:00+08:00`);
      if (!durations.includes(duration) || !Number.isFinite(start.getTime())) throw new Error('Enter a valid date, time and duration.');
      return { title, meeting_for: audience,
        student_course: audience === 'student' ? studentCourse.value : null,
        target_year: audience === 'student' ? year.value : null,
        target_section: audience === 'student' ? section.value : null,
        invitee_ids: ['faculty','selected'].includes(audience) ? ids : [],
        start_time: start.toISOString(), end_time: new Date(start.getTime() + duration * 60000).toISOString(),
        description: get('Description').value.trim() };
    }
    async function save(event) {
      event?.preventDefault(); if (busy) return;
      setError(''); let data;
      try { data = payload(); } catch (e) { setError(e.message); return; }
      busy = true; updateSubmit(); submit.textContent = 'Creating...';
      try {
        const result = await apiCall('/meetings', { method:'POST', body:JSON.stringify(data) });
        if (admin) window.closeCreateMeeting(); else window.closeModal('meetingModal');
        window.showToast?.(result.message || 'Meeting created successfully.');
        // Refresh failure must not imply that creation failed or invite a duplicate submit.
        try {
          if (admin) await window.refreshMeetingData();
          else await Promise.allSettled([window.loadMeetings(), window.loadDashboardMeetings(), window.loadDashboardStatistics()]);
        } catch (e) { console.warn('Meeting saved; refresh failed:', e.message); }
      } catch (e) { setError(e.message || 'Unable to create meeting.'); }
      finally { busy = false; submit.textContent = 'Create Meeting'; updateSubmit(); }
    }
    type.addEventListener('change', () => { setError(''); visibility(); refreshSections(); });
    studentCourse.addEventListener('change', refreshSections); year.addEventListener('change', refreshSections);
    search.addEventListener('input', filterTeachers); list.addEventListener('change', teacherCount);
    peopleSearch.addEventListener('input', filterPeople); peopleRole.addEventListener('change', filterPeople); peopleList.addEventListener('change', updatePeopleCount);
    form.addEventListener('submit', save);
    window.CAPSUMeetingCreate = { reset, save };
    visibility();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();
})();
