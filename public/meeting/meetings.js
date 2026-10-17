"use strict";

/*
=========================================================
CAPSU CONNECT
VIDEO MEETING CLIENT
=========================================================

URL:

    /meeting/:ROOM_CODE

Example:

    http://10.36.246.85:3000/meeting/Z59A2WF4


BACKEND:

    GET /api/meetings/room/:roomCode

SOCKET:

    Socket.IO

WEBRTC:

    Mesh WebRTC

IMPORTANT:

This client does NOT hardcode the server IP.

It automatically uses:

    window.location.origin

Therefore it works with:

    localhost
    127.0.0.1
    192.168.x.x
    10.x.x.x
    hostname.local

=========================================================
*/


/*
=========================================================
GLOBAL STATE
=========================================================
*/

let socket = null;

let currentMeeting = null;

let currentRoomCode = "";

let currentUser = null;

let localStream = null;

let screenStream = null;

let isScreenSharing = false;

let audioEnabled = true;

let videoEnabled = true;

let participants = new Map();

let peerConnections = new Map();

// ICE candidates can arrive before the matching peer has a remote description.
// Queue them instead of dropping them, or negotiation can stall on some networks.
let pendingIceCandidates = new Map();
let peerRetryTimers = new Map();
let peerRetryCounts = new Map();

let initialized = false;

let reconnectTimer = null;


/*
=========================================================
CONFIGURATION
=========================================================
*/

// Optional TURN configuration. Define window.CAPSU_TURN_CONFIG in a script loaded
// BEFORE meetings.js. Never put a permanent provider API secret in frontend code.
// Example shape is documented in TURN-CONFIG-README.txt.
const CAPSU_TURN_CONFIG = window.CAPSU_TURN_CONFIG || {};

const CAPSU_ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    ...(Array.isArray(CAPSU_TURN_CONFIG.iceServers)
        ? CAPSU_TURN_CONFIG.iceServers
        : (CAPSU_TURN_CONFIG.urls
            ? [{
                urls: CAPSU_TURN_CONFIG.urls,
                ...(CAPSU_TURN_CONFIG.username ? { username: CAPSU_TURN_CONFIG.username } : {}),
                ...(CAPSU_TURN_CONFIG.credential ? { credential: CAPSU_TURN_CONFIG.credential } : {})
            }]
            : []))
];

const MEETING_CONFIG = {
    apiBase: "https://capsuconnect-api.onrender.com/api",
    socketPath: "/socket.io",
    iceServers: CAPSU_ICE_SERVERS,
    rtcConfiguration: {
        iceServers: CAPSU_ICE_SERVERS,
        bundlePolicy: "max-bundle",
        rtcpMuxPolicy: "require"
    }
};


/*
=========================================================
UTILITY
=========================================================
*/

function $(id) {

    return document.getElementById(id);

}


function escapeHtml(value) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


function getFullName(user) {

    if (!user) {

        return "User";

    }


    const first =
        String(
            user.first_name ||
            user.firstName ||
            ""
        ).trim();


    const last =
        String(
            user.last_name ||
            user.lastName ||
            ""
        ).trim();


    const full =
        `${first} ${last}`
            .trim();


    if (full) {

        return full;

    }


    return (
        user.name ||
        user.full_name ||
        user.fullName ||
        user.username ||
        user.email ||
        "User"
    );

}


/*
=========================================================
AUTHENTICATION
=========================================================
*/

function getToken() {

    const token =
        localStorage.getItem(
            "capsuToken"
        ) ||
        localStorage.getItem(
            "token"
        ) ||
        sessionStorage.getItem(
            "capsuToken"
        ) ||
        sessionStorage.getItem(
            "token"
        ) ||
        "";


    return String(
        token
    ).trim();

}


function getStoredUser() {

    const possibleValues = [

        localStorage.getItem(
            "capsuUser"
        ),

        localStorage.getItem(
            "user"
        ),

        sessionStorage.getItem(
            "capsuUser"
        ),

        sessionStorage.getItem(
            "user"
        )

    ];


    for (
        const value of possibleValues
    ) {

        if (!value) {

            continue;

        }


        try {

            const user =
                JSON.parse(
                    value
                );


            if (user) {

                return user;

            }

        } catch {

            /*
            Ignore malformed storage.
            */

        }

    }


    return null;

}


currentUser =
    getStoredUser();


/*
=========================================================
MEETING ROOM CODE
=========================================================
*/

function getMeetingRoomCode() {

    const pathname =
        window.location.pathname;


    const parts =
        pathname
            .split("/")
            .filter(
                Boolean
            );


    const meetingIndex =
        parts.findIndex(
            part =>
                part.toLowerCase() ===
                "meeting"
        );


    if (
        meetingIndex === -1
    ) {

        return "";

    }


    const code =
        parts[
            meetingIndex + 1
        ];


    if (!code) {

        return "";

    }


    return decodeURIComponent(
        code
    )
        .trim()
        .toUpperCase();

}


window.getMeetingRoomCode =
    getMeetingRoomCode;


/*
=========================================================
API
=========================================================
*/

