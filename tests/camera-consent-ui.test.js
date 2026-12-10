"use strict";
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { cleanJoinDefaults, canManageCamera, livekitGrant } = require('../services/meeting-permissions');
const read = rel => fs.readFileSync(path.join(__dirname,'..',rel),'utf8');
function client() {
  const calls = [];
  const localParticipant = { isCameraEnabled:false, videoTrackPublications:new Map(), async setCameraEnabled(value) { calls.push(value); this.isCameraEnabled = value; } };
  const window = {addEventListener(){}};
  const context = { window, document:{getElementById(){return null;},querySelectorAll(){return [];},addEventListener(){}}, localStorage:{getItem(){return null;}}, sessionStorage:{getItem(){return null;}}, console, alert(){}, mockRoom:{localParticipant} };
  const code = read('public/meeting/livekit-meeting.js').replace(/\}\)\(\);\s*$/, 'window.test = { applyStudentPermissions, toggleCamera, controlIcon, init(){ room = mockRoom; isStudent = true; }, state(){ return cameraEnabled; } }; })();');
  vm.runInNewContext(code,context);
  window.test.init();
  return { ...window.test, calls, localParticipant };
}
test('Only the faculty host or administrator can change student camera permission',()=>{
  const meeting={host_id:7};
  assert.equal(canManageCamera({role:'admin',id:9},meeting),true);
  assert.equal(canManageCamera({role:'faculty',id:7},meeting),true);
  assert.equal(canManageCamera({role:'faculty',id:8},meeting),false);
  assert.equal(canManageCamera({role:'student',id:7},meeting),false);
  assert.match(read('routes/meetings.js'), /feature === "camera" && !canManageCamera/);
});
test('Camera starts off even with old saved defaults; grants contain authorization only',()=>{
  assert.equal(cleanJoinDefaults({camera_off:false}).camera_off,true);
  assert.deepEqual(livekitGrant({camera:true,mic:false,screen:false,chat:false}).canPublishSources,[1]);
  const source=read('public/meeting/livekit-meeting.js');
  assert.doesNotMatch(source,/shouldStartCamera/);
  assert.match(source,/Camera always starts OFF/);
});
test('Restoring permission does not start camera; local click is required',async()=>{
  const c=client();
  await c.applyStudentPermissions({camera:false});
  await c.toggleCamera();
  assert.deepEqual(c.calls,[]);
  await c.applyStudentPermissions({camera:true});
  assert.deepEqual(c.calls,[]);
  assert.equal(c.state(),false);
  await c.toggleCamera();
  assert.deepEqual(c.calls,[true]);
  assert.equal(c.state(),true);
  await c.applyStudentPermissions({camera:false});
  assert.deepEqual(c.calls,[true,false]);
  assert.equal(c.state(),false);
  await c.applyStudentPermissions({camera:true});
  assert.deepEqual(c.calls,[true,false]);
  assert.equal(c.state(),false);
});
test('Revoke then allow during an in-flight camera click cannot resume capture',async()=>{
  const c=client(); let finish;
  c.localParticipant.setCameraEnabled=async function(value){c.calls.push(value); if(value) await new Promise(resolve=>{finish=resolve;}); this.isCameraEnabled=value;};
  const pending=c.toggleCamera();
  await c.applyStudentPermissions({camera:false});
  await c.applyStudentPermissions({camera:true});
  finish(); await pending;
  assert.deepEqual(c.calls,[true,false,false]);
  assert.equal(c.state(),false);
});
test('Off icon contains red-slash path; enabled icon does not',()=>{
  const c=client();
  assert.match(c.controlIcon('camera',true),/class="capsu-icon-slash"/);
  assert.doesNotMatch(c.controlIcon('camera',false),/capsu-icon-slash/);
  assert.match(read('public/meeting/meeting-moderation.css'),/stroke:#d71936/);
});
test('All affected portals load the spacing fixes and use dedicated search and hub markup',()=>{
  for(const page of ['student/student.html','faculty/faculty.html','admin/admin.html','messages.html']) assert.match(read('public/'+page),/capsu-portal-spacing.css/);
  for(const page of ['student/student.html','faculty/faculty.html','messages.html']) assert.match(read('public/'+page),/capsu-search-glyph/);
  for(const page of ['student/student.html','faculty/faculty.html','admin/admin.html']) assert.match(read('public/'+page),/capsu-hub-badge/);
  assert.match(read('public/student/js/student.js'),/capsu-meeting-meta-row/);
});
