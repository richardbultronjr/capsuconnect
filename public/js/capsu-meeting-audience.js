(function () {
  'use strict';
  function setup() {
    const admin = Boolean(document.getElementById('meetingClassInput'));
    const course = document.getElementById(admin ? 'meetingClassInput' : 'meetingClass');
    const year = document.getElementById(admin ? 'meetingTargetYearInput' : 'meetingTargetYear');
    const section = document.getElementById(admin ? 'meetingTargetSectionInput' : 'meetingTargetSection');
    const type = document.getElementById(admin ? 'meetingTypeInput' : 'meetingType');
    const group = document.getElementById(admin ? 'adminMeetingAudience' : 'meetingYearSectionFilters');
    if (!course || !year || !section) return;
    const apiCall = path => {
      if (typeof window.api === 'function') return window.api(path);
      return Promise.reject(new Error('Meeting API is unavailable.'));
    };
    if (admin) apiCall('/courses').then(result => {
      (result.courses || []).filter(c => c.active !== false).forEach(c => {
        const code = typeof c === 'string' ? c : c.code;
        if (code && ![...course.options].some(o => o.value === code)) course.add(new Option(typeof c === 'string' ? c : `${code} — ${c.name || ''}`, code));
      });
    }).catch(error => console.warn('Could not load course list:',error.message));
    let generation = 0;
    async function refreshSections() {
      const thisGeneration = ++generation;
      section.replaceChildren(new Option('All sections', '__ALL_SECTIONS__'));
      section.disabled = year.value === '__ALL_YEARS__';
      if (section.disabled) return;
      try {
        const data = await apiCall(`/announcements/student-groups?course=${encodeURIComponent(course.value || '__ALL_COURSES__')}&year=${encodeURIComponent(year.value)}`);
        if (generation !== thisGeneration) return;
        (data.sections || []).forEach(name => section.add(new Option(name,name)));
      } catch (error) { console.warn('Unable to load sections:', error.message); }
    }
    function visibility() { if (group) group.hidden = Boolean(type && type.value !== 'class'); }
    course.addEventListener('change', refreshSections);
    year.addEventListener('change', refreshSections);
    type?.addEventListener('change', visibility);
    visibility(); refreshSections();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();
})();