async function api(
    endpoint,
    options = {}
) {

    const token =
        getToken();


    if (!token) {

        throw new Error(
            "Authentication token missing. Please login again."
        );

    }


    let url =
        String(
            endpoint || ""
        );


    if (
        !url.startsWith("/")
    ) {

        url =
            "/" + url;

    }


    if (url === "/api") {
        url = "/";
    } else if (url.startsWith("/api/")) {
        url = url.substring(4);
    }

    url = `${MEETING_CONFIG.apiBase}${url}`;

    const headers = {

        Accept:
            "application/json",

        ...(options.headers || {}),

        Authorization:
            `Bearer ${token}`

    };


    if (
        options.body &&
        !(options.body instanceof FormData) &&
        !headers["Content-Type"]
    ) {

        headers[
            "Content-Type"
        ] =
            "application/json";

    }


    console.log(
        "=========================================="
    );

    console.log(
        "CAPSU MEETING API"
    );

    console.log(
        "METHOD:",
        options.method || "GET"
    );

    console.log(
        "URL:",
        url
    );

    console.log(
        "=========================================="
    );


    let response;


    try {

        response =
            await fetch(
                url,
                {
                    ...options,
                    headers
                }
            );

    } catch (error) {

        console.error(
            "MEETING NETWORK ERROR:",
            error
        );

        throw new Error(
            "Cannot connect to CAPSU Connect server."
        );

    }


    console.log(
        "HTTP STATUS:",
        response.status
    );


    console.log(
        "CONTENT TYPE:",
        response.headers.get(
            "content-type"
        )
    );


    const text =
        await response.text();


    console.log(
        "RAW SERVER RESPONSE:",
        text
    );


    let data = {};


    if (text) {

        try {

            data =
                JSON.parse(
                    text
                );

        } catch {

            if (
                text
                    .trim()
                    .startsWith("<")
            ) {

                throw new Error(
                    `Server returned HTML instead of JSON. HTTP ${response.status}. URL: ${url}`
                );

            }


            throw new Error(
                `Invalid server response. HTTP ${response.status}.`
            );

        }

    }


    if (
        response.status === 401
    ) {

        throw new Error(
            data?.message ||
            "Authentication failed."
        );

    }


    if (
        !response.ok
    ) {

        throw new Error(
            data?.message ||
            data?.error ||
            `API request failed: HTTP ${response.status}`
        );

    }


    return data;

}


window.meetingApi =
    api;


/*
=========================================================
ERROR UI
=========================================================
*/

function showMeetingError(
    message
) {

    console.error(
        "================================================="
    );

    console.error(
        "MEETING ERROR"
    );

    console.error(
        message
    );

    console.error(
        "================================================="
    );


    const errorElement =
        $("meetingError");


    if (errorElement) {

        errorElement.textContent =
            message;

        errorElement.style.display =
            "block";

    }


    const loading =
        $("meetingLoading");


    if (loading) {

        loading.style.display =
            "none";

    }

}


window.showMeetingError =
    showMeetingError;


/*
=========================================================
LOADING UI
=========================================================
*/

function showLoading() {

    const loading =
        $("meetingLoading");


    if (loading) {

        loading.style.display =
            "flex";

    }


    const error =
        $("meetingError");


    if (error) {

        error.style.display =
            "none";

    }

}


function hideLoading() {

    const loading =
        $("meetingLoading");


    if (loading) {

        loading.style.display =
            "none";

    }

}


/*
=========================================================
MEETING UI
=========================================================
*/

function setMeetingTitle(
    value
) {

    const elements = [

        $("meetingTitle"),

        $("roomTitle"),

        $("meetingName")

    ];


    elements.forEach(
        element => {

            if (element) {

                element.textContent =
                    value ||
                    "CAPSU Meeting";

            }

        }
    );

}


function setMeetingRoom(
    value
) {

    const elements = [

        $("meetingRoom"),

        $("roomCode"),

        $("roomId")

    ];


    elements.forEach(
        element => {

            if (element) {

                element.textContent =
                    value || "-";

            }

        }
    );

}


/*
=========================================================
LOAD MEETING
=========================================================
*/

async function loadMeeting() {

    currentRoomCode =
        getMeetingRoomCode();


    console.log(
        "=========================================="
    );

    console.log(
        "LOADING MEETING"
    );

    console.log(
        "URL:",
        window.location.href
    );

    console.log(
        "ROOM CODE:",
        currentRoomCode
    );

    console.log(
        "=========================================="
    );


    if (!currentRoomCode) {

        throw new Error(
            "Invalid meeting room code."
        );

    }


    const response =
        await api(
            `/meetings/room/${encodeURIComponent(
                currentRoomCode
            )}`
        );


    console.log(
        "MEETING RESPONSE:",
        response
    );


    if (
        !response ||
        response.success !== true
    ) {

        throw new Error(
            response?.message ||
            "Unable to load meeting."
        );

    }


    if (!response.meeting) {

        throw new Error(
            "Meeting information was not returned by the server."
        );

    }


    currentMeeting =
        response.meeting;


    window.currentMeeting =
        currentMeeting;


    console.log(
        "CURRENT MEETING:",
        currentMeeting
    );


    setMeetingTitle(
        currentMeeting.title
    );


    setMeetingRoom(
        currentMeeting.room_id ||
        currentRoomCode
    );


    const description =
        $("meetingDescription");


    if (description) {

        description.textContent =
            currentMeeting.description ||
            "";

    }


    const host =
        $("meetingHost");


    if (host) {

        host.textContent =
            currentMeeting.host ||
            currentMeeting.host_username ||
            "Unknown";

    }


    const status =
        String(
            currentMeeting.status ||
            "pending"
        )
            .toLowerCase();


    console.log(
        "MEETING STATUS:",
        status
    );


    if (
        status === "cancelled"
    ) {

        throw new Error(
            "This meeting has been cancelled."
        );

    }


    if (
        status === "completed"
    ) {

        throw new Error(
            "This meeting has already ended."
        );

    }


  hideLoading();


/*
=========================================================
SHOW MEETING SCREEN
=========================================================
*/

const meetingScreen =
    $("meetingScreen");


if (meetingScreen) {

    meetingScreen.classList.remove(
        "hidden"
    );

}


/*
=========================================================
UPDATE MEETING INFO
=========================================================
*/

const meetingStatus =
    $("meetingStatus");


if (meetingStatus) {

    meetingStatus.textContent =
        currentMeeting.status ||
        "pending";

}


const roomName =
    $("roomName");


if (roomName) {

    roomName.textContent =
        currentMeeting.room_id ||
        currentRoomCode ||
        "-";

}


const meetingInfo =
    $("meetingInfo");


if (meetingInfo) {

    meetingInfo.classList.remove(
        "hidden"
    );

}


return currentMeeting;
}


