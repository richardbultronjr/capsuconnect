"use strict";
const FEATURES = ["mic", "camera", "screen", "chat"];
const DEFAULT_PERMISSIONS = Object.freeze({ mic: true, camera: true, screen: true, chat: true });
const DEFAULT_JOIN = Object.freeze({ mic_off: true, camera_off: true, screen_off: true });
const cleanPermissions = input => Object.fromEntries(FEATURES.map(key => [key, input?.[key] !== false]));
const cleanJoinDefaults = input => ({ mic_off: input?.mic_off !== false, camera_off: true, screen_off: input?.screen_off !== false });
const canManageCamera = (user, meeting) => user?.role === "admin" || (user?.role === "faculty" && Number(user.id) === Number(meeting?.host_id));
function livekitGrant(perms) {
  const p = cleanPermissions(perms);
  const sources = [ ...(p.camera ? [1] : []), ...(p.mic ? [2] : []), ...(p.screen ? [3, 4] : []) ];
  return { canSubscribe: true, canPublish: sources.length > 0, canPublishSources: sources, canPublishData: p.chat };
}
async function studentPermissions(db, meetingId, userId) {
  const row = await db.collection("meeting_student_permissions").findOne({ meeting_id: Number(meetingId), user_id: Number(userId) });
  return cleanPermissions(row?.permissions);
}
module.exports = { canManageCamera, FEATURES, DEFAULT_PERMISSIONS, DEFAULT_JOIN, cleanPermissions, cleanJoinDefaults, livekitGrant, studentPermissions };
