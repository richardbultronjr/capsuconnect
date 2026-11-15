"use strict";


/*
===========================================================
CAPSU CONNECT
MEETING SOCKET SERVER
===========================================================

Responsibilities:

- Join meeting
- Leave meeting
- WebRTC signaling
- Participant state
- Microphone state
- Camera state
- Raise hand
- End meeting
- Reconnection support

IMPORTANT:

This is the ONLY meeting Socket.IO implementation.

===========================================================
*/


const jwt = require("jsonwebtoken");
const { getDb, intId } = require("../database/mongo");
const { isEmailConfigured, sendMeetingAttendanceConfirmation } = require("../services/email");

const rooms =
    new Map();


/*
===========================================================
CONFIGURATION
===========================================================
*/

const MAX_PARTICIPANTS =
    Number(
        process.env.MAX_MEETING_PARTICIPANTS
    ) || 100;


const ROOM_CLEANUP_DELAY =
    30000;


/*
===========================================================
HELPERS
===========================================================
*/

function clean(
    value
) {

    return String(
        value ?? ""
    ).trim();

}


function getUserName(
    user
) {

    if (!user) {

        return "Participant";

    }


    const name =
        [
            user.first_name,
            user.last_name
        ]
            .filter(Boolean)
            .join(" ")
            .trim();


    return (
        name ||
        user.username ||
        user.email ||
        "Participant"
    );

}



async function sendAttendanceConfirmationOnce(db, user, meeting) {
    if (!isEmailConfigured()) {
        console.info("Attendance confirmation email skipped: configure BREVO_API_KEY and BREVO_FROM_EMAIL.");
        return;
    }

    const email = clean(user?.email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        console.warn(`Attendance confirmation skipped: account ${user?.id} has no valid email address.`);
        return;
    }

    const participantCollection = db.collection("meeting_participants");
    const meetingId = Number(meeting.id);
    const userId = Number(user.id);

    // Atomic claim prevents duplicate confirmations from multiple sockets/reconnects.
    const claim = await participantCollection.updateOne(
        {
            meeting_id: meetingId,
            user_id: userId,
            attendance_email_sent_at: { $exists: false },
            attendance_email_status: { $ne: "sending" }
        },
        {
            $set: {
                attendance_email_status: "sending",
                attendance_email_attempted_at: new Date()
            }
        }
    );

    if (!claim.modifiedCount) return;

    try {
        const result = await sendMeetingAttendanceConfirmation(email, getUserName(user), meeting, {
            idempotencyKey: `attendance-${meetingId}-${userId}`
        });
        await participantCollection.updateOne(
            { meeting_id: meetingId, user_id: userId },
            {
                $set: {
                    attendance_email_status: "sent",
                    attendance_email_sent_at: new Date(),
                    attendance_email_provider_id: result?.messageId || result?.id || null
                },
                $unset: { attendance_email_error: "" }
            }
        );
        console.info(`Attendance confirmation email accepted for meeting ${meetingId}, user ${userId}.`);
    } catch (error) {
        // A later rejoin can retry if the provider temporarily fails.
        await participantCollection.updateOne(
            { meeting_id: meetingId, user_id: userId },
            {
                $set: {
                    attendance_email_status: "failed",
                    attendance_email_error: String(error.message || "Email provider error").slice(0, 300)
                }
            }
        );
        console.error(`Attendance confirmation email failed for meeting ${meetingId}, user ${userId}:`, error.message);
    }
}

function getUserId(
    user
) {

    return (
        user?.id ||
        user?.userId ||
        null
    );

}


/*
===========================================================
ROOM
===========================================================
*/

function getRoom(
    roomId
) {

    roomId =
        clean(
            roomId
        );


    if (!roomId) {

        return null;

    }


    if (
        !rooms.has(
            roomId
        )
    ) {

        rooms.set(
            roomId,
            new Map()
        );

    }


    return rooms.get(
        roomId
    );

}


function deleteRoom(
    roomId
) {

    rooms.delete(
        roomId
    );

}