window.loadMeeting =
    loadMeeting;


/*
=========================================================
LOCAL VIDEO
=========================================================
*/

function getLocalVideoElement() {

    return (
        $("localVideo") ||
        $("local-video")
    );

}


function attachLocalStream(
    stream
) {

    const video =
        getLocalVideoElement();


    if (!video) {

        console.warn(
            "Local video element not found."
        );

        return;

    }


    video.srcObject =
        stream;


    video.muted =
        true;


    video.autoplay =
        true;


    video.playsInline =
        true;


    video.setAttribute(
        "playsinline",
        ""
    );


    video.play()
        .catch(
            error => {

                console.warn(
                    "Local video autoplay blocked:",
                    error
                );

            }
        );

}


/*
=========================================================
GET CAMERA + MICROPHONE
=========================================================
*/

async function startLocalMedia() {

    console.log(
        "Starting camera and microphone..."
    );


    if (
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
) {
    if (window.isSecureContext === false) {
        throw new Error(
            "Camera and microphone are blocked because this LAN address is not a secure browser context. Open the server using HTTPS or configure this LAN origin as a secure origin in Chrome."
        );
    }

    throw new Error(
        "Camera and microphone APIs are unavailable in this browser."
    );
}


    try {

        localStream =
            await navigator.mediaDevices.getUserMedia({

                audio: {

                    echoCancellation:
                        true,

                    noiseSuppression:
                        true,

                    autoGainControl:
                        true

                },

                video: {

                    width: {

                        ideal:
                            1280

                    },

                    height: {

                        ideal:
                            720

                    },

                    frameRate: {

                        ideal:
                            30,

                        max:
                            30

                    }

                }

            });


    } catch (error) {

        console.error(
            "getUserMedia error:",
            error
        );


        if (
            error.name ===
            "NotAllowedError"
        ) {

            throw new Error(
                "Camera/microphone permission was denied. Allow camera and microphone access in your browser."
            );

        }


        if (
            error.name ===
            "NotFoundError"
        ) {

            throw new Error(
                "No camera or microphone was found."
            );

        }


        if (
            error.name ===
            "NotReadableError"
        ) {

            throw new Error(
                "Camera or microphone is already being used by another application."
            );

        }


        if (
            error.name ===
            "SecurityError"
        ) {

            throw new Error(
                "The browser blocked camera/microphone access because this page is not considered a secure origin."
            );

        }


        throw error;

    }


    audioEnabled =
        localStream
            .getAudioTracks()
            .some(
                track =>
                    track.enabled
            );


    videoEnabled =
        localStream
            .getVideoTracks()
            .some(
                track =>
                    track.enabled
            );


    attachLocalStream(
        localStream
    );


    updateLocalMediaButtons();


    console.log(
        "Local media started."
    );


    console.log(
        "Audio tracks:",
        localStream.getAudioTracks().length
    );


    console.log(
        "Video tracks:",
        localStream.getVideoTracks().length
    );


    return localStream;

}


window.startLocalMedia =
    startLocalMedia;


/*
=========================================================
SOCKET.IO
=========================================================
*/

function connectSocket() {

    if (socket) {

        return socket;

    }


    if (
        typeof io !==
        "function"
    ) {

        throw new Error(
            "Socket.IO client library is not loaded."
        );

    }


    const token =
        getToken();


    if (!token) {

        throw new Error(
            "Authentication token missing."
        );

    }


    const origin =
        new URL(MEETING_CONFIG.apiBase).origin;


    console.log(
        "Connecting meeting socket:",
        origin
    );

    console.info(
        "WebRTC ICE servers configured:",
        MEETING_CONFIG.rtcConfiguration.iceServers.map(server => ({
            urls: server.urls,
            hasUsername: Boolean(server.username),
            hasCredential: Boolean(server.credential)
        }))
    );


    socket =
        io(
            origin,
            {

                path:
                    MEETING_CONFIG.socketPath,

                transports: [

                    "websocket",

                    "polling"

                ],

                auth: {

                    token

                },

                query: {

                    token

                },

                reconnection:
                    true,

                reconnectionAttempts:
                    Infinity,

                reconnectionDelay:
                    1000,

                reconnectionDelayMax:
                    5000

            }
        );


    setupSocketEvents();


    return socket;

}


window.connectMeetingSocket =
    connectSocket;


/*
=========================================================
SOCKET EVENTS
=========================================================
*/

