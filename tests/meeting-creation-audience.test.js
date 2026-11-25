'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolveMeetingAudience, selectMeetingInvitees} = require('../services/meeting-audience');
const courses = [{code:'BSCS'}, {code:'BSOA'}, {code:'OLD',active:false}];
const active = (id,role,extra={}) => ({id,role,account_status:'active',...extra});
const users = [active(1,'student',{course:'BSCS',year_level:'3rd Year',section:'A'}),active(2,'student',{course:'BSCS',year_level:'3',section:'B'}),active(3,'student',{course:'BSOA',year_level:'3',section:'A'}),active(4,'student',{course:'BSCS',year_level:'2',section:'A'}),active(5,'faculty'),active(6,'faculty'),active(7,'admin'),active(8,'admin'),active(9,'staff'),active(10,'student',{course:'BSCS',year_level:'3',section:'A',account_status:'suspended'}),active(11,'admin',{account_status:'pending'})];
const select = (type, course='', ids=[], year='', section='') => selectMeetingInvitees(users,type,course,ids,year,section);
test('All includes active students, faculty and admins, excludes staff and inactive users',()=>assert.deepEqual(select('all_users'),[1,2,3,4,5,6,7,8]));
test('Student audience matches course, year and section and always includes admins',()=>assert.deepEqual(select('class','BSCS',[], '3','A'),[1,7,8]));
test('All courses/years/sections remain available and exclude other roles',()=>assert.deepEqual(select('class','__ALL_COURSES__'),[1,2,3,4,7,8]));
test('Faculty multi-select invites only selected teachers and admins, rejects forged IDs',()=>{
  assert.deepEqual(select('faculty','',[5,6,5]),[5,6,7,8]);
  assert.deepEqual(select('faculty','',[6]),[6,7,8]);
  for(const ids of [[],[1],[7],[5,11]]) assert.throws(()=>select('faculty','',ids),{status:400});
});
test('Legacy meeting audiences still include admins and reject empty selections',()=>{
  assert.deepEqual(select('interview','',[1]),[1,7,8]);
  assert.deepEqual(select('group','',[5,9]),[5,9,7,8]);
  assert.throws(()=>select('class','BSCS',[],'4','Z'),{status:400});
});
test('Course subject is independent of student audience',()=>{
  const result=resolveMeetingAudience({meeting_for:'student',meeting_course:'BSOA',student_course:'BSCS',target_year:'3',target_section:'A'},courses);
  assert.deepEqual(result,{type:'class',audience:'student',course:'BSOA',className:'BSCS',targetYear:'3',targetSection:'A'});
  assert.equal(resolveMeetingAudience({meeting_for:'all',meeting_course:'__GENERAL__'},courses).type,'all_users');
});
test('New form requires all student filters and rejects invalid course or audience',()=>{
  const good={meeting_for:'student',student_course:'BSCS',target_year:'3',target_section:'A'};
  for(const key of Object.keys(good)) assert.throws(()=>resolveMeetingAudience({...good,[key]:''},courses),{status:400});
  assert.throws(()=>resolveMeetingAudience({...good,student_course:'OLD'},courses),{status:400});
  assert.throws(()=>resolveMeetingAudience({...good,target_year:'__ALL_YEARS__'},courses),{status:400});
  assert.equal(resolveMeetingAudience({...good,target_year:'__ALL_YEARS__',target_section:'__ALL_SECTIONS__'},courses).targetYear,'');
});

test('Every new audience can be created without a separate subject course',()=>{
  for (const meeting_for of ['all','faculty','student','selected']) {
    const result = resolveMeetingAudience({meeting_for,student_course:'BSCS',target_year:'3',target_section:'A'},courses);
    assert.equal(result.course,null);
    assert.equal(result.className,meeting_for==='student'?'BSCS':'');
  }
  assert.throws(()=>resolveMeetingAudience({meeting_for:'all',meeting_course:'OLD'},courses),{status:400});
});
test('Both creation forms omit subject course but retain student course and load revised shared script',()=>{
  const fs=require('node:fs'); const path=require('node:path');
  for (const [file,suffix] of [['faculty/faculty.html',''],['admin/admin.html','Input']]) {
    const html=fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
    assert.ok(!html.includes(`id="meetingCourse${suffix}"`));
    assert.ok(html.includes(`id="meetingClass${suffix}"`));
    assert.match(html,/capsu-meeting-audience\.js\?v=5/);
  }
  const script=fs.readFileSync(path.join(__dirname,'../public/js/capsu-meeting-audience.js'),'utf8');
  assert.doesNotMatch(script,/get\('Course'\)|meeting_course:/);
});

test('Selected Participants only resolves independently of course filters',()=>{
  assert.deepEqual(resolveMeetingAudience({meeting_for:'selected',student_course:'OLD',target_year:'bad'},courses),{type:'selected',audience:'selected',course:null,className:'',targetYear:'',targetSection:''});
});
test('Selected people can mix active students, faculty and staff; admins always included',()=>{
  assert.deepEqual(select('selected','',[1,6,9,1]),[1,6,9,7,8]);
  assert.deepEqual(select('selected','',['2']),[2,7,8]);
});
test('Selected people rejects empty, inactive, unknown, malformed and admin-only selections',()=>{
  for(const ids of [[],[1,10],[11],[999],[1,0],[1,true],[1,'oops'],[7], '1']) assert.throws(()=>select('selected','',ids),{status:400});
});


test('Both meeting forms use the renamed participant option and reload controls',()=>{
  const fs=require('node:fs'); const path=require('node:path');
  for (const [file,suffix] of [['faculty/faculty.html',''],['admin/admin.html','Input']]) {
    const html=fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
    assert.ok(html.includes('<option value="selected">Selected Participants only</option>'));
    assert.ok(html.includes(`id="meetingPeopleRetry${suffix}"`));
    assert.ok(html.includes(`id="meetingPeopleStatus${suffix}"`));
  }
});
