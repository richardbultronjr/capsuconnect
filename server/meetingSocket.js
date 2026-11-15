"use strict";

const jwt = require("jsonwebtoken");

const rooms = new Map();

/*
=========================================================
ROOM STRUCTURE

rooms = Map(

    roomCode => {

        participants: Map(

            socketId => {

                userId,
                username,
                name,
                role,
                muted,
                cameraOff,
                raisedHand

            }

        ),

        hostId,
        ended

    }

)
=========================================================
*/


function getRoom(roomCode) {

    if (!rooms.has(roomCode)) {

        rooms.set(
            roomCode,
            {
                participants: new Map(),
                hostId: null,
                ended: false
            }
        );

    }

    return rooms.get(roomCode);

}


function participantList(room) {

    return Array.from(
        room.participants.entries()
    ).map(
        ([socketId, participant]) => ({

            socketId,

            userId:
                participant.userId,

            username:
                participant.username,

            name:
                participant.name,

            role:
                participant.role,

            muted:
                Boolean(
                    participant.muted
                ),

            cameraOff:
                Boolean(
                    participant.cameraOff
                ),

            raisedHand:
                Boolean(
                    participant.raisedHand
                )

        })
    );

}


function broadcastParticipants(
    io,
    roomCode
) {

    const room =
        rooms.get(roomCode);

    if (!room) {
        return;
    }

    io.to(roomCode).emit(
        "participants",
        participantList(room)
    );

}


function removeParticipant(
    io,
    socket
) {

    const roomCode =
        socket.meetingRoom;

    if (!roomCode) {
        return;
    }

    const room =
        rooms.get(roomCode);

    if (!room) {
        return;
    }

    room.participants.delete(
        socket.id
    );

    socket.leave(
        roomCode
    );

    broadcastParticipants(
        io,
        roomCode
    );

    if (
        room.participants.size === 0
    ) {

        rooms.delete(
            roomCode
        );

    }

}


/*
=========================================================
INITIALIZE SOCKET SERVER
=========================================================
*/