function setupSocketEvents() {

    if (!socket) {

        return;

    }


    socket.on(
        "connect",
        () => {

            console.log(
                "Meeting socket connected:",
                socket.id
            );


            updateConnectionStatus(
                "Connected"
            );


            joinSocketRoom();

        }
    );


    socket.on(
        "disconnect",
        reason => {

            console.warn(
                "Meeting socket disconnected:",
                reason
            );


            updateConnectionStatus(
                "Disconnected"
            );

        }
    );


    socket.on(
        "connect_error",
        error => {

            console.error(
                "Meeting socket connection error:",
                error
            );


            updateConnectionStatus(
                "Connection error"
            );

        }
    );


    socket.on(
        "reconnect",
        attempt => {

            console.log(
                "Meeting socket reconnected:",
                attempt
            );


            joinSocketRoom();

        }
    );


    /*
    -----------------------------------------------------
    ROOM PARTICIPANTS
    -----------------------------------------------------
    */

    // The server sends the room's initial state in meeting:joined.
    // Register existing peers as well as later meeting:user-joined events.
    socket.on(
        "meeting:joined",
        payload => {
            console.log("Joined meeting room:", payload);

            const list = Array.isArray(payload?.participants)
                ? payload.participants
                : [];

            list.forEach(participant => {
                if (participant?.socketId && participant.socketId !== socket.id) {
                    participants.set(participant.socketId, participant);
                }
            });

            if (payload?.participant?.socketId) {
                participants.set(payload.participant.socketId, payload.participant);
            }

            updateParticipantCount();
        }
    );


    socket.on(
        "meeting:participants",
        participantsList => {
            console.log("Current participants:", participantsList);

            if (Array.isArray(participantsList)) {
                participantsList.forEach(participant => {
                    const key = participant?.socketId || participant?.id;
                    if (key) participants.set(key, participant);
                });
            }

            updateParticipantCount();
        }
    );


    socket.on("meeting:participant-count", payload => {
        const count = Number(payload?.count);
        if (!Number.isFinite(count)) return;

        ["participantCount", "participantsCount", "meetingParticipantCount"].forEach(id => {
            const element = $(id);
            if (element) element.textContent = String(count);
        });
    });


    /*
    -----------------------------------------------------
    USER JOINED
    -----------------------------------------------------
    */

    socket.on(
        "meeting:user-joined",
        async participant => {

            console.log(
                "Participant joined:",
                participant
            );


            if (
                !participant ||
                !participant.socketId
            ) {

                return;

            }


            participants.set(
                participant.socketId,
                participant
            );


            updateParticipantCount();


            /*
            -------------------------------------------------
            Existing users create offer to new user.
            -------------------------------------------------
            */

            if (
                participant.socketId !==
                socket.id
            ) {

                try {

                    await createOfferForPeer(
                        participant.socketId
                    );

                } catch (error) {

                    console.error(
                        "Unable to create offer:",
                        error
                    );

                }

            }

        }
    );


    /*
    -----------------------------------------------------
    USER LEFT
    -----------------------------------------------------
    */

    socket.on(
        "meeting:user-left",
        payload => {
            // The backend sends an object containing socketId, not a bare string.
            const socketId = typeof payload === "string"
                ? payload
                : payload?.socketId;

            console.log("Participant left:", socketId || payload);
            if (!socketId) return;

            removePeer(socketId);
            participants.delete(socketId);
            updateParticipantCount();
        }
    );


    /*
    -----------------------------------------------------
    WEBRTC OFFER
    -----------------------------------------------------
    */

    socket.on(
        "meeting:offer",
        async payload => {

            console.log(
                "Received WebRTC offer:",
                payload?.from
            );


            if (
                !payload ||
                !payload.from ||
                !payload.offer
            ) {

                return;

            }


            try {

                await handleOffer(
                    payload.from,
                    payload.offer
                );

            } catch (error) {

                console.error(
                    "Offer handling failed:",
                    error
                );

            }

        }
    );


    /*
    -----------------------------------------------------
    WEBRTC ANSWER
    -----------------------------------------------------
    */

    socket.on(
        "meeting:answer",
        async payload => {

            console.log(
                "Received WebRTC answer:",
                payload?.from
            );


            if (
                !payload ||
                !payload.from ||
                !payload.answer
            ) {

                return;

            }


            try {

                await handleAnswer(
                    payload.from,
                    payload.answer
                );

            } catch (error) {

                console.error(
                    "Answer handling failed:",
                    error
                );

            }

        }
    );


    /*
    -----------------------------------------------------
    ICE CANDIDATE
    -----------------------------------------------------
    */

    socket.on(
        "meeting:ice-candidate",
        async payload => {

            if (
                !payload ||
                !payload.from ||
                !payload.candidate
            ) {

                return;

            }


            try {

                const peer = peerConnections.get(payload.from);
                const candidate = new RTCIceCandidate(payload.candidate);

                // Candidates may beat the offer/answer over Socket.IO. Preserve them
                // until a peer exists and setRemoteDescription() has completed.
                if (!peer || !peer.remoteDescription) {
                    const queue = pendingIceCandidates.get(payload.from) || [];
                    queue.push(payload.candidate);
                    pendingIceCandidates.set(payload.from, queue);
                    return;
                }

                await peer.addIceCandidate(candidate);

            } catch (error) {

                console.error(
                    "Unable to add ICE candidate:",
                    error
                );

            }

        }
    );


    /*
    -----------------------------------------------------
    SCREEN SHARE
    -----------------------------------------------------
    */

    socket.on(
        "meeting:screen-share",
        payload => {

            console.log(
                "Screen share event:",
                payload
            );

        }
    );


    /*
    -----------------------------------------------------
    CHAT / OPTIONAL
    -----------------------------------------------------
    */

    socket.on(
        "meeting:error",
        payload => {

            console.error(
                "Meeting socket error:",
                payload
            );


            if (
                payload?.message
            ) {

                showMeetingError(
                    payload.message
                );

            }

        }
    );

}


/*
=========================================================
JOIN SOCKET ROOM
=========================================================
*/

function joinSocketRoom() {

    if (
        !socket ||
        !socket.connected
    ) {

        return;

    }


    if (!currentRoomCode) {

        return;

    }


    console.log(
        "Joining meeting room:",
        currentRoomCode
    );


    socket.emit(
        "meeting:join",
        {

            roomId:
                currentRoomCode,

            roomCode:
                currentRoomCode,

            meetingId:
                currentMeeting?.id,

            userId:
                currentUser?.id,

            user: {

                id:
                    currentUser?.id,

                username:
                    currentUser?.username,

                email:
                    currentUser?.email,

                first_name:
                    currentUser?.first_name,

                last_name:
                    currentUser?.last_name,

                role:
                    currentUser?.role

            }

        }
    );

}