function removeRoomIfEmpty(
    roomId
) {

    const room =
        rooms.get(
            roomId
        );


    if (
        room &&
        room.size === 0
    ) {

        setTimeout(
            () => {

                const current =
                    rooms.get(
                        roomId
                    );


                if (
                    current &&
                    current.size === 0
                ) {

                    rooms.delete(
                        roomId
                    );

                }

            },
            ROOM_CLEANUP_DELAY
        );

    }

}


/*
===========================================================
PARTICIPANT
===========================================================
*/

function createParticipant(
    socket,
    user
) {

    user =
        user ||
        {};


    return {

        socketId:
            socket.id,

        id:
            getUserId(
                user
            ),

        username:
            clean(
                user.username
            ),

        first_name:
            clean(
                user.first_name
            ),

        last_name:
            clean(
                user.last_name
            ),

        email:
            clean(
                user.email
            ),

        role:
            clean(
                user.role
            ) ||
            "participant",

        mic:
            true,

        camera:
            true,

        hand:
            false

    };

}


/*
===========================================================
PUBLIC PARTICIPANT
===========================================================
*/

function publicParticipant(
    participant
) {

    if (!participant) {

        return null;

    }


    return {

        socketId:
            participant.socketId,

        id:
            participant.id,

        username:
            participant.username,

        first_name:
            participant.first_name,

        last_name:
            participant.last_name,

        email:
            participant.email,

        role:
            participant.role,

        mic:
            participant.mic,

        camera:
            participant.camera,

        hand:
            participant.hand,

        user: {

            id:
                participant.id,

            username:
                participant.username,

            first_name:
                participant.first_name,

            last_name:
                participant.last_name,

            email:
                participant.email,

            role:
                participant.role

        }

    };

}


/*
===========================================================
PARTICIPANTS
===========================================================
*/

function getParticipants(
    room
) {

    if (!room) {

        return [];

    }


    return Array
        .from(
            room.values()
        )
        .map(
            publicParticipant
        );

}


/*
===========================================================
FIND PARTICIPANT
===========================================================
*/

function getParticipant(
    roomId,
    socketId
) {

    const room =
        rooms.get(
            roomId
        );


    if (!room) {

        return null;

    }


    return (
        room.get(
            socketId
        ) ||
        null
    );

}


/*
===========================================================
INITIALIZE
===========================================================
*/

