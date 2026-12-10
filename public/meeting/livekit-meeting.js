"use strict";

/* CAPSU Connect meeting client powered by LiveKit.
 * CAPSU authentication, invitation checks, and meeting records remain in Express/MongoDB.
 * LiveKit handles audio/video transport and participant reconnection.
 */

(() => {
  const API_BASE = "https://capsuconnect-api.onrender.com/api";
  const $ = (id) => document.getElementById(id);
  let meeting = null;
  let roomCode = "";
  let room = null;
  let intentionalLeave = false;
  let micEnabled = false;
  let cameraEnabled = false;
  let cameraBusy = false;
  let cameraRestrictionVersion = 0;
  let screenShareEnabled = false;
  let activeCameraDeviceId = "";
  let preferredFacingMode = "user";
  const remoteElements = new Map();
  let pinnedScreenShare = null;
  let localScreenShareTrack = null;
  const MAX_GALLERY_TILES = 10;
  let galleryOverflowTile = null;
  const screenShares = new Map();
  let manuallyPinnedIdentity = null;
  let meetingEndMillis = 0;
  let serverClockOffset = 0;
  let lifecyclePoll = null;
  let countdownTick = null;
  let endingDialogFor = 0;
  let meetingHasEnded = false;
  let canModerate = false;
  let canExtend = false;
  let lifecycleSocket = null;
  let isStudent = false;
  let studentPermissions = { mic: true, camera: true, screen: true, chat: true };
  const kickedStudents = new Map();
  let joinDefaults = { mic_off: true, camera_off: true, screen_off: true };
  const studentOverrides = new Map();


  const controlPaths = {
    camera: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
    screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M8 21h8"/>',
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5Z"/><path d="M8 11h8M8 14h5"/>',
    kick: '<path d="M16 21H3v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2Z"/><circle cx="9.5" cy="7" r="4"/><path d="m17 7 5 5m0-5-5 5"/>',
    rejoin: '<path d="M16 21H3v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2Z"/><circle cx="9.5" cy="7" r="4"/><path d="M19 6v8m-4-4h8"/>'
  };
  function controlIcon(feature, off = false) {
    return `<svg class="capsu-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${controlPaths[feature] || ""}${off ? '<path class="capsu-icon-slash-outline" d="M3 3 21 21"/><path class="capsu-icon-slash" d="M3 3 21 21"/>' : ""}</svg>`;
  }
  function iconButton(button, feature, label, off = false) {
    button.innerHTML = controlIcon(feature, off);
    button.title = label;
    button.setAttribute("aria-label", label);
  }

  function getToken() {
    return String(
      localStorage.getItem("capsuToken") || localStorage.getItem("token") ||
      sessionStorage.getItem("capsuToken") || sessionStorage.getItem("token") || ""
    ).trim();
  }

  function getRoomCode() {
    const parts = window.location.pathname.split("/").filter(Boolean);
    const index = parts.findIndex((part) => part.toLowerCase() === "meeting");
    return index >= 0 && parts[index + 1] ? decodeURIComponent(parts[index + 1]).trim().toUpperCase() : "";
  }

  function setStatus(text, state = "connecting") {
    const el = $("connectionStatus");
    if (el) {
      el.textContent = text;
      el.classList.remove("connecting", "connected", "disconnected", "error");
      el.classList.add(state);
      el.dataset.status = state;
    }
  }

  function showError(message) {
    console.error("CAPSU LiveKit meeting error:", message);
    const loading = $("loadingScreen");
    const errorScreen = $("errorScreen");
    const errorMessage = $("errorMessage");
    if (loading) loading.classList.add("hidden");
    if (errorMessage) errorMessage.textContent = message || "Unable to join meeting.";
    if (errorScreen) errorScreen.classList.remove("hidden");
    setStatus("Connection error", "error");
  }

  async function requestJson(url, options = {}) {
    const token = getToken();
    if (!token) throw new Error("Your CAPSU login session is missing. Please log in again.");
    let response;
    try {
      response = await fetch(url, {
        ...options,
        // Do not leave the meeting page stuck forever if the API request hangs.
        signal: options.signal || AbortSignal.timeout(15000),
        headers: {
          Accept: "application/json",
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
          ...(options.headers || {})
        }
      });
    } catch (error) {
      if (error?.name === "TimeoutError" || error?.name === "AbortError") {
        throw new Error("CAPSU Connect API timed out after 15 seconds. Please try again.");
      }
      throw new Error(`Cannot reach the CAPSU Connect backend: ${error?.message || "network error"}`);
    }
    const bodyText = await response.text();
    let data = {};
    try { data = bodyText ? JSON.parse(bodyText) : {}; }
    catch { throw new Error(`Backend returned an invalid response (HTTP ${response.status}).`); }
    if (!response.ok || data.success === false) {
      throw new Error(data.message || `Request failed (HTTP ${response.status}).`);
    }
    return data;
  }

  function setMeetingDetails(data) {
    const title = $("meetingTitle");
    const roomName = $("roomName");
    const status = $("meetingStatus");
    if (title) title.textContent = data.title || "CAPSU Meeting";
    if (roomName) roomName.textContent = data.room_id || roomCode;
    if (status) status.textContent = data.status || "ongoing";
    const info = $("meetingInfo");
    if (info) info.classList.remove("hidden");
    const hostPanel = $("hostPanel");
    const user = (() => {
      try { return JSON.parse(localStorage.getItem("capsuUser") || localStorage.getItem("user") || sessionStorage.getItem("capsuUser") || sessionStorage.getItem("user") || "null"); }
      catch { return null; }
    })();
    const role = String(user?.role || "").toLowerCase();
    canExtend = Number(user?.id) === Number(data.host_id) || role === "admin";
    canModerate = role === "admin" || role === "faculty";
    if (hostPanel && canExtend) hostPanel.classList.remove("hidden");
    meetingEndMillis = new Date(data.end_time || 0).getTime() || 0;
  }


  function isScreenSharePublication(publication) {
    return Boolean(publication && (
      publication.source === LivekitClient.Track.Source.ScreenShare ||
      publication.source === LivekitClient.Track.Source.ScreenShareAudio
    ));
  }

  function updateVideoGridLayout() {
    const grid = $("videoGrid");
    if (!grid) return;
    const tiles = [...grid.querySelectorAll(".video-container, .remote-video-container")];
    const visibleTiles = applyGalleryLimit(grid, tiles);
    const count = Math.max(1, visibleTiles.length + (galleryOverflowTile && !galleryOverflowTile.hidden ? 1 : 0));
    grid.classList.remove("layout-three");
    if (pinnedScreenShare) {
      grid.classList.add("screen-share-active");
      return;
    }
    grid.classList.remove("screen-share-active");
    let columns = 1;
    if (count === 2) columns = 2;
    else if (count === 3) columns = 2;
    else if (count <= 4) columns = 2;
    else if (count <= 9) columns = 3;
    else if (count <= 16) columns = 4;
    else columns = 5;
    const rows = Math.ceil(count / columns);
    grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    grid.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
    if (count === 3) grid.classList.add("layout-three");
    visibleTiles.forEach(tile => {
      tile.style.gridColumn = "";
      tile.style.gridRow = "";
    });
    if (count === 3 && visibleTiles[0]) visibleTiles[0].style.gridRow = "span 2";
  }

  // Show at most ten participant tiles. Speaking participants are prioritized,
  // followed by participants with camera and microphone enabled.
  function applyGalleryLimit(grid, tiles) {
    const active = new Set((room?.activeSpeakers || []).map(p => p?.identity).filter(Boolean));
    const localId = room?.localParticipant?.identity;
    const score = (tile) => {
      const local = tile.id === "localVideoContainer";
      const participant = local ? room?.localParticipant : room?.remoteParticipants?.get(tile.dataset.participant);
      if (!participant) return 0;
      const speaking = active.has(participant.identity) ? 100 : 0;
      const publications = [...(participant.trackPublications?.values?.() || [])];
      const camera = publications.some(pub => pub.source === LivekitClient.Track.Source.Camera && !pub.isMuted);
      const microphone = publications.some(pub => pub.source === LivekitClient.Track.Source.Microphone && !pub.isMuted);
      return speaking + (camera ? 20 : 0) + (microphone ? 10 : 0) + (local && participant.identity === localId ? 1 : 0);
    };
    const ordered = [...tiles].sort((a, b) => score(b) - score(a));
    const visible = ordered.slice(0, MAX_GALLERY_TILES);
    const hiddenCount = Math.max(0, ordered.length - visible.length);
    const visibleSet = new Set(visible);
    ordered.forEach(tile => { tile.hidden = !visibleSet.has(tile); });
    // DOM order controls CSS grid order, so move the prioritized tiles to the front.
    visible.forEach(tile => grid.appendChild(tile));
    if (hiddenCount) {
      if (!galleryOverflowTile) {
        galleryOverflowTile = document.createElement("div");
        galleryOverflowTile.className = "gallery-overflow-tile";
        galleryOverflowTile.setAttribute("role", "status");
      }
      galleryOverflowTile.textContent = `+${hiddenCount} more`;
      galleryOverflowTile.hidden = false;
      grid.appendChild(galleryOverflowTile);
    } else if (galleryOverflowTile) {
      galleryOverflowTile.hidden = true;
      galleryOverflowTile.remove();
    }
    return visible;
  }

  // Multiple screen-share tracks may exist; render exactly one selected stream.
  // Only faculty/admin can explicitly pin a screen share.
  function refreshScreenShareStage() {
    const stage = $("screenShareStage");
    const host = $("screenShareVideoHost");
    const grid = $("videoGrid");
    if (!stage || !host || !grid) return;
    const chosen = (manuallyPinnedIdentity && screenShares.get(manuallyPinnedIdentity)) ||
      screenShares.get(room?.localParticipant?.identity) || [...screenShares.values()][0];
    if (!chosen) {
      if (pinnedScreenShare?.track) try { pinnedScreenShare.track.detach().forEach(el => el.remove()); } catch (_) {}
      pinnedScreenShare = null;
      host.replaceChildren(); stage.classList.add("hidden"); grid.classList.remove("screen-share-active");
      $("unpinShareButton")?.setAttribute("hidden", "");
      $("stopStudentShareButton")?.setAttribute("hidden", "");
      updateVideoGridLayout();
      return;
    }
    if (pinnedScreenShare?.track !== chosen.track) {
      if (pinnedScreenShare?.track) try { pinnedScreenShare.track.detach().forEach(el => el.remove()); } catch (_) {}
      const video = chosen.track.attach();
      video.autoplay = true; video.playsInline = true; video.muted = true;
      video.className = "pinned-screen-share-video";
      host.replaceChildren(video);
      video.play?.().catch(() => {});
      pinnedScreenShare = chosen;
    }
    const label = $("screenShareStageLabel");
    if (label) label.textContent = chosen.isLocal ? "You are sharing your screen" : `${participantLabel(chosen.participant)} is sharing their screen`;
    stage.classList.remove("hidden"); grid.classList.add("screen-share-active");
    const unpin = $("unpinShareButton");
    if (unpin) unpin.hidden = !canModerate || !manuallyPinnedIdentity;
    const stop = $("stopStudentShareButton");
    if (stop) stop.hidden = !canModerate || chosen.isLocal || !shareIsStudent(chosen) || !chosen.trackSid;
    updateVideoGridLayout();
  }

  function shareIsStudent(share) {
    try { return JSON.parse(share.participant?.metadata || "{}").role?.toLowerCase() === "student"; }
    catch { return false; }
  }

  function showPinnedScreenShare(track, participant, isLocal = false, publication = null) {
    if (!track) return;
    const identity = participant?.identity || (isLocal ? room?.localParticipant?.identity : null);
    if (!identity) return;
    screenShares.set(identity, { track, participant, isLocal, identity,
      trackSid: publication?.trackSid || track.sid || "" });
    refreshScreenShareStage();
    renderParticipants();
  }

  function clearPinnedScreenShare(updateLayout = true, track = null) {
    if (track) {
      for (const [identity, item] of screenShares) if (item.track === track) screenShares.delete(identity);
    } else screenShares.clear();
    if (manuallyPinnedIdentity && !screenShares.has(manuallyPinnedIdentity)) manuallyPinnedIdentity = null;
    refreshScreenShareStage();
    if (updateLayout) updateVideoGridLayout();
    renderParticipants();
  }

  async function stopStudentShare(share) {
    if (!canModerate || !meeting?.id || !share?.trackSid || !shareIsStudent(share)) return;
    if (!confirm(`Stop ${participantLabel(share.participant)}'s screen share?`)) return;
    try {
      await requestJson(`${API_BASE}/meetings/${meeting.id}/screen-share/stop`, {
        method: "POST", body: JSON.stringify({ participantIdentity: share.identity, trackSid: share.trackSid })
      });
    } catch (error) { alert(error.message || "Could not stop screen sharing."); }
  }

  function updateParticipantCount() {
    const count = 1 + (room?.remoteParticipants?.size || 0);
    const el = $("participantCount");
    if (el) el.textContent = String(count);
    const empty = $("emptyMeeting");
    if (empty) empty.classList.toggle("hidden", count > 1);
    renderParticipants();
    updateVideoGridLayout();
  }

  function studentIdFromParticipant(participant) {
    const match = /^capsu-user-(\d+)$/.exec(String(participant?.identity || ""));
    if (!match) return null;
    try { return String(JSON.parse(participant.metadata || "{}").role || "").toLowerCase() === "student" ? Number(match[1]) : null; }
    catch (_) { return null; }
  }
  function permitted(feature) { return !isStudent || studentPermissions[feature] !== false; }
  function updateRestrictionNotice() {
    const denied = Object.entries(studentPermissions).filter(([_, value]) => value === false).map(([key]) => ({ mic: "microphone", camera: "camera", screen: "screen sharing", chat: "chat" }[key]));
    const el = $("studentRestrictionNotice");
    if (el) { el.textContent = denied.length ? `Host restriction: ${denied.join(", ")} disabled. Wait for faculty or admin permission.` : ""; el.classList.toggle("hidden", !isStudent || !denied.length); }
    const input = $("liveChatInput"), send = $("liveChatSend");
    if (input) { input.disabled = !permitted("chat"); input.placeholder = permitted("chat") ? "Message everyone in this meeting…" : "Chat disabled by moderator"; }
    if (send) send.disabled = !permitted("chat");
    // LiveKit data-publish permission also covers reactions and raised-hand events.
    // Disable these while data publishing is blocked, rather than showing a failed action.
    ["raiseHandButton", "toolbarRaiseHandButton"].forEach(id => { if ($(id)) $(id).disabled = !permitted("chat"); });
    document.querySelectorAll("[data-reaction]").forEach(button => { button.disabled = !permitted("chat"); });
    updateControls();
  }
  async function applyStudentPermissions(next) {
    if (!isStudent || !next) return;
    studentPermissions = Object.fromEntries(["mic", "camera", "screen", "chat"].map(key => [key, next[key] !== false]));
    const cameraBlocked = !permitted("camera");
    if (cameraBlocked) cameraRestrictionVersion++;
    if (room?.localParticipant) {
      if (cameraBlocked) {
        // Revoking access turns off capture; allowing access never starts it.
        const wasActive = cameraEnabled || cameraBusy || room.localParticipant.isCameraEnabled;
        cameraEnabled = false;
        updateControls();
        refreshLocalAvatar();
        if (wasActive) {
          try { await room.localParticipant.setCameraEnabled(false); } catch (_) {}
        }
      }
      if (!permitted("mic") && micEnabled) { try { await room.localParticipant.setMicrophoneEnabled(false); } catch (_) {} micEnabled = false; }
      if (!permitted("screen") && screenShareEnabled) { try { await room.localParticipant.setScreenShareEnabled(false); } catch (_) {} screenShareEnabled = false; }
    }
    updateRestrictionNotice();
    refreshLocalAvatar();
  }
  async function syncMeetingControls() {
    if (!meeting?.id || meetingHasEnded) return;
    try {
      const result = await requestJson(`${API_BASE}/meetings/${meeting.id}/controls`);
      if (isStudent) await applyStudentPermissions(result.permissions);
      if (result.canModerate) {
        canModerate = true;
        studentOverrides.clear();
        (result.overrides || []).forEach(row => studentOverrides.set(Number(row.user_id), row.permissions || {}));
        kickedStudents.clear();
        (result.kicked || []).forEach(row => kickedStudents.set(Number(row.user_id), row));
        joinDefaults = result.joinDefaults || joinDefaults;
        for (const [field, id] of [["mic_off","joinMicOff"],["camera_off","joinCameraOff"],["screen_off","joinScreenOff"]]) {
          const input = $(id); if (input && document.activeElement !== input) input.checked = field === "camera_off" || joinDefaults[field] !== false;
        }
        $("studentJoinSettings")?.classList.remove("hidden");
        $("openModerationButton")?.classList.remove("hidden");
        renderParticipants();
      }
    } catch (error) { console.warn("Meeting permission refresh failed:", error.message); }
  }
  async function moderateStudent(studentId, feature, allowed, button) {
    if (!canModerate || !meeting?.id || (feature === "camera" && !canExtend)) return;
    if (button) button.disabled = true;
    try {
      const result = await requestJson(`${API_BASE}/meetings/${meeting.id}/controls/students/${studentId}`, {
        method: "PUT", body: JSON.stringify({ feature, allowed })
      });
      studentOverrides.set(studentId, result.permissions);
      renderParticipants();
    } catch (error) { alert(error.message || "Unable to change student permission."); }
    finally { if (button) button.disabled = false; }
  }
  async function setStudentKicked(studentId, kicked, button) {
    if (!canModerate || !meeting?.id) return;
    if (kicked && !confirm("Remove this student? They cannot rejoin until a moderator allows it.")) return;
    if (button) button.disabled = true;
    try {
      const result = await requestJson(`${API_BASE}/meetings/${meeting.id}/controls/students/${studentId}/kick`, {
        method: "PUT", body: JSON.stringify({ kicked })
      });
      if (kicked) kickedStudents.set(studentId, { user_id: studentId, name: button?.dataset?.studentName || `Student #${studentId}` });
      else kickedStudents.delete(studentId);
      renderParticipants();
      if (result.warning) alert(result.warning);
    } catch (error) { alert(error.message || "Unable to change rejoin access."); }
    finally { if (button) button.disabled = false; }
  }

  async function saveJoinDefaults() {
    if (!canModerate || !meeting?.id) return;
    const button = $("saveJoinDefaults"); if (button) button.disabled = true;
    try {
      const data = await requestJson(`${API_BASE}/meetings/${meeting.id}/controls/join-defaults`, {
        method: "PUT", body: JSON.stringify({ joinDefaults: {
          mic_off: Boolean($("joinMicOff")?.checked), camera_off: true, screen_off: Boolean($("joinScreenOff")?.checked)
        } })
      });
      joinDefaults = data.joinDefaults;
      if (button) button.textContent = "Saved ✓";
    } catch (error) { alert(error.message || "Unable to save join settings."); }
    finally { if (button) button.disabled = false; }
  }

  function renderParticipants() {
    const list = $("participantsList");
    if (!list) return;
    list.replaceChildren();
    const people = [];
    if (room?.localParticipant) people.push({ name: currentName(), identity: room.localParticipant.identity, local: true });
    room?.remoteParticipants?.forEach((participant) => people.push({ name: participantLabel(participant), identity: participant.identity, local: false }));
    if (!people.length) {
      const empty = document.createElement("div"); empty.className = "tool-note"; empty.textContent = "Connecting to meeting participants…"; list.appendChild(empty); return;
    }
    people.forEach((person) => {
      const row = document.createElement("div"); row.className = "participant-row";
      const avatar = document.createElement("span"); avatar.className = "participant-avatar";
const ini = document.createElement("span"); ini.className = "avatar-initials";
ini.textContent = initialsFor(person.name); avatar.appendChild(ini);
      const participant = person.local ? room?.localParticipant : room?.remoteParticipants?.get(person.identity);
      applyAvatarPhoto(avatar, participant, Boolean(person.local));
      const meta = document.createElement("span"); meta.className = "participant-meta";
      
      const sub = document.createElement("small"); sub.textContent = person.local ? "You · Meeting participant" : "Meeting participant";
      meta.append(document.createTextNode(person.name), sub); row.append(avatar, meta);
      const share = screenShares.get(person.identity);
      if (share) {
        const controls = document.createElement("span"); controls.className = "participant-share-actions";
        if (canModerate) {
          const pin = document.createElement("button"); pin.type = "button";
          pin.textContent = manuallyPinnedIdentity === person.identity ? "Unpin" : "Pin screen";
          pin.addEventListener("click", () => {
            manuallyPinnedIdentity = manuallyPinnedIdentity === person.identity ? null : person.identity;
            refreshScreenShareStage(); renderParticipants();
          });
          controls.appendChild(pin);
          if (!share.isLocal && shareIsStudent(share)) {
            const stop = document.createElement("button"); stop.type = "button"; stop.textContent = "Stop share";
            stop.addEventListener("click", () => stopStudentShare(share)); controls.appendChild(stop);
          }
        }
        if (controls.childNodes.length) row.appendChild(controls);
      }
      const studentId = !person.local && canModerate ? studentIdFromParticipant(participant) : null;
      if (studentId) {
        const actions = document.createElement("div"); actions.className = "capsu-moderation-actions";
        const permissions = studentOverrides.get(studentId) || {};
        for (const [feature, label] of [["mic","Mic"],["camera","Camera"],["screen","Share"],["chat","Chat"]]) {
          const allowed = permissions[feature] !== false;
          const button = document.createElement("button"); button.type = "button";
          button.className = "capsu-student-control capsu-icon-button";
          const name = { mic: "microphone", camera: "camera", screen: "screen sharing", chat: "chat" }[feature];
          const action = allowed ? `Block ${person.name}'s ${name}` : `Allow ${person.name}'s ${name} (permission only)`;
          iconButton(button, feature, action, !allowed);
          button.setAttribute("aria-pressed", String(!allowed));
          if (feature === "camera" && !canExtend) {
            button.disabled = true;
            button.title = "Only the meeting host or an administrator can change camera permission";
            button.setAttribute("aria-label", button.title);
          }
          button.addEventListener("click", () => void moderateStudent(studentId, feature, !allowed, button));
          actions.appendChild(button);
        }
        const kick = document.createElement("button");
        kick.type = "button"; kick.className = "capsu-student-control capsu-icon-button capsu-kick-button";
        iconButton(kick, "kick", `Kick student: ${person.name}`); kick.dataset.studentName = person.name;
        kick.addEventListener("click", () => void setStudentKicked(studentId, true, kick));
        actions.appendChild(kick);
        row.appendChild(actions);
      }
      list.appendChild(row);
    });
    if (canModerate && kickedStudents.size) {
      const heading = document.createElement("strong"); heading.textContent = "Removed students — allow rejoin";
      list.appendChild(heading);
      kickedStudents.forEach((person, id) => {
        const row = document.createElement("div"); row.className = "participant-row capsu-kicked-row";
        const name = document.createElement("span"); name.textContent = person.name || `Student #${id}`;
        const allow = document.createElement("button"); allow.type = "button";
        allow.className = "capsu-student-control capsu-icon-button";
        iconButton(allow, "rejoin", `Allow rejoin: ${person.name || `Student #${id}`}`);
        allow.addEventListener("click", () => void setStudentKicked(id, false, allow));
        row.append(name, allow); list.appendChild(row);
      });
    }
  }

  function participantLabel(participant) {
    return participant.name || participant.identity || "Participant";
  }

  function initialsFor(name) {
    const parts = String(name || "Participant").trim().split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] || "?").slice(0, 2)).toUpperCase();
  }

  function syncAvatar(wrapper, name, cameraOn) {
    if (!wrapper) return;
    let avatar = wrapper.querySelector(".participant-avatar-screen");
    if (!avatar) {
      avatar = document.createElement("div");
      avatar.className = "participant-avatar-screen";
      const initials = document.createElement("span");
      initials.className = "avatar-initials";
      avatar.appendChild(initials);
      wrapper.insertBefore(avatar, wrapper.firstChild);
    }
    const initials = avatar.querySelector(".avatar-initials");
    if (initials) initials.textContent = initialsFor(name);
    const participant = [...(room?.remoteParticipants?.values?.() || [])].find(p => p.identity === wrapper.dataset.participant);
    if (participant) applyAvatarPhoto(avatar, participant, false);
    const video = wrapper.querySelector("video.camera-track-video");
    // A subscribed camera track can be muted or still waiting for its first frame.
    // Keep the initials until a real video frame is available, then remove the
    // avatar entirely (not merely lower its opacity or z-index).
    const hasVideo = Boolean(cameraOn && video && video.readyState >= 2 && video.videoWidth > 0);
    avatar.classList.toggle("avatar-hidden", hasVideo);
    avatar.hidden = hasVideo;
    wrapper.classList.toggle("camera-on", hasVideo);
    wrapper.classList.toggle("camera-off", !hasVideo);
    const badge = wrapper.querySelector(".camera-off-indicator");
    if (badge) badge.hidden = hasVideo;
    if (video) video.classList.toggle("video-hidden", !cameraOn);
  }

  function refreshLocalAvatar() {
    const container = $("localVideoContainer");
    const avatar = $("localAvatar");
    const initials = $("localAvatarInitials");
    if (initials) initials.textContent = initialsFor(currentName());
    applyAvatarPhoto(avatar, room?.localParticipant, true);
    const video = $("localVideo");
    const hasVideo = Boolean(cameraEnabled && video && video.srcObject && video.readyState >= 2 && video.videoWidth > 0);
    if (avatar) {
      avatar.classList.toggle("avatar-hidden", hasVideo);
      avatar.hidden = hasVideo;
    }
    if (video) video.classList.toggle("video-hidden", !cameraEnabled);
    if (container) {
      container.classList.toggle("camera-on", hasVideo);
      container.classList.toggle("camera-off", !hasVideo);
    }
    const status = container?.querySelector(".camera-off-indicator");
    if (status) status.hidden = hasVideo;
  }

  function ensureRemoteWrapper(participant) {
    const key = participant.identity;
    if (remoteElements.has(key)) return remoteElements.get(key);
    const grid = $("videoGrid");
    if (!grid) throw new Error("Meeting video grid was not found in meetings.html.");
    const wrapper = document.createElement("div");
    wrapper.className = "video-container remote-video-container";
    wrapper.dataset.participant = key;
    wrapper.style.position = "relative";
    wrapper.style.minHeight = "220px";
    wrapper.style.overflow = "hidden";
    wrapper.style.borderRadius = "12px";
    wrapper.style.background = "#111827";
    const avatar = document.createElement("div");
    avatar.className = "participant-avatar-screen";
    const initials = document.createElement("span");
    initials.className = "avatar-initials";
    initials.textContent = initialsFor(participantLabel(participant));
    avatar.appendChild(initials);
    wrapper.appendChild(avatar);
    applyAvatarPhoto(avatar, participant, false);
    wrapper.classList.add("camera-off");
    const cameraOff = document.createElement("span");
    cameraOff.className = "camera-off-indicator";
    cameraOff.innerHTML = controlIcon("camera", true) + "<span>Camera off</span>";
    cameraOff.setAttribute("aria-label", "Camera is off");
    wrapper.appendChild(cameraOff);
    const label = document.createElement("div");
    label.className = "video-label";
    label.textContent = participantLabel(participant);
    wrapper.appendChild(label);
    grid.appendChild(wrapper);
    remoteElements.set(key, wrapper);
    return wrapper;
  }

  function handleTrackSubscribed(track, publication, participant) {
    if (publication?.source === LivekitClient.Track.Source.ScreenShare) {
      showPinnedScreenShare(track, participant, false, publication);
      return;
    }
    if (publication?.source === LivekitClient.Track.Source.ScreenShareAudio) return;
    const wrapper = ensureRemoteWrapper(participant);
    const element = track.attach();
    if (track.kind === LivekitClient.Track.Kind.Video) {
      element.autoplay = true;
      element.playsInline = true;
      element.style.width = "100%";
      element.style.height = "100%";
      element.style.objectFit = "cover";
      element.classList.add("meeting-video", "camera-track-video");
      const syncCameraFrame = () => syncAvatar(wrapper, participantLabel(participant), !track.isMuted && !publication.isMuted);
      ["loadedmetadata", "loadeddata", "playing", "resize", "emptied", "pause"].forEach(eventName => {
        element.addEventListener(eventName, syncCameraFrame);
      });
      // First-frame callback is particularly useful when a desktop camera
      // starts after subscription or resumes from mute.
      if (typeof element.requestVideoFrameCallback === "function") {
        element.requestVideoFrameCallback(syncCameraFrame);
      }
      wrapper.querySelectorAll("video.camera-track-video").forEach(previous => {
        if (previous !== element) previous.remove();
      });
    } else {
      element.autoplay = true;
      element.style.display = "none";
    }
    element.dataset.trackSid = publication.trackSid || "";
    wrapper.appendChild(element);
    element.play?.().catch(() => {});
    if (track.kind === LivekitClient.Track.Kind.Video) {
      wrapper.classList.toggle("camera-off", Boolean(track.isMuted));
      const cameraBadge = wrapper.querySelector(".camera-off-indicator");
      if (cameraBadge) cameraBadge.hidden = !track.isMuted;
      syncAvatar(wrapper, participantLabel(participant), !track.isMuted);
    }
    updateParticipantCount();
  }

  function handleTrackUnsubscribed(track, publication, participant) {
    if (publication?.source === LivekitClient.Track.Source.ScreenShare) {
      clearPinnedScreenShare(true, track);
      return;
    }
    if (publication?.source === LivekitClient.Track.Source.ScreenShareAudio) return;
    track.detach().forEach((element) => element.remove());
    const wrapper = remoteElements.get(participant.identity);
    if (wrapper && track.kind === LivekitClient.Track.Kind.Video) {
      wrapper.classList.add("camera-off");
      const cameraBadge = wrapper.querySelector(".camera-off-indicator");
      if (cameraBadge) cameraBadge.hidden = false;
      syncAvatar(wrapper, participantLabel(participant), false);
    }
    // Keep the participant tile while they are connected, even if camera/video is unpublished.
    updateParticipantCount();
    updateVideoGridLayout();
  }

  function handleParticipantDisconnected(participant) {
    const wrapper = remoteElements.get(participant.identity);
    if (wrapper) wrapper.remove();
    remoteElements.delete(participant.identity);
    const shared = screenShares.get(participant.identity);
    if (shared) clearPinnedScreenShare(true, shared.track);
    updateParticipantCount();
  }

  function attachLocalVideo(publication) {
    if (!publication?.track || publication.track.kind !== LivekitClient.Track.Kind.Video) return;
    const video = $("localVideo");
    if (!video) return;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    if (video.dataset.capsuCameraEvents !== "true") {
      video.dataset.capsuCameraEvents = "true";
      ["loadedmetadata", "loadeddata", "playing", "resize", "emptied", "pause"].forEach(eventName => {
        video.addEventListener(eventName, refreshLocalAvatar);
      });
      if (typeof video.requestVideoFrameCallback === "function") {
        video.requestVideoFrameCallback(refreshLocalAvatar);
      }
    }
    publication.track.attach(video);
    video.play?.().catch(() => {});
    refreshLocalAvatar();
  }

  function updateControls() {
    const mic = $("microphoneButton");
    const camera = $("cameraButton");
    const switchCamera = $("switchCameraButton");
    const screen = $("screenShareButton");
    if (mic) {
      iconButton(mic, "mic", micEnabled ? "Mute microphone" : "Unmute microphone", !micEnabled);
      mic.classList.toggle("off", !micEnabled);
    }
    if (camera) {
      iconButton(camera, "camera", cameraEnabled ? "Turn camera off" : "Turn camera on", !cameraEnabled);
      camera.classList.toggle("off", !cameraEnabled);
      camera.setAttribute("aria-label", cameraEnabled ? "Turn camera off" : "Turn camera on");
    }
    if (switchCamera) switchCamera.disabled = !cameraEnabled;
    if (mic) { mic.disabled = !permitted("mic") && !micEnabled; if (mic.disabled) { mic.title = "Microphone blocked by moderator"; mic.setAttribute("aria-label", mic.title); } }
    if (camera) { camera.disabled = cameraBusy || (!permitted("camera") && !cameraEnabled); if (!permitted("camera")) { camera.title = "Camera blocked by moderator"; camera.setAttribute("aria-label", camera.title); } }
    if (screen) {
      screen.disabled = !permitted("screen") && !screenShareEnabled;
      screen.textContent = screenShareEnabled ? "🛑 Stop Sharing" : "🖥️ Share Screen";
      screen.title = screenShareEnabled ? "Stop screen sharing" : "Share screen";
    }
  }

  async function toggleMicrophone() {
    if (!room) return;
    if (!micEnabled && !permitted("mic")) return alert("Faculty or admin has disabled your microphone.");
    try {
      await room.localParticipant.setMicrophoneEnabled(!micEnabled);
      micEnabled = !micEnabled;
    } catch (error) {
      alert("Microphone could not be enabled. Check your browser permission and input device.");
      console.warn("LiveKit microphone error:", error);
    }
    updateControls();
  }

  async function toggleCamera() {
    if (!room || cameraBusy) return;
    if (!cameraEnabled && !permitted("camera")) return alert("Faculty or admin has disabled your camera.");
    const requested = !cameraEnabled;
    const version = cameraRestrictionVersion;
    cameraBusy = true;
    updateControls();
    try {
      // The only path that enables the camera is this participant's own click.
      await room.localParticipant.setCameraEnabled(requested);
      if (requested && (!permitted("camera") || version !== cameraRestrictionVersion)) {
        await room.localParticipant.setCameraEnabled(false);
        cameraEnabled = false;
      } else cameraEnabled = requested;
      if (cameraEnabled) {
        room.localParticipant.videoTrackPublications.forEach((publication) => {
          attachLocalVideo(publication);
          if (publication.source === LivekitClient.Track.Source.Camera && publication.track?.mediaStreamTrack) {
            activeCameraDeviceId = publication.track.mediaStreamTrack.getSettings?.().deviceId || activeCameraDeviceId;
          }
        });
      }
    } catch (error) {
      cameraEnabled = Boolean(room.localParticipant.isCameraEnabled) && permitted("camera");
      alert("Camera could not be changed. Check your browser permission and camera device.");
      console.warn("LiveKit camera error:", error);
    } finally {
      cameraBusy = false;
      updateControls();
      refreshLocalAvatar();
    }
  }

  async function switchCamera() {
    if (!room?.localParticipant || !cameraEnabled) return;
    const button = $("switchCameraButton");
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((device) => device.kind === "videoinput");
      if (cameras.length < 2) {
        if (button) button.title = "Only one camera is available on this device";
        return;
      }
      const currentIndex = cameras.findIndex((device) => device.deviceId === activeCameraDeviceId);
      let next = cameras[(currentIndex + 1 + cameras.length) % cameras.length];
      // Prefer the opposite-facing camera when the browser exposes useful labels.
      const currentLabel = cameras[currentIndex]?.label?.toLowerCase() || "";
      const wantsBack = preferredFacingMode === "user" || /front|user|facetime/.test(currentLabel);
      const preferred = cameras.find((device) => wantsBack
        ? /back|rear|environment|world/.test(device.label.toLowerCase())
        : /front|user|facetime/.test(device.label.toLowerCase()));
      if (preferred && preferred.deviceId !== activeCameraDeviceId) next = preferred;
      await room.switchActiveDevice("videoinput", next.deviceId);
      activeCameraDeviceId = next.deviceId;
      const label = next.label.toLowerCase();
      preferredFacingMode = /back|rear|environment|world/.test(label) ? "environment" : "user";
      room.localParticipant.videoTrackPublications.forEach(attachLocalVideo);
      if (button) button.title = `Using ${preferredFacingMode === "environment" ? "rear" : "front"} camera`;
      refreshLocalAvatar();
    } catch (error) {
      console.warn("Unable to switch camera:", error);
      if (button) button.title = "Unable to switch camera on this device";
    }
  }

  async function toggleScreenShare() {
    if (!room) return;
    if (!screenShareEnabled && !permitted("screen")) return alert("Faculty or admin has disabled screen sharing.");
    try {
      // Capture the intended state before LiveKit publishes/unpublishes tracks:
      // those events may update screenShareEnabled while the promise resolves.
      const targetEnabled = !screenShareEnabled;
      await room.localParticipant.setScreenShareEnabled(targetEnabled);
      screenShareEnabled = targetEnabled;
      if (!screenShareEnabled && localScreenShareTrack) {
        clearPinnedScreenShare(true, localScreenShareTrack);
        localScreenShareTrack = null;
      }
    } catch (error) {
      console.warn("LiveKit screen share error:", error);
      const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const message = mobile
        ? "This device or browser does not currently support screen sharing in CAPSU Connect. Try an updated browser on a supported device."
        : "Screen sharing was blocked or is not supported in this browser. Check browser permissions and try again.";
      alert(message);
    }
    updateControls();
  }

  function getReturnPath() {
    const allowed = new Set(["/student/student.html", "/faculty/faculty.html", "/admin/admin.html"]);
    const remembered = sessionStorage.getItem("capsuReturnPath");
    if (allowed.has(remembered)) return remembered;
    try {
      const referrer = new URL(document.referrer);
      if (referrer.origin === window.location.origin && allowed.has(referrer.pathname)) return referrer.pathname;
    } catch (_) {}
    const roleCandidates = ["capsuUser", "user", "currentUser", "authUser"];
    for (const key of roleCandidates) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || "null");
        const role = String(value?.role || value?.user?.role || value?.userType || "").toLowerCase();
        if (role.includes("student")) return "/student/student.html";
        if (role.includes("faculty")) return "/faculty/faculty.html";
        if (role.includes("admin")) return "/admin/admin.html";
      } catch (_) {}
    }
    return "/dashboard.html";
  }

  async function leaveMeeting(redirect = true) {
    intentionalLeave = true;
    if (lifecyclePoll) clearInterval(lifecyclePoll);
    if (countdownTick) clearInterval(countdownTick);
    lifecycleSocket?.disconnect();
    if (room) {
      try { await room.disconnect(); } catch (error) { console.warn("LiveKit disconnect warning:", error); }
      room = null;
    }
    if (redirect) window.location.href = getReturnPath();
  }

  async function endMeetingForEveryone() {
    if (!meeting?.id) return;
    if (!confirm("End this CAPSU meeting for everyone?")) return;
    try {
      await requestJson(`${API_BASE}/meetings/${meeting.id}/end`, { method: "POST", body: JSON.stringify({}) });
      await leaveMeeting(true);
    } catch (error) {
      alert(error.message || "Unable to end the meeting.");
    }
  }


  // LiveKit data packets are delivered only to participants connected at send time.
  // No history API or persistence is used, so late joiners never receive earlier chat.
  const CHAT_TOPIC = "capsu-live-chat-v1";
  const ACTIVITY_TOPIC = "capsu-live-activity-v1";
  let handRaised = false;
 
  function currentName() {
  const u = currentUserObject();
  const full = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
  return String(room?.localParticipant?.name || full || u.name || u.fullName || u.username || u.email || "You").slice(0, 80);
}

  function currentUserObject() {
    for (const key of ["capsuUser", "user"]) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || "{}");
        if (value && typeof value === "object" && Object.keys(value).length) return value;
      } catch (_) {}
    }
    return {};
  }

  function profilePhotoUrl(value) {
    if (typeof value !== "string" || !value) return "";
    const origin = API_BASE.split("/api")[0];
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith("/assets/")) return `${origin}${value}`;
    return "";
  }

  function participantPhotoUrl(participant, local = false) {
    const user = local ? currentUserObject() : (() => {
      try { return JSON.parse(participant?.metadata || "{}"); } catch (_) { return {}; }
    })();
    const direct = user.profile_image || user.profileImage || user.avatar_url || user.avatar || user.photo_url || user.photo;
    if (direct) return profilePhotoUrl(direct);

    const id = local
      ? (user.id || user.user_id || user.student_id || user.faculty_id)
      : (user.id || user.user_id || user.student_id || user.faculty_id || participant?.identity);
    if (id !== undefined && id !== null && String(id).trim()) {
      return profilePhotoUrl(`/assets/${encodeURIComponent(String(id).trim())}/profile.jpg`);
    }
    return "";
  }

  function applyAvatarPhoto(avatar, participant, local = false) {
    if (!avatar) return;
    const initials = avatar.querySelector(".avatar-initials") || avatar.querySelector("#localAvatarInitials");
    const url = participantPhotoUrl(participant, local);
    let image = avatar.querySelector(".participant-profile-photo");
    const showInitials = () => { if (image) image.hidden = true; if (initials) initials.hidden = false; };
    if (!url) { showInitials(); return; }
    if (!image) {
      image = document.createElement("img");
      image.className = "participant-profile-photo";
      image.alt = "";
      image.loading = "lazy";
      image.hidden = true;
      image.onload = () => { image.hidden = false; if (initials) initials.hidden = true; };
      image.onerror = () => { image.dataset.failed = image.dataset.url; showInitials(); };
      avatar.appendChild(image);
    }
    if (image.dataset.failed === url) { showInitials(); return; }
    if (image.dataset.url !== url) {
      image.dataset.url = url;
      image.hidden = true;
      image.src = `${url}${url.includes("?") ? "&" : "?"}v=1`;
    } else if (image.complete && image.naturalWidth) {
      image.hidden = false;
      if (initials) initials.hidden = true;
    }
  }

  function addChatLine(name, message, mine=false) {
    const feed=$("liveChatFeed"); if(!feed)return;
    const empty=feed.querySelector('[data-empty]'); if(empty)empty.remove();
    const line=document.createElement("div");line.className="chat-line";
    const who=document.createElement("b");who.textContent=(mine?"You":name)+": ";
    const msg=document.createElement("span");msg.textContent=message;
    line.append(who,msg);feed.appendChild(line);feed.scrollTop=feed.scrollHeight;
  }
  async function sendRoomData(topic, payload) {
    if(!room?.localParticipant) { const a=$("meetingActivity");if(a)a.textContent="Join the meeting before using this feature.";return; }
    const bytes=new TextEncoder().encode(JSON.stringify({ ...payload, name:currentName(), at:Date.now() }));
    await room.localParticipant.publishData(bytes,{reliable:true,topic});
  }
  function showReaction(name, emoji, identity = "") {
    const activity = $("meetingActivity");
    if (activity) activity.textContent = `${name} reacted ${emoji}`;

    // Use the participant identity, not the visible label, because labels can differ
    // (e.g. "You", a display name, or a role suffix).
    let target = identity ? document.querySelector(`[data-participant="${CSS.escape(identity)}"]`) : null;
    if (!target && (name === "You" || identity === room?.localParticipant?.identity)) {
      target = $("localVideoContainer");
    }
    if (!target) {
      target = [...document.querySelectorAll(".remote-video-container, #localVideoContainer")]
        .find(el => (el.querySelector(".video-label")?.textContent || "").trim() === name);
    }
    if (!target) return;

    target.querySelectorAll(".reaction-float").forEach(el => el.remove());
    const bubble = document.createElement("div");
    bubble.className = "reaction-float";
    bubble.textContent = emoji;
    bubble.setAttribute("aria-label", `${name} reacted ${emoji}`);
    target.appendChild(bubble);
    window.setTimeout(() => bubble.remove(), 2200);
  }

  function updateSpeakingIndicators(activeSpeakers = []) {
    const activeIds = new Set(activeSpeakers.map(p => p?.identity).filter(Boolean));
    const localId = room?.localParticipant?.identity;
    const localTile = $("localVideoContainer");
    if (localTile) localTile.classList.toggle("participant-speaking", Boolean(localId && activeIds.has(localId)));
    remoteElements.forEach((tile, identity) => {
      tile.classList.toggle("participant-speaking", activeIds.has(identity));
    });
    updateVideoGridLayout();
  }
  function onRoomData(payload, participant, kind, topic) {
    try {
      const data=JSON.parse(new TextDecoder().decode(payload));
      const name=String(data.name||participant?.name||participant?.identity||"Participant").slice(0,80);
      if(topic===CHAT_TOPIC && data.type==="chat" && typeof data.message==="string") addChatLine(name,data.message.slice(0,500),false);
      if(topic===ACTIVITY_TOPIC && data.type==="reaction" && ["👏","😂","❤️"].includes(data.emoji)) showReaction(name,data.emoji,participant?.identity || "");
      if(topic===ACTIVITY_TOPIC && data.type==="hand") { const a=$("meetingActivity");if(a)a.textContent=data.raised?`${name} raised their hand ✋`:`${name} lowered their hand`; }
    } catch(e) { console.warn("Ignoring invalid meeting data packet",e); }
  }
  async function sendChat() {
    if (!permitted("chat")) return;
    const input=$("liveChatInput"); const message=String(input?.value||"").trim(); if(!message)return;
    if (!room?.localParticipant || room.state !== "connected") { const a=$("liveChatStatus"); if(a)a.textContent="Not connected"; return; }
    try {
      await sendRoomData(CHAT_TOPIC,{type:"chat",message:message.slice(0,500)});
      addChatLine(currentName(),message.slice(0,500),true); input.value="";
      const status=$("liveChatStatus"); if(status)status.textContent="Live · not saved";
    } catch(e) { const a=$("liveChatStatus");if(a)a.textContent="Send failed — reconnect";console.warn("Chat send failed",e); }
  }
  async function toggleHand() {
    handRaised=!handRaised;const b=$("raiseHandButton");if(b){b.classList.toggle("hand-on",handRaised);b.textContent=handRaised?"✋ Lower hand":"✋ Raise hand";}
    try{await sendRoomData(ACTIVITY_TOPIC,{type:"hand",raised:handRaised});const a=$("meetingActivity");if(a)a.textContent=handRaised?"Your hand is raised.":"You lowered your hand.";}catch(e){handRaised=!handRaised;console.warn("Hand signal failed",e);}
  }
  async function sendReaction(emoji) { try { await sendRoomData(ACTIVITY_TOPIC,{type:"reaction",emoji});showReaction("You",emoji); } catch(e){console.warn("Reaction failed",e);} }

  function showMeetingEnded(message = "This meeting has ended and cannot be rejoined.") {
    if (meetingHasEnded) return;
    meetingHasEnded = true; intentionalLeave = true;
    if (lifecyclePoll) clearInterval(lifecyclePoll);
    if (countdownTick) clearInterval(countdownTick);
    lifecycleSocket?.disconnect();
    $("meetingEndDialog")?.classList.add("hidden");
    $("meetingEndBanner")?.classList.add("hidden");
    $("meetingScreen")?.classList.add("hidden");
    $("loadingScreen")?.classList.add("hidden");
    $("errorScreen")?.classList.add("hidden");
    $("meetingEndedScreen")?.classList.remove("hidden");
    const detail = $("meetingEndedText"); if (detail) detail.textContent = message;
    const back = $("meetingEndedReturn"); if (back) back.href = getReturnPath();
    setStatus("Meeting ended", "disconnected");
    if (room) { const oldRoom = room; room = null; oldRoom.disconnect().catch(() => {}); }
  }

  function updateEndCountdown() {
    if (!meetingEndMillis || meetingHasEnded || !meeting) return;
    const remaining = meetingEndMillis - (Date.now() + serverClockOffset);
    const banner = $("meetingEndBanner");
    const label = $("meetingEndCountdown");
    if (remaining <= 5 * 60 * 1000) {
      if (banner) banner.classList.remove("hidden");
      const extendButton = $("openExtendButton"); if (extendButton) extendButton.hidden = !canExtend;
      if (label) label.textContent = remaining > 0
        ? `Meeting ends in ${Math.floor(remaining / 60000)}:${String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0")}`
        : "Checking scheduled meeting end…";
      if (canExtend && meetingEndMillis !== endingDialogFor && remaining > 0) {
        endingDialogFor = meetingEndMillis;
        $("meetingEndDialog")?.classList.remove("hidden");
        $("extendMeetingConfirm")?.focus();
      }
    } else if (banner) banner.classList.add("hidden");
  }

  async function checkMeetingSchedule() {
    if (!meeting?.id || meetingHasEnded) return;
    try {
      const status = await requestJson(`${API_BASE}/meetings/${meeting.id}/status`);
      serverClockOffset = new Date(status.server_now).getTime() - Date.now();
      canExtend = Boolean(status.can_extend);
      canModerate = Boolean(status.can_moderate);
      $("hostPanel")?.classList.toggle("hidden", !canExtend);
      const nextEnd = new Date(status.ends_at).getTime();
      if (Number.isFinite(nextEnd)) meetingEndMillis = nextEnd;
      if (status.ended || ["completed", "cancelled"].includes(status.status)) {
        showMeetingEnded(); return;
      }
      updateEndCountdown(); renderParticipants(); refreshScreenShareStage();
      void syncMeetingControls();
    } catch (error) {
      if (/removed from this meeting|allow you to rejoin/i.test(error.message || "")) {
        const heading = $("meetingEndedScreen")?.querySelector("h2");
        if (heading) heading.textContent = "Meeting access removed";
        showMeetingEnded("You were removed by a moderator. You cannot rejoin until Faculty or Admin allows it.");
      } else console.warn("Could not check meeting schedule:", error.message);
    }
  }

  async function extendMeeting() {
    if (!meeting?.id || !canExtend || meetingHasEnded) return;
    const button = $("extendMeetingConfirm");
    const minutes = Number($("meetingExtensionMinutes")?.value || 15);
    const errorEl = $("meetingExtendError");
    if (button) button.disabled = true;
    if (errorEl) errorEl.hidden = true;
    try {
      const result = await requestJson(`${API_BASE}/meetings/${meeting.id}/extend`, {
        method: "POST", body: JSON.stringify({ minutes })
      });
      meeting.end_time = result.ends_at || result.meeting?.end_time;
      meetingEndMillis = new Date(meeting.end_time).getTime();
      $("meetingEndDialog")?.classList.add("hidden");
      endingDialogFor = 0;
      await checkMeetingSchedule();
    } catch (error) {
      if (errorEl) { errorEl.textContent = error.message; errorEl.hidden = false; }
      else alert(error.message);
    } finally { if (button) button.disabled = false; }
  }

  function startMeetingLifecycleUI() {
    if (lifecyclePoll) clearInterval(lifecyclePoll);
    if (countdownTick) clearInterval(countdownTick);
    void checkMeetingSchedule();
    countdownTick = setInterval(updateEndCountdown, 1000);
    lifecyclePoll = setInterval(checkMeetingSchedule, 12000);
    if (typeof window.io === "function") {
      lifecycleSocket = window.io(API_BASE.replace(/\/api$/, ""), { auth: { token: getToken() }, transports: ["websocket", "polling"] });
      lifecycleSocket.on("meeting:permissions-changed", data => {
        if (Number(data?.meetingId) === Number(meeting.id)) void syncMeetingControls();
      });
      lifecycleSocket.on("meeting:kicked", data => {
        if (Number(data?.meetingId) !== Number(meeting.id)) return;
        const heading = $("meetingEndedScreen")?.querySelector("h2");
        if (heading) heading.textContent = "Meeting access removed";
        showMeetingEnded("A faculty member or administrator removed you from this meeting. You cannot rejoin until they allow it.");
      });
      lifecycleSocket.on("meeting:ended", data => {
        if (Number(data?.meetingId) === Number(meeting.id)) showMeetingEnded();
      });
      lifecycleSocket.on("meeting:extended", data => {
        if (Number(data?.meetingId) === Number(meeting.id)) void checkMeetingSchedule();
      });
      lifecycleSocket.on("meeting:ending-soon", data => {
        if (Number(data?.meetingId) === Number(meeting.id)) void checkMeetingSchedule();
      });
      lifecycleSocket.on("notification:changed", data => {
        if (Number(data?.meetingId) === Number(meeting.id)) void checkMeetingSchedule();
      });
    }
  }

  async function initializeMeeting() {
    try {
      const token = getToken();
      if (!token) {
        const target = `${window.location.pathname}${window.location.search}`;
        window.location.replace(`/student-login.html?redirect=${encodeURIComponent(target)}`);
        return;
      }
      if (!window.LivekitClient?.Room || !window.LivekitClient?.RoomEvent) {
        throw new Error("LiveKit client failed to load. Refresh the page or check the CDN connection.");
      }
      roomCode = getRoomCode();
      if (!roomCode) throw new Error("Invalid meeting room code.");
      setStatus("Loading meeting details…", "connecting");
      console.info("[CAPSU MEETING] 1/4: requesting meeting details", { roomCode });

      const meetingResult = await requestJson(`${API_BASE}/meetings/room/${encodeURIComponent(roomCode)}`);
      meeting = meetingResult.meeting;
      if (!meeting?.id) throw new Error("Meeting details were not returned by the server.");
      setMeetingDetails(meeting);
      console.info("[CAPSU MEETING] 1/4 complete: meeting authorized", { meetingId: meeting.id });
      setStatus("Requesting secure meeting access…", "connecting");
      console.info("[CAPSU MEETING] 2/4: requesting LiveKit token");

      const credentials = await requestJson(`${API_BASE}/meetings/${encodeURIComponent(meeting.id)}/livekit-token`, {
        method: "POST",
        body: JSON.stringify({})
      });
      isStudent = Boolean(credentials.isStudent);
      joinDefaults = credentials.joinDefaults || joinDefaults;
      if (isStudent) await applyStudentPermissions(credentials.studentPermissions || studentPermissions);
      else if (canModerate) $("studentJoinSettings")?.classList.remove("hidden");

      if (!credentials?.livekitUrl || !credentials?.token) {
        throw new Error("The server did not return a LiveKit URL and access token.");
      }
      console.info("[CAPSU MEETING] 2/4 complete: LiveKit token received", { livekitUrl: credentials.livekitUrl, roomName: credentials.roomName });
      setStatus("Connecting to video server…", "connecting");
      console.info("[CAPSU MEETING] 3/4: connecting to LiveKit", { livekitUrl: credentials.livekitUrl });

      room = new LivekitClient.Room({
        adaptiveStream: true,
        dynacast: true,
        stopLocalTrackOnUnpublish: true
      });
      const events = LivekitClient.RoomEvent;
      room.on(events.ActiveSpeakersChanged, updateSpeakingIndicators);
      room.on(events.TrackSubscribed, handleTrackSubscribed);
      room.on(events.DataReceived, onRoomData);
      room.on(events.TrackUnsubscribed, handleTrackUnsubscribed);
      room.on(events.TrackMuted, (publication, participant) => {
        if (publication.source !== LivekitClient.Track.Source.Camera) return;
        if (participant === room.localParticipant) { cameraEnabled = false; updateControls(); refreshLocalAvatar(); return; }
        const wrapper = remoteElements.get(participant.identity);
        if (wrapper) { wrapper.classList.add("camera-off"); syncAvatar(wrapper, participantLabel(participant), false); const badge = wrapper.querySelector(".camera-off-indicator"); if (badge) badge.hidden = false; }
        updateVideoGridLayout();
      });
      room.on(events.TrackUnmuted, (publication, participant) => {
        if (publication.source !== LivekitClient.Track.Source.Camera) return;
        const wrapper = remoteElements.get(participant.identity);
        if (wrapper) { wrapper.classList.remove("camera-off"); syncAvatar(wrapper, participantLabel(participant), true); const badge = wrapper.querySelector(".camera-off-indicator"); if (badge) badge.hidden = true; }
        updateVideoGridLayout();
      });
      room.on(events.ParticipantConnected, (participant) => {
        ensureRemoteWrapper(participant);
        updateParticipantCount();
        updateVideoGridLayout();
        updateSpeakingIndicators(room?.activeSpeakers || []);
      });
      room.on(events.ParticipantDisconnected, (participant) => { handleParticipantDisconnected(participant); updateSpeakingIndicators(room?.activeSpeakers || []); });
      room.on(events.LocalTrackPublished, (publication) => {
        if (publication.source === LivekitClient.Track.Source.ScreenShare && publication.track) {
          localScreenShareTrack = publication.track;
          screenShareEnabled = true; updateControls();
          showPinnedScreenShare(publication.track, room.localParticipant, true, publication);
          return;
        }
        if (publication.source === LivekitClient.Track.Source.Camera || publication.kind === LivekitClient.Track.Kind.Video) {
          if (publication.source !== LivekitClient.Track.Source.ScreenShare) attachLocalVideo(publication);
        }
      });
      room.on(events.LocalTrackUnpublished, (publication) => {
        if (publication.source === LivekitClient.Track.Source.ScreenShare) {
          if (localScreenShareTrack === publication.track || !publication.track) {
            clearPinnedScreenShare(true, publication.track || null);
            localScreenShareTrack = null;
          }
          screenShareEnabled = false; updateControls();
          return;
        }
        if (publication.source === LivekitClient.Track.Source.Camera) {
          cameraEnabled = false; updateControls(); refreshLocalAvatar();
        }
        if (publication.track) publication.track.detach().forEach((element) => {
          if (element.id !== "localVideo") element.remove();
        });
      });
      room.on(events.Disconnected, () => {
        if (!intentionalLeave) {
          setStatus("Disconnected", "disconnected");
          void checkMeetingSchedule();
        }
      });

      // Surface a useful error instead of leaving the UI on Connecting forever.
      await Promise.race([
        room.connect(credentials.livekitUrl, credentials.token, { autoSubscribe: true }),
        new Promise((_, reject) => window.setTimeout(
          () => reject(new Error("LiveKit connection timed out after 25 seconds. Check network/firewall access to LiveKit.")),
          25000
        ))
      ]);
      console.info("[CAPSU MEETING] 3/4 complete: LiveKit transport connected");

      // Record attendance only after the participant has actually connected to LiveKit.
      // Email delivery is handled asynchronously by the authenticated backend.
      try {
        await requestJson(`${API_BASE}/meetings/${encodeURIComponent(meeting.id)}/attendance`, {
          method: "POST",
          body: JSON.stringify({})
        });
      } catch (attendanceError) {
        console.warn("Meeting attendance confirmation could not be recorded:", attendanceError.message);
      }

      setStatus("Connected", "connected");
      console.info("[CAPSU MEETING] 4/4 complete: meeting interface ready");
      const loading = $("loadingScreen");
      const errorScreen = $("errorScreen");
      const meetingScreen = $("meetingScreen");
      if (loading) loading.classList.add("hidden");
      if (errorScreen) errorScreen.classList.add("hidden");
      if (meetingScreen) meetingScreen.classList.remove("hidden");

      updateParticipantCount();
      room.remoteParticipants.forEach((participant) => {
        ensureRemoteWrapper(participant);
        participant.trackPublications.forEach((publication) => {
          if (publication.track && publication.isSubscribed) handleTrackSubscribed(publication.track, publication, participant);
        });
      });
      updateVideoGridLayout();
      startMeetingLifecycleUI();

      // Joining must not fail just because a device is missing or permission is denied.
      try {
        const shouldStartMic = !isStudent || (!joinDefaults.mic_off && permitted("mic"));
        await room.localParticipant.setMicrophoneEnabled(shouldStartMic);
        micEnabled = shouldStartMic;
      } catch (error) {
        micEnabled = false;
        console.warn("Joining without microphone:", error?.message || error);
      }
      // Camera always starts OFF, regardless of role or saved join defaults.
      // No capture request is made until this participant presses the camera button.
      cameraEnabled = false;
      updateRestrictionNotice();
      void syncMeetingControls();
      refreshLocalAvatar();
      console.info("CAPSU Connect joined LiveKit room", {
        roomName: credentials.roomName,
        participantIdentity: credentials.participantIdentity,
        remoteParticipants: room.remoteParticipants.size
      });
    } catch (error) {
      console.error("LiveKit meeting initialization failed:", error);
      showError(error.message || "Unable to initialize the video meeting.");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("saveJoinDefaults")?.addEventListener("click", saveJoinDefaults);
    $("openModerationButton")?.addEventListener("click", () => {
      const panel = $("participantsPanel");
      if (panel) { panel.classList.remove("hidden"); $("participantCounter")?.setAttribute("aria-expanded", "true"); renderParticipants(); }
    });
    $("microphoneButton")?.addEventListener("click", toggleMicrophone);
    $("liveChatSend")?.addEventListener("click", sendChat);
    $("liveChatInput")?.addEventListener("keydown", (e)=>{if(e.key==="Enter"){e.preventDefault();sendChat();}});
    $("raiseHandButton")?.addEventListener("click", toggleHand);
    $("toolbarRaiseHandButton")?.addEventListener("click", toggleHand);
    document.querySelectorAll("[data-reaction]").forEach((b)=>b.addEventListener("click",()=>sendReaction(b.dataset.reaction)));
    $("participantCounter")?.addEventListener("click", () => {
      const panel=$("participantsPanel"); if(!panel)return;
      const opening=panel.classList.contains("hidden"); panel.classList.toggle("hidden",!opening);
      $("participantCounter").setAttribute("aria-expanded",String(opening)); renderParticipants();
    });
    $("closeParticipantsButton")?.addEventListener("click",()=>{ $("participantsPanel")?.classList.add("hidden"); $("participantCounter")?.setAttribute("aria-expanded","false"); });
    // Keep desktop meeting actions in the same compact toolbar row.
    const controls = $("meetingControls");
    const reactionToggle = $("toggleReactionsButton");
    const chatToggle = $("toggleChatButton");
    if (controls && reactionToggle && chatToggle && window.matchMedia("(min-width: 701px)").matches) {
      controls.appendChild(reactionToggle);
      controls.appendChild(chatToggle);
    }
    $("mobileMoreButton")?.addEventListener("click", () => {
      const menu = $("mobileMoreMenu");
      if (!menu) return;
      const opening = menu.classList.contains("hidden");
      menu.classList.toggle("hidden", !opening);
      $("mobileMoreButton").setAttribute("aria-expanded", String(opening));
    });
    $("mobileReactionsOption")?.addEventListener("click", () => {
      $("mobileMoreMenu")?.classList.add("hidden");
      $("mobileMoreButton")?.setAttribute("aria-expanded", "false");
      $("reactionMenu")?.classList.toggle("hidden");
    });
    $("mobileChatOption")?.addEventListener("click", () => {
      $("mobileMoreMenu")?.classList.add("hidden");
      $("mobileMoreButton")?.setAttribute("aria-expanded", "false");
      const panel=$("liveSessionTools"); panel?.classList.toggle("hidden");
      if(!panel?.classList.contains("hidden")) setTimeout(()=>$("liveChatInput")?.focus(),50);
    });
    $("mobileParticipantsOption")?.addEventListener("click", () => {
      $("mobileMoreMenu")?.classList.add("hidden");
      $("mobileMoreButton")?.setAttribute("aria-expanded", "false");
      $("participantCounter")?.click();
    });
    $("mobileScreenShareOption")?.addEventListener("click", () => {
      $("mobileMoreMenu")?.classList.add("hidden");
      $("mobileMoreButton")?.setAttribute("aria-expanded", "false");
      $("screenShareButton")?.click();
    });
    $("toggleReactionsButton")?.addEventListener("click",()=>$("reactionMenu")?.classList.toggle("hidden"));
    $("toggleChatButton")?.addEventListener("click",()=>{ const panel=$("liveSessionTools"); panel?.classList.toggle("hidden"); if(!panel?.classList.contains("hidden")) setTimeout(()=>$("liveChatInput")?.focus(),50); });
    $("cameraButton")?.addEventListener("click", toggleCamera);
    $("switchCameraButton")?.addEventListener("click", switchCamera);
    $("screenShareButton")?.addEventListener("click", toggleScreenShare);
    $("leaveButton")?.addEventListener("click", () => leaveMeeting(true));
    $("retryButton")?.addEventListener("click", () => window.location.reload());
    $("hostEndButton")?.addEventListener("click", endMeetingForEveryone);
    $("leaveMeetingButton")?.addEventListener("click", () => leaveMeeting(true));
    $("hostExtendButton")?.addEventListener("click", () => { $("meetingEndDialog")?.classList.remove("hidden"); $("extendMeetingConfirm")?.focus(); });
    $("openExtendButton")?.addEventListener("click", () => $("meetingEndDialog")?.classList.remove("hidden"));
    $("extendMeetingConfirm")?.addEventListener("click", extendMeeting);
    $("meetingContinueUntilEnd")?.addEventListener("click", () => $("meetingEndDialog")?.classList.add("hidden"));
    $("unpinShareButton")?.addEventListener("click", () => { manuallyPinnedIdentity = null; refreshScreenShareStage(); renderParticipants(); });
    $("stopStudentShareButton")?.addEventListener("click", () => stopStudentShare(pinnedScreenShare));
    updateControls();
    initializeMeeting();
  });

  window.addEventListener("beforeunload", () => {
    intentionalLeave = true;
    if (lifecyclePoll) clearInterval(lifecyclePoll);
    if (countdownTick) clearInterval(countdownTick);
    lifecycleSocket?.disconnect();
    if (room) room.disconnect().catch(() => {});
  });

  window.CAPSUMeeting = {
    getMeeting: () => meeting,
    getRoom: () => roomCode,
    getLiveKitRoom: () => room,
    leave: () => leaveMeeting(false)
  };
})();