/*
=========================================================
WEBRTC PEER CONNECTION
=========================================================
*/

function createPeerConnection(
    peerId
) {

    if (
        peerConnections.has(
            peerId
        )
    ) {

        return peerConnections.get(
            peerId
        );

    }


    console.log(
        "Creating peer connection:",
        peerId
    );


    const peer =
        new RTCPeerConnection(
            MEETING_CONFIG.rtcConfiguration
        );


    /*
    -----------------------------------------------------
    LOCAL TRACKS
    -----------------------------------------------------
    */

    if (localStream) {

        localStream
            .getTracks()
            .forEach(
                track => {

                    try {

                        peer.addTrack(
                            track,
                            localStream
                        );

                    } catch (error) {

                        console.error(
                            "Unable to add local track:",
                            error
                        );

                    }

                }
            );

    }


    /*
    -----------------------------------------------------
    REMOTE TRACK
    -----------------------------------------------------
    */

    peer.ontrack =
        event => {

            console.log(
                "Remote track received:",
                peerId,
                event.streams
            );


            let stream =
                event.streams?.[0];


            if (!stream) {

                stream =
                    new MediaStream();

                stream.addTrack(
                    event.track
                );

            }


            attachRemoteStream(
                peerId,
                stream
            );

        };


    /*
    -----------------------------------------------------
    ICE
    -----------------------------------------------------
    */

    peer.onicecandidate =
        event => {

            if (
                !event.candidate
            ) {

                return;

            }


            if (
                !socket ||
                !socket.connected
            ) {

                return;

            }


            socket.emit(
                "meeting:ice-candidate",
                {

                    roomId:
                        currentRoomCode,

                    to:
                        peerId,

                    candidate:
                        event.candidate

                }
            );

        };


    /*
    -----------------------------------------------------
    CONNECTION STATE
    -----------------------------------------------------
    */

    peer.onconnectionstatechange =
        () => {

            console.log(
                "Peer state:",
                peerId,
                peer.connectionState
            );


            if (
                peer.connectionState ===
                "connected"
            ) {
                peerRetryCounts.delete(peerId);
                const retryTimer = peerRetryTimers.get(peerId);
                if (retryTimer) clearTimeout(retryTimer);
                peerRetryTimers.delete(peerId);

                updatePeerStatus(
                    peerId,
                    "Connected"
                );

            }


            if (
                peer.connectionState ===
                "failed"
            ) {

                console.warn(
                    "Peer connection failed:",
                    peerId
                );


                // Retry a failed peer a limited number of times. Unlimited immediate
                // recreation can create a permanent reconnect loop when TURN/network
                // configuration is incorrect.
                if (!peerRetryTimers.has(peerId)) {
                    const attempts = peerRetryCounts.get(peerId) || 0;

                    if (attempts < 2) {
                        peerRetryCounts.set(peerId, attempts + 1);

                        const timer = setTimeout(() => {
                            peerRetryTimers.delete(peerId);
                            if (peerConnections.get(peerId) === peer) {
                                recreatePeer(peerId);
                            }
                        }, 3000 * (attempts + 1));

                        peerRetryTimers.set(peerId, timer);
                    } else {
                        console.error(
                            "Peer retry limit reached. Check TURN credentials, network/firewall, and ICE logs:",
                            peerId
                        );
                        updatePeerStatus(peerId, "Connection failed");
                    }
                }

            }


            if (
                peer.connectionState ===
                "closed"
            ) {

                removePeer(
                    peerId
                );

            }

        };


    /*
    -----------------------------------------------------
    ICE CONNECTION STATE
    -----------------------------------------------------
    */

    peer.oniceconnectionstatechange =
        () => {

            console.log(
                "ICE state:",
                peerId,
                peer.iceConnectionState
            );

        };


    peerConnections.set(
        peerId,
        peer
    );


    return peer;

}


function recreatePeer(
    peerId
) {

    removePeer(
        peerId
    );


    createOfferForPeer(
        peerId
    )
        .catch(
            error => {

                console.error(
                    "Peer recreation failed:",
                    error
                );

            }
        );

}


/*
=========================================================
CREATE OFFER
=========================================================
*/

async function createOfferForPeer(
    peerId
) {

    if (
        !peerId ||
        peerId === socket?.id
    ) {

        return;

    }


    const peer =
        createPeerConnection(
            peerId
        );


    const offer =
        await peer.createOffer({

            offerToReceiveAudio:
                true,

            offerToReceiveVideo:
                true

        });


    await peer.setLocalDescription(
        offer
    );


    socket.emit(
        "meeting:offer",
        {

            roomId:
                currentRoomCode,

            to:
                peerId,

            offer:
                peer.localDescription

        }
    );

}


async function flushPendingIceCandidates(peerId, peer) {
    const queued = pendingIceCandidates.get(peerId) || [];
    if (!peer || !peer.remoteDescription || queued.length === 0) return;

    pendingIceCandidates.delete(peerId);
    for (const candidate of queued) {
        try {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
            console.warn("Queued ICE candidate could not be added:", peerId, error);
        }
    }
}


/*
=========================================================
HANDLE OFFER
=========================================================
*/

async function handleOffer(
    peerId,
    offer
) {

    const peer =
        createPeerConnection(
            peerId
        );


    await peer.setRemoteDescription(
        new RTCSessionDescription(
            offer
        )
    );
    await flushPendingIceCandidates(peerId, peer);


    const answer =
        await peer.createAnswer();


    await peer.setLocalDescription(
        answer
    );


    socket.emit(
        "meeting:answer",
        {

            roomId:
                currentRoomCode,

            to:
                peerId,

            answer:
                peer.localDescription

        }
    );

}