function initializeMeetingSocket(
    io
) {

    io.on(
        "connection",
        socket => {

            console.log(
                "Meeting socket connected:",
                socket.id
            );


            /*
            =================================================
            AUTHENTICATE SOCKET
            =================================================
            */

            socket.on(
                "authenticate",
                async payload => {

                    try {

                        const token =
                            payload?.token;


                        if (!token) {

                            socket.emit(
                                "meeting-error",
                                {
                                    message:
                                        "Authentication token required."
                                }
                            );

                            return;

                        }


                        if (
                            !process.env.JWT_SECRET
                        ) {

                            socket.emit(
                                "meeting-error",
                                {
                                    message:
                                        "JWT_SECRET is not configured."
                                }
                            );

                            return;

                        }


                        const user =
                            jwt.verify(
                                token,
                                process.env.JWT_SECRET
                            );


                        const { getDb } = require("../database/mongo");
                        const db = await getDb();
                        const account = await db.collection("users").findOne({ id: Number(user.id || user.userId), account_status: "active" },
                            { projection: { role: 1, auth_version: 1, must_change_password: 1 } });
                        if (!account || user.purpose === "password_change" || account.must_change_password ||
                            Number(user.auth_version || 0) !== Number(account.auth_version || 0) ||
                            String(user.role).toLowerCase() !== String(account.role).toLowerCase()) {
                            throw new Error("Your authentication session must be renewed.");
                        }
                        socket.user =
                            user;


                        socket.emit(
                            "authenticated",
                            {
                                success:
                                    true,

                                user: {

                                    id:
                                        user.id,

                                    username:
                                        user.username,

                                    email:
                                        user.email,

                                    role:
                                        user.role

                                }

                            }
                        );

                    } catch (error) {

                        console.error(
                            "Socket authentication error:",
                            error.message
                        );


                        socket.emit(
                            "meeting-error",
                            {
                                message:
                                    "Invalid or expired authentication token."
                            }
                        );

                    }

                }
            );


            /*
            =================================================
            JOIN ROOM
            =================================================
            */

            socket.on(
                "join-meeting",
                payload => {

                    try {

                        if (
                            !socket.user
                        ) {

                            socket.emit(
                                "meeting-error",
                                {
                                    message:
                                        "Please authenticate first."
                                }
                            );

                            return;

                        }


                        const roomCode =
                            String(
                                payload?.roomCode ||
                                ""
                            )
                                .trim()
                                .toUpperCase();


                        if (!roomCode) {

                            socket.emit(
                                "meeting-error",
                                {
                                    message:
                                        "Meeting room code is required."
                                }
                            );

                            return;

                        }


                        /*
                        -------------------------------------
                        LEAVE PREVIOUS ROOM
                        -------------------------------------
                        */

                        removeParticipant(
                            io,
                            socket
                        );


                        const room =
                            getRoom(
                                roomCode
                            );


                        if (
                            room.ended
                        ) {

                            socket.emit(
                                "meeting-ended"
                            );

                            return;

                        }


                        const name =
                            String(
                                payload?.name ||
                                socket.user.username ||
                                "User"
                            ).trim();


                        const participant = {

                            userId:
                                Number(
                                    socket.user.id ||
                                    socket.user.userId
                                ),

                            username:
                                socket.user.username ||
                                "",

                            name,

                            role:
                                String(
                                    socket.user.role ||
                                    ""
                                ).toLowerCase(),

                            muted:
                                false,

                            cameraOff:
                                false,

                            raisedHand:
                                false

                        };


                        room.participants.set(
                            socket.id,
                            participant
                        );


                        if (
                            !room.hostId &&
                            (
                                participant.role === "admin" ||
                                participant.role === "faculty"
                            )
                        ) {

                            room.hostId =
                                socket.id;

                        }


                        socket.meetingRoom =
                            roomCode;


                        socket.join(
                            roomCode
                        );


                        /*
                        -------------------------------------
                        EXISTING PARTICIPANTS
                        -------------------------------------
                        */

                        const existingParticipants =
                            participantList(
                                room
                            )
                                .filter(
                                    participant =>
                                        participant.socketId !==
                                        socket.id
                                );


                        socket.emit(
                            "meeting-joined",
                            {

                                roomCode,

                                socketId:
                                    socket.id,

                                hostSocketId:
                                    room.hostId,

                                participants:
                                    participantList(
                                        room
                                    )

                            }
                        );


                        /*
                        -------------------------------------
                        TELL EXISTING USERS
                        -------------------------------------
                        */

                        socket.to(
                            roomCode
                        ).emit(
                            "user-joined",
                            {

                                socketId:
                                    socket.id,

                                user:
                                    participant

                            }
                        );


                        /*
                        -------------------------------------
                        SEND OFFER REQUEST
                        -------------------------------------
                        */

                        existingParticipants
                            .forEach(
                                participant => {

                                    io.to(
                                        participant.socketId
                                    ).emit(
                                        "new-peer",
                                        {

                                            socketId:
                                                socket.id,

                                            user:
                                                participant

                                        }
                                    );

                                }
                            );


                        broadcastParticipants(
                            io,
                            roomCode
                        );


                        console.log(
                            `${name} joined meeting ${roomCode}`
                        );

                    } catch (error) {

                        console.error(
                            "JOIN MEETING ERROR:",
                            error
                        );


                        socket.emit(
                            "meeting-error",
                            {
                                message:
                                    "Unable to join meeting."
                            }
                        );

                    }

                }
            );


            /*
            =================================================
            WEBRTC OFFER
            =================================================
            */

            socket.on(
                "offer",
                payload => {

                    const target =
                        payload?.target;


                    if (!target) {
                        return;
                    }


                    io.to(
                        target
                    ).emit(
                        "offer",
                        {

                            from:
                                socket.id,

                            offer:
                                payload.offer

                        }
                    );

                }
            );


            /*
            =================================================
            WEBRTC ANSWER
            =================================================
            */

            socket.on(
                "answer",
                payload => {

                    const target =
                        payload?.target;


                    if (!target) {
                        return;
                    }


                    io.to(
                        target
                    ).emit(
                        "answer",
                        {

                            from:
                                socket.id,

                            answer:
                                payload.answer

                        }
                    );

                }
            );


            /*
            =================================================
            ICE CANDIDATE
            =================================================
            */

            socket.on(
                "ice-candidate",
                payload => {

                    const target =
                        payload?.target;


                    if (!target) {
                        return;
                    }


                    io.to(
                        target
                    ).emit(
                        "ice-candidate",
                        {

                            from:
                                socket.id,

                            candidate:
                                payload.candidate

                        }
                    );

                }
            );


            /*
            =================================================
            MEDIA STATE
            =================================================
            */

            socket.on(
                "media-state",
                payload => {

                    const roomCode =
                        socket.meetingRoom;


                    const room =
                        rooms.get(
                            roomCode
                        );


                    if (!room) {
                        return;
                    }


                    const participant =
                        room.participants.get(
                            socket.id
                        );


                    if (!participant) {
                        return;
                    }


                    if (
                        typeof payload?.muted ===
                        "boolean"
                    ) {

                        participant.muted =
                            payload.muted;

                    }


                    if (
                        typeof payload?.cameraOff ===
                        "boolean"
                    ) {

                        participant.cameraOff =
                            payload.cameraOff;

                    }


                    socket.to(
                        roomCode
                    ).emit(
                        "media-state",
                        {

                            socketId:
                                socket.id,

                            muted:
                                participant.muted,

                            cameraOff:
                                participant.cameraOff

                        }
                    );


                    broadcastParticipants(
                        io,
                        roomCode
                    );

                }
            );


            /*
            =================================================
            RAISE HAND
            =================================================
            */

            socket.on(
                "raise-hand",
                payload => {

                    const roomCode =
                        socket.meetingRoom;


                    const room =
                        rooms.get(
                            roomCode
                        );


                    if (!room) {
                        return;
                    }


                    const participant =
                        room.participants.get(
                            socket.id
                        );


                    if (!participant) {
                        return;
                    }


                    participant.raisedHand =
                        Boolean(
                            payload?.raised
                        );


                    io.to(
                        roomCode
                    ).emit(
                        "raise-hand",
                        {

                            socketId:
                                socket.id,

                            raised:
                                participant.raisedHand

                        }
                    );


                    broadcastParticipants(
                        io,
                        roomCode
                    );

                }
            );


            /*
            =================================================
            CHAT
            =================================================
            */

            socket.on(
                "meeting-chat",
                payload => {

                    const roomCode =
                        socket.meetingRoom;


                    if (!roomCode) {
                        return;
                    }


                    const message =
                        String(
                            payload?.message ||
                            ""
                        ).trim();


                    if (!message) {
                        return;
                    }


                    io.to(
                        roomCode
                    ).emit(
                        "meeting-chat",
                        {

                            socketId:
                                socket.id,

                            userId:
                                socket.user?.id,

                            name:
                                socket.user?.username ||
                                "User",

                            message,

                            timestamp:
                                new Date()
                                    .toISOString()

                        }
                    );

                }
            );


            /*
            =================================================
            END MEETING
            =================================================
            */

            socket.on(
                "end-meeting",
                () => {

                    const roomCode =
                        socket.meetingRoom;


                    if (!roomCode) {
                        return;
                    }


                    const room =
                        rooms.get(
                            roomCode
                        );


                    if (!room) {
                        return;
                    }


                    const participant =
                        room.participants.get(
                            socket.id
                        );


                    const role =
                        String(
                            socket.user?.role ||
                            ""
                        )
                            .toLowerCase();


                    const isHost =
                        socket.id ===
                        room.hostId;


                    const allowed =
                        role === "admin" ||
                        (
                            role === "faculty" &&
                            isHost
                        );


                    if (!allowed) {

                        socket.emit(
                            "meeting-error",
                            {
                                message:
                                    "Only the meeting host or administrator can end this meeting."
                            }
                        );

                        return;

                    }


                    room.ended =
                        true;


                    io.to(
                        roomCode
                    ).emit(
                        "meeting-ended",
                        {

                            message:
                                "The meeting has ended.",

                            endedBy:
                                participant?.name ||
                                socket.user?.username ||
                                "Host"

                        }
                    );


                    /*
                    -------------------------------------
                    CLEANUP
                    -------------------------------------
                    */

                    rooms.delete(
                        roomCode
                    );

                }
            );


            /*
            =================================================
            LEAVE
            =================================================
            */

            socket.on(
                "leave-meeting",
                () => {

                    removeParticipant(
                        io,
                        socket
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
                () => {

                    console.log(
                        "Meeting socket disconnected:",
                        socket.id
                    );


                    removeParticipant(
                        io,
                        socket
                    );

                }
            );

        }
    );

}


module.exports =
    initializeMeetingSocket;