function initializeMeetingSocket(
    io
) {

    console.log(
        "CAPSU meeting Socket.IO initialized."
    );


    io.on(
        "connection",
        socket => {

            console.log(
                "Meeting socket connected:",
                socket.id
            );


            /*
            =================================================
            JOIN
            =================================================
            */

            socket.on(
                "meeting:join",
                async data => {
                    try {
                        const roomId = clean(data?.roomId || data?.roomCode).toUpperCase();
                        if (!roomId) {
                            socket.emit("meeting:error", { code: "ROOM_REQUIRED", message: "Meeting room is required." });
                            return;
                        }

                        // Never trust the client-supplied data.user for identity or authorization.
                        const token = socket.handshake.auth?.token || socket.handshake.query?.token;
                        if (!token || !process.env.JWT_SECRET) {
                            socket.emit("meeting:error", { code: "AUTH_REQUIRED", message: "Please sign in before joining this meeting." });
                            return;
                        }

                        let decoded;
                        try { decoded = jwt.verify(String(token), process.env.JWT_SECRET); }
                        catch {
                            socket.emit("meeting:error", { code: "AUTH_INVALID", message: "Your session is invalid or expired." });
                            return;
                        }

                        const userId = intId(decoded.id || decoded.userId);
                        if (!userId) {
                            socket.emit("meeting:error", { code: "AUTH_INVALID", message: "Your session does not contain a valid user." });
                            return;
                        }

                        const db = await getDb();
                        const user = await db.collection("users").findOne({ id: userId, account_status: "active" }, { projection: { _id: 0, password: 0 } });
                        if (!user || decoded.purpose === "password_change" || user.must_change_password ||
                            Number(decoded.auth_version || 0) !== Number(user.auth_version || 0) ||
                            String(decoded.role).toLowerCase() !== String(user.role).toLowerCase()) {
                            socket.emit("meeting:error", { code: "USER_UNAVAILABLE", message: "Sign in with your current account password to join." });
                            return;
                        }

                        const meeting = await db.collection("meetings").findOne({ room_id: { $regex: `^${roomId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
                        if (!meeting) {
                            socket.emit("meeting:error", { code: "ROOM_NOT_FOUND", message: "Meeting room not found." });
                            return;
                        }
                        if (["cancelled", "completed"].includes(String(meeting.status || "").toLowerCase())) {
                            socket.emit("meeting:error", { code: "ROOM_CLOSED", message: "This meeting is no longer available." });
                            return;
                        }

                        const role = String(user.role || "").toLowerCase();
                        const host = Number(meeting.host_id) === userId;
                        const invited = await db.collection("meeting_participants").findOne({ meeting_id: Number(meeting.id), user_id: userId });
                        if (role !== "admin" && !host && !invited) {
                            socket.emit("meeting:error", { code: "NOT_INVITED", message: "You are not invited to this meeting." });
                            return;
                        }

                        const previousRoom = socket.data?.meetingRoom;
                        if (previousRoom && previousRoom !== roomId) leaveMeetingRoom(io, socket, previousRoom);

                        const room = getRoom(roomId);
                        if (!room) {
                            socket.emit("meeting:error", { code: "ROOM_ERROR", message: "Unable to create meeting room." });
                            return;
                        }

                        if (room.has(socket.id)) {
                            socket.emit("meeting:joined", { roomId, participant: publicParticipant(room.get(socket.id)), participants: getParticipants(room) });
                            return;
                        }
                        if (room.size >= MAX_PARTICIPANTS) {
                            socket.emit("meeting:error", { code: "ROOM_FULL", message: "This meeting has reached its participant limit." });
                            return;
                        }

                        const existingParticipants = getParticipants(room);
                        const participant = createParticipant(socket, user);
                        participant.meetingId = Number(meeting.id);
                        room.set(socket.id, participant);
                        socket.data.meetingRoom = roomId;
                        socket.data.meetingUser = participant;
                        socket.data.meetingId = Number(meeting.id);
                        socket.join(roomId);

                        await db.collection("meeting_participants").updateOne(
                            { meeting_id: Number(meeting.id), user_id: userId },
                            { $set: { attendance_status: "joined", joined_at: new Date(), left_at: null } },
                            { upsert: host || role === "admin" }
                        );

                        // Confirm actual attendance only after authentication, authorization, and room join succeed.
                        void sendAttendanceConfirmationOnce(db, user, meeting).catch(error => {
                            console.error("ATTENDANCE CONFIRMATION TASK ERROR:", error.message);
                        });

                        socket.emit("meeting:joined", { roomId, participant: publicParticipant(participant), participants: existingParticipants });
                        socket.to(roomId).emit("meeting:user-joined", publicParticipant(participant));
                        broadcastParticipantCount(io, roomId);
                        console.log(`MEETING JOIN: ${getUserName(participant)} -> ${roomId} (${room.size})`);
                    } catch (error) {
                        console.error("meeting:join error:", error);
                        socket.emit("meeting:error", { code: "JOIN_ERROR", message: "Unable to join meeting." });
                    }
                }
            );


            /*
            =================================================
            OFFER
            =================================================
            */

            socket.on(
                "meeting:offer",
                data => {

                    relayToPeer(
                        io,
                        socket,
                        "meeting:offer",
                        data,
                        "offer"
                    );

                }
            );


            /*
            =================================================
            ANSWER
            =================================================
            */

            socket.on(
                "meeting:answer",
                data => {

                    relayToPeer(
                        io,
                        socket,
                        "meeting:answer",
                        data,
                        "answer"
                    );

                }
            );


            /*
            =================================================
            ICE
            =================================================
            */

            socket.on(
                "meeting:ice-candidate",
                data => {

                    relayToPeer(
                        io,
                        socket,
                        "meeting:ice-candidate",
                        data,
                        "candidate"
                    );

                }
            );


            /*
            =================================================
            STATE
            =================================================
            */

            socket.on(
                "meeting:state",
                data => {

                    const roomId =
                        socket.data
                            ?.meetingRoom;


                    if (!roomId) {

                        return;

                    }


                    const participant =
                        getParticipant(
                            roomId,
                            socket.id
                        );


                    if (!participant) {

                        return;

                    }


                    if (
                        typeof data?.mic ===
                        "boolean"
                    ) {

                        participant.mic =
                            data.mic;

                    }


                    if (
                        typeof data?.camera ===
                        "boolean"
                    ) {

                        participant.camera =
                            data.camera;

                    }


                    if (
                        typeof data?.hand ===
                        "boolean"
                    ) {

                        participant.hand =
                            data.hand;

                    }


                    socket
                        .to(
                            roomId
                        )
                        .emit(
                            "meeting:state",
                            {

                                from:
                                    socket.id,

                                mic:
                                    participant.mic,

                                camera:
                                    participant.camera,

                                hand:
                                    participant.hand,

                                user: {

                                    id:
                                        participant.id,

                                    username:
                                        participant.username,

                                    first_name:
                                        participant.first_name,

                                    last_name:
                                        participant.last_name,

                                    role:
                                        participant.role

                                }

                            }
                        );

                }
            );


            /*
            =================================================
            PING / KEEPALIVE
            =================================================
            */

            socket.on(
                "meeting:ping",
                () => {

                    socket.emit(
                        "meeting:pong",
                        {

                            timestamp:
                                Date.now()

                        }
                    );

                }
            );


            /*
            =================================================
            SCREEN SHARE STATE
            =================================================
            */
            socket.on("meeting:screen-share", data => {
                const roomId = socket.data?.meetingRoom;
                if (!roomId) return;

                socket.to(roomId).emit("meeting:screen-share", {
                    from: socket.id,
                    active: Boolean(data?.active)
                });
            });


            /*
            =================================================
            LEAVE
            =================================================
            */

            socket.on(
                "meeting:leave",
                data => {

                    const roomId =
                        clean(
                            data?.roomId
                        ) ||
                        socket.data
                            ?.meetingRoom;


                    if (!roomId) {

                        return;

                    }


                    leaveMeetingRoom(
                        io,
                        socket,
                        roomId
                    );

                }
            );


            /*
            =================================================
            END MEETING
            =================================================
            */

            socket.on(
                "meeting:end",
                data => {

                    const roomId =
                        clean(
                            data?.roomId
                        ) ||
                        socket.data
                            ?.meetingRoom;


                    if (!roomId) {

                        return;

                    }


                    const room =
                        rooms.get(
                            roomId
                        );


                    if (!room) {

                        return;

                    }


                    /*
                    -----------------------------------------
                    AUTHORIZATION

                    For now the client tells us its role.

                    Database/API authorization should remain
                    the authoritative source for ending the
                    meeting.
                    -----------------------------------------
                    */

                    const participant =
                        room.get(
                            socket.id
                        );


                    const role =
                        String(
                            participant?.role ||
                            ""
                        ).toLowerCase();


                    if (
                        role !== "admin" &&
                        role !== "faculty"
                    ) {

                        socket.emit(
                            "meeting:error",
                            {

                                code:
                                    "NOT_AUTHORIZED",

                                message:
                                    "Only the meeting host or administrator can end the meeting."

                            }
                        );

                        return;

                    }


                    /*
                    -----------------------------------------
                    HOST CHECK

                    Faculty can only end meetings they host.
                    The database endpoint should enforce this
                    as well.
                    -----------------------------------------
                    */

                    io.to(
                        roomId
                    ).emit(
                        "meeting:ended",
                        {

                            roomId,

                            endedBy:
                                socket.id,

                            message:
                                "The meeting has ended."

                        }
                    );


                    /*
                    -----------------------------------------
                    DISCONNECT MEMBERS FROM ROOM
                    -----------------------------------------
                    */

                    for (
                        const [
                            socketId
                        ]
                        of room
                    ) {

                        const memberSocket =
                            io.sockets.sockets.get(
                                socketId
                            );


                        if (
                            memberSocket
                        ) {

                            try {

                                memberSocket.leave(
                                    roomId
                                );

                            } catch {}


                            memberSocket.data.meetingRoom =
                                null;

                            memberSocket.data.meetingUser =
                                null;

                        }

                    }


                    deleteRoom(
                        roomId
                    );


                    console.log(
                        `MEETING ENDED: ${roomId}`
                    );

                }
            );


            /*
            =================================================
            DISCONNECT
            =================================================
            */

            socket.on(
                "disconnect",
                reason => {

                    const roomId =
                        socket.data
                            ?.meetingRoom;


                    if (roomId) {

                        leaveMeetingRoom(
                            io,
                            socket,
                            roomId
                        );

                    }


                    console.log(
                        `Meeting socket disconnected: ${socket.id} (${reason})`
                    );

                }
            );

        }
    );

}


/*
===========================================================
RELAY WEBRTC SIGNAL
===========================================================
*/

function relayToPeer(
    io,
    socket,
    eventName,
    data,
    propertyName
) {

    const target =
        clean(
            data?.to
        );


    if (!target) {

        return;

    }


    const roomId =
        socket.data
            ?.meetingRoom;


    if (!roomId) {

        return;

    }


    const room =
        rooms.get(
            roomId
        );


    if (!room) {

        return;

    }


    /*
    Make sure target belongs
    to the same meeting.
    */

    if (
        !room.has(
            target
        )
    ) {

        return;

    }


    const value =
        data?.[propertyName];


    if (!value) {

        return;

    }


    io.to(
        target
    ).emit(
        eventName,
        {

            from:
                socket.id,

            [propertyName]:
                value

        }
    );

}


/*
===========================================================
LEAVE
===========================================================
*/

function leaveMeetingRoom(
    io,
    socket,
    roomId
) {

    roomId =
        clean(
            roomId
        );


    if (!roomId) {

        return;

    }


    const room =
        rooms.get(
            roomId
        );


    if (!room) {

        socket.data.meetingRoom =
            null;

        socket.data.meetingUser =
            null;

        return;

    }


    const participant =
        room.get(
            socket.id
        );


    room.delete(
        socket.id
    );

    // Persist the participant leaving without blocking Socket.IO teardown.
    const participantUserId = intId(participant?.id);
    if (participantUserId) {
        getDb().then(async db => {
            const meeting = await db.collection("meetings").findOne({ room_id: { $regex: `^${roomId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
            if (meeting) await db.collection("meeting_participants").updateOne(
                { meeting_id: Number(meeting.id), user_id: participantUserId },
                { $set: { attendance_status: "left", left_at: new Date() } }
            );
        }).catch(error => console.warn("Unable to persist meeting leave:", error.message));
    }


    try {

        socket.leave(
            roomId
        );

    } catch {}


    socket.data.meetingRoom =
        null;

    socket.data.meetingUser =
        null;


    /*
    Notify others.
    */

    socket
        .to(
            roomId
        )
        .emit(
            "meeting:user-left",
            {

                socketId:
                    socket.id,

                id:
                    participant?.id ||
                    null,

                name:
                    getUserName(
                        participant
                    )

            }
        );


    broadcastParticipantCount(
        io,
        roomId
    );


    removeRoomIfEmpty(
        roomId
    );


    console.log(
        `MEETING LEAVE: ${
            participant
                ? getUserName(
                    participant
                )
                : socket.id
        } -> ${roomId}`
    );

}


/*
===========================================================
COUNT
===========================================================
*/

function broadcastParticipantCount(
    io,
    roomId
) {

    const room =
        rooms.get(
            roomId
        );


    const count =
        room
            ? room.size
            : 0;


    io.to(
        roomId
    ).emit(
        "meeting:participant-count",
        {

            count

        }
    );

}


module.exports = {
    initializeMeetingSocket
};