/*
=========================================================
HANDLE ANSWER
=========================================================
*/

async function handleAnswer(
    peerId,
    answer
) {

    const peer =
        peerConnections.get(
            peerId
        );


    if (!peer) {

        console.warn(
            "No peer connection for answer:",
            peerId
        );

        return;

    }


    await peer.setRemoteDescription(
        new RTCSessionDescription(
            answer
        )
    );

    // ICE candidates may arrive before the answer is applied.
    await flushPendingIceCandidates(peerId, peer);

}


/*
=========================================================
REMOTE VIDEO CONTAINER
=========================================================
*/

function getRemoteVideosContainer() {

    return (
        $("remoteVideos") ||
        $("remoteVideoGrid") ||
        $("videoGrid") ||
        $("participantsGrid")
    );

}


/*
=========================================================
CREATE REMOTE VIDEO
=========================================================
*/

function attachRemoteStream(
    peerId,
    stream
) {

    console.log(
        "Attaching remote stream:",
        peerId
    );


    const container =
        getRemoteVideosContainer();


    if (!container) {

        console.error(
            "Remote video container not found."
        );

        return;

    }


    let wrapper =
        document.getElementById(
            `remote-${peerId}`
        );


    let video;


    if (!wrapper) {

        wrapper =
            document.createElement(
                "div"
            );


        wrapper.id =
            `remote-${peerId}`;


        wrapper.className =
            "remote-video-container";


        wrapper.style.position =
            "relative";


        wrapper.style.background =
            "#111";


        wrapper.style.borderRadius =
            "12px";


        wrapper.style.overflow =
            "hidden";


        wrapper.style.minHeight =
            "220px";


        wrapper.style.display =
            "flex";


        wrapper.style.alignItems =
            "center";


        wrapper.style.justifyContent =
            "center";


        video =
            document.createElement(
                "video"
            );


        video.id =
            `remote-video-${peerId}`;


        video.autoplay =
            true;


        video.playsInline =
            true;


        video.setAttribute(
            "playsinline",
            ""
        );


        video.style.width =
            "100%";


        video.style.height =
            "100%";


        video.style.objectFit =
            "cover";


        wrapper.appendChild(
            video
        );


        const label =
            document.createElement(
                "div"
            );


        label.id =
            `remote-label-${peerId}`;


        label.style.position =
            "absolute";


        label.style.left =
            "10px";


        label.style.bottom =
            "10px";


        label.style.padding =
            "5px 9px";


        label.style.background =
            "rgba(0,0,0,.6)";


        label.style.color =
            "#fff";


        label.style.borderRadius =
            "6px";


        label.style.fontSize =
            "13px";


        label.textContent =
            getParticipantName(
                peerId
            );


        wrapper.appendChild(
            label
        );


        container.appendChild(
            wrapper
        );

    } else {

        video =
            wrapper.querySelector(
                "video"
            );

    }


    if (!video) {

        console.error(
            "Unable to create remote video element."
        );

        return;

    }


    video.srcObject =
        stream;


    video.autoplay =
        true;


    video.playsInline =
        true;


    video.muted =
        false;


    video.play()
        .catch(
            error => {

                console.warn(
                    "Remote video autoplay blocked:",
                    error
                );

            }
        );


    updateParticipantCount();

}


/*
=========================================================
PARTICIPANT NAME
=========================================================
*/

function getParticipantName(
    socketId
) {

    const participant =
        participants.get(
            socketId
        );


    if (!participant) {

        return "Participant";

    }


    return getFullName(
        participant
    );

}


/*
=========================================================
REMOVE PEER
=========================================================
*/

function removePeer(
    peerId
) {

    const peer =
        peerConnections.get(
            peerId
        );


    pendingIceCandidates.delete(peerId);

    const retryTimer = peerRetryTimers.get(peerId);
    if (retryTimer) clearTimeout(retryTimer);
    peerRetryTimers.delete(peerId);
    peerRetryCounts.delete(peerId);

    if (peer) {

        try {

            peer.close();

        } catch {

        }


        peerConnections.delete(
            peerId
        );

    }


    const wrapper =
        document.getElementById(
            `remote-${peerId}`
        );


    if (wrapper) {

        wrapper.remove();

    }


    updateParticipantCount();

}


/*
=========================================================
MEDIA CONTROLS
=========================================================
*/

function toggleMicrophone() {

    if (!localStream) {

        return;

    }


    const tracks =
        localStream.getAudioTracks();


    if (!tracks.length) {

        return;

    }


    audioEnabled =
        !audioEnabled;


    tracks.forEach(
        track => {

            track.enabled =
                audioEnabled;

        }
    );


    updateLocalMediaButtons();


    broadcastMediaState();

}


window.toggleMicrophone =
    toggleMicrophone;


function toggleCamera() {

    if (!localStream) {

        return;

    }


    const tracks =
        localStream.getVideoTracks();


    if (!tracks.length) {

        return;

    }


    videoEnabled =
        !videoEnabled;


    tracks.forEach(
        track => {

            track.enabled =
                videoEnabled;

        }
    );


    updateLocalMediaButtons();


    broadcastMediaState();

}


window.toggleCamera =
    toggleCamera;


function updateLocalMediaButtons() {

    const micButtons = [

        $("toggleMic"),

        $("muteButton"),

        $("microphoneButton")

    ];


    micButtons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.textContent =
                audioEnabled
                    ? "🎤"
                    : "🔇";


            button.title =
                audioEnabled
                    ? "Mute microphone"
                    : "Unmute microphone";


            button.classList.toggle(
                "off",
                !audioEnabled
            );

        }
    );


    const cameraButtons = [

        $("toggleCamera"),

        $("cameraButton"),

        $("videoButton")

    ];


    cameraButtons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.textContent =
                videoEnabled
                    ? "📹"
                    : "📷";


            button.title =
                videoEnabled
                    ? "Turn camera off"
                    : "Turn camera on";


            button.classList.toggle(
                "off",
                !videoEnabled
            );

        }
    );

}


/*
=========================================================
BROADCAST MEDIA STATE
=========================================================
*/

function broadcastMediaState() {

    if (
        !socket ||
        !socket.connected
    ) {

        return;

    }


    // The backend listens for meeting:state and expects mic/camera fields.
    socket.emit(
        "meeting:state",
        {
            mic: audioEnabled,
            camera: videoEnabled
        }
    );

}


/*
=========================================================
SCREEN SHARE
=========================================================
*/

async function toggleScreenShare() {

    if (
        isScreenSharing
    ) {

        await stopScreenShare();

        return;

    }


    await startScreenShare();

}


window.toggleScreenShare =
    toggleScreenShare;


async function startScreenShare() {

    if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getDisplayMedia
    ) {

        throw new Error(
            "Screen sharing is not supported by this browser."
        );

    }


    try {

        screenStream =
            await navigator.mediaDevices.getDisplayMedia({

                video: {

                    cursor:
                        "always"

                },

                audio:
                    false

            });


    } catch (error) {

        console.warn(
            "Screen sharing cancelled:",
            error
        );

        return;

    }


    const screenTrack =
        screenStream.getVideoTracks()[0];


    if (!screenTrack) {

        return;

    }


    isScreenSharing =
        true;


    /*
    -----------------------------------------------------
    Replace video sender for every peer.
    -----------------------------------------------------
    */

    for (
        const [
            peerId,
            peer
        ]
        of peerConnections
    ) {

        const sender =
            peer
                .getSenders()
                .find(
                    item =>
                        item.track &&
                        item.track.kind ===
                        "video"
                );


        if (sender) {

            try {

                await sender.replaceTrack(
                    screenTrack
                );

            } catch (error) {

                console.error(
                    "Unable to replace video track:",
                    peerId,
                    error
                );

            }

        }

    }


    /*
    -----------------------------------------------------
    Show local screen.
    -----------------------------------------------------
    */

    const video =
        getLocalVideoElement();


    if (video) {

        video.srcObject =
            screenStream;

    }


    screenTrack.onended =
        () => {

            stopScreenShare()
                .catch(
                    console.error
                );

        };


    updateScreenShareButton();


    if (
        socket &&
        socket.connected
    ) {

        socket.emit(
            "meeting:screen-share",
            {

                roomId:
                    currentRoomCode,

                active:
                    true

            }
        );

    }


    console.log(
        "Screen sharing started."
    );

}


async function stopScreenShare() {

    if (
        !isScreenSharing
    ) {

        return;

    }


    isScreenSharing =
        false;


    const cameraTrack =
        localStream
            ?.getVideoTracks()
            ?. [0];


    /*
    -----------------------------------------------------
    Restore camera to peers.
    -----------------------------------------------------
    */

    if (cameraTrack) {

        for (
            const [
                peerId,
                peer
            ]
            of peerConnections
        ) {

            const sender =
                peer
                    .getSenders()
                    .find(
                        item =>
                            item.track &&
                            item.track.kind ===
                            "video"
                    );


            if (sender) {

                try {

                    await sender.replaceTrack(
                        cameraTrack
                    );

                } catch (error) {

                    console.error(
                        "Unable to restore camera:",
                        peerId,
                        error
                    );

                }

            }

        }

    }


    if (screenStream) {

        screenStream
            .getTracks()
            .forEach(
                track => {

                    track.stop();

                }
            );

    }


    screenStream =
        null;


    attachLocalStream(
        localStream
    );


    updateScreenShareButton();


    if (
        socket &&
        socket.connected
    ) {

        socket.emit(
            "meeting:screen-share",
            {

                roomId:
                    currentRoomCode,

                active:
                    false

            }
        );

    }


    console.log(
        "Screen sharing stopped."
    );

}


/*
=========================================================
SCREEN SHARE BUTTON
=========================================================
*/

function updateScreenShareButton() {

    const buttons = [

        $("screenShareButton"),

        $("toggleScreenShare"),

        $("shareScreenButton")

    ];


    buttons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.textContent =
                isScreenSharing
                    ? "🛑 Stop Sharing"
                    : "🖥️ Share Screen";

        }
    );

}


/*
=========================================================
END LOCAL MEDIA
=========================================================
*/

function stopLocalMedia() {

    if (localStream) {

        localStream
            .getTracks()
            .forEach(
                track => {

                    track.stop();

                }
            );


        localStream =
            null;

    }


    if (screenStream) {

        screenStream
            .getTracks()
            .forEach(
                track => {

                    track.stop();

                }
            );


        screenStream =
            null;

    }


    isScreenSharing =
        false;

}


/*
=========================================================
LEAVE MEETING
=========================================================
*/

function leaveMeeting() {

    console.log(
        "Leaving meeting..."
    );


    if (
        socket &&
        socket.connected
    ) {

        socket.emit(
            "meeting:leave",
            {

                roomId:
                    currentRoomCode

            }
        );

    }


    for (
        const [
            peerId,
            peer
        ]
        of peerConnections
    ) {

        try {

            peer.close();

        } catch {

        }

    }


    peerConnections.clear();

    participants.clear();


    stopLocalMedia();


    if (socket) {

        socket.disconnect();

        socket =
            null;

    }


    window.location.href =
        "/dashboard.html";

}


window.leaveMeeting =
    leaveMeeting;


/*
=========================================================
BEFORE UNLOAD
=========================================================
*/

window.addEventListener(
    "beforeunload",
    () => {

        try {

            if (
                socket &&
                socket.connected
            ) {

                socket.emit(
                    "meeting:leave",
                    {

                        roomId:
                            currentRoomCode

                    }
                );

            }

        } catch {

        }


        stopLocalMedia();

    }
);


/*
=========================================================
CONNECTION STATUS
=========================================================
*/

function updateConnectionStatus(
    status
) {

    const elements = [

        $("connectionStatus"),

        $("meetingConnectionStatus"),

        $("socketStatus")

    ];


    elements.forEach(
        element => {

            if (!element) {

                return;

            }


            element.textContent =
                status;

            element.dataset.status =
                status
                    .toLowerCase()
                    .replace(
                        /\s+/g,
                        "-"
                    );

        }
    );

}


/*
=========================================================
PARTICIPANT COUNT
=========================================================
*/

function updateParticipantCount() {

    const remoteCount =
        document.querySelectorAll(
            ".remote-video-container"
        ).length;


    const total =
        remoteCount + 1;


    const elements = [

        $("participantCount"),

        $("participantsCount"),

        $("meetingParticipantCount")

    ];


    elements.forEach(
        element => {

            if (!element) {

                return;

            }


            element.textContent =
                total;

        }
    );

}


/*
=========================================================
PEER STATUS
=========================================================
*/

function updatePeerStatus(
    peerId,
    status
) {

    const wrapper =
        document.getElementById(
            `remote-${peerId}`
        );


    if (!wrapper) {

        return;

    }


    wrapper.dataset.status =
        status;

}


/*
=========================================================
BIND BUTTONS
=========================================================
*/

function setupControls() {

    const micButtons = [

        $("toggleMic"),

        $("muteButton"),

        $("microphoneButton")

    ];


    micButtons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.addEventListener(
                "click",
                toggleMicrophone
            );

        }
    );


    const cameraButtons = [

        $("toggleCamera"),

        $("cameraButton"),

        $("videoButton")

    ];


    cameraButtons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.addEventListener(
                "click",
                toggleCamera
            );

        }
    );


    const shareButtons = [

        $("screenShareButton"),

        $("toggleScreenShare"),

        $("shareScreenButton")

    ];


    shareButtons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.addEventListener(
                "click",
                () => {

                    toggleScreenShare()
                        .catch(
                            error => {

                                console.error(
                                    "Screen sharing error:",
                                    error
                                );

                                showMeetingError(
                                    error.message
                                );

                            }
                        );

                }
            );

        }
    );


    const leaveButtons = [

        $("leaveMeetingButton"),

        $("leaveButton"),

        $("endMeetingButton")

    ];


    leaveButtons.forEach(
        button => {

            if (!button) {

                return;

            }


            button.addEventListener(
                "click",
                leaveMeeting
            );

        }
    );


    updateLocalMediaButtons();

    updateScreenShareButton();

}


/*
=========================================================
FULL INITIALIZATION
=========================================================
*/

async function initializeMeeting() {

    if (initialized) {

        return;

    }


    initialized =
        true;


    try {

        showLoading();


        /*
        -------------------------------------------------
        1. AUTH
        -------------------------------------------------
        */

        const token =
            getToken();


        if (!token) {

            throw new Error(
                "Authentication token missing. Please login first."
            );

        }


        currentUser =
            getStoredUser();


        console.log(
            "Current user:",
            currentUser
        );


        /*
        -------------------------------------------------
        2. LOAD MEETING
        -------------------------------------------------
        */

        await loadMeeting();


        /*
        -------------------------------------------------
        3. CAMERA / MICROPHONE
        -------------------------------------------------
        */

        await startLocalMedia();


        /*
        -------------------------------------------------
        4. SOCKET
        -------------------------------------------------
        */

        connectSocket();


        /*
        -------------------------------------------------
        5. CONTROLS
        -------------------------------------------------
        */

        setupControls();


        updateParticipantCount();


        console.log(
            "=========================================="
        );

        console.log(
            "MEETING INITIALIZATION COMPLETE"
        );

        console.log(
            "ROOM:",
            currentRoomCode
        );

        console.log(
            "MEETING:",
            currentMeeting
        );

        console.log(
            "USER:",
            currentUser
        );

        console.log(
            "=========================================="
        );


    } catch (error) {

        console.error(
            "Meeting initialization error:",
            error
        );


        showMeetingError(
            error.message ||
            "Unable to initialize meeting."
        );


        initialized =
            false;

    }

}


window.initializeMeeting =
    initializeMeeting;


/*
=========================================================
DOM READY
=========================================================
*/

document.addEventListener(
    "DOMContentLoaded",
    () => {

        console.log(
            "=========================================="
        );

        console.log(
            "CAPSU CONNECT VIDEO MEETING"
        );

        console.log(
            "Meeting JS loaded."
        );

        console.log(
            "Origin:",
            window.location.origin
        );

        console.log(
            "URL:",
            window.location.href
        );

        console.log(
            "Room:",
            getMeetingRoomCode()
        );

        console.log(
            "=========================================="
        );


        initializeMeeting();

    }
);


/*
=========================================================
GLOBAL DEBUG
=========================================================
*/

window.CAPSUMeeting = {

    getMeeting:
        () =>
            currentMeeting,

    getRoom:
        () =>
            currentRoomCode,

    getUser:
        () =>
            currentUser,

    getSocket:
        () =>
            socket,

    getLocalStream:
        () =>
            localStream,

    getPeers:
        () =>
            peerConnections,

    getParticipants:
        () =>
            participants,

    reconnect:
        () => {

            if (socket) {

                socket.disconnect();

            }


            socket =
                null;


            connectSocket();

        }

};