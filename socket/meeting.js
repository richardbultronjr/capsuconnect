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
                data => {

                    try {

                        const roomId =
                            clean(
                                data?.roomId
                            );


                        const user =
                            data?.user ||
                            {};


                        if (!roomId) {

                            socket.emit(
                                "meeting:error",
                                {

                                    code:
                                        "ROOM_REQUIRED",

                                    message:
                                        "Meeting room is required."

                                }
                            );

                            return;

                        }


                        /*
                        -----------------------------------------
                        LEAVE OLD ROOM
                        -----------------------------------------
                        */

                        const previousRoom =
                            socket.data
                                ?.meetingRoom;


                        if (
                            previousRoom &&
                            previousRoom !== roomId
                        ) {

                            leaveMeetingRoom(
                                io,
                                socket,
                                previousRoom
                            );

                        }


                        /*
                        -----------------------------------------
                        GET ROOM
                        -----------------------------------------
                        */

                        const room =
                            getRoom(
                                roomId
                            );


                        if (!room) {

                            socket.emit(
                                "meeting:error",
                                {

                                    code:
                                        "ROOM_ERROR",

                                    message:
                                        "Unable to create meeting room."

                                }
                            );

                            return;

                        }


                        /*
                        -----------------------------------------
                        DUPLICATE SOCKET
                        -----------------------------------------
                        */

                        if (
                            room.has(
                                socket.id
                            )
                        ) {

                            socket.emit(
                                "meeting:joined",
                                {

                                    roomId,

                                    participant:
                                        publicParticipant(
                                            room.get(
                                                socket.id
                                            )
                                        ),

                                    participants:
                                        getParticipants(
                                            room
                                        )

                                }
                            );

                            return;

                        }


                        /*
                        -----------------------------------------
                        CAPACITY
                        -----------------------------------------
                        */

                        if (
                            room.size >=
                            MAX_PARTICIPANTS
                        ) {

                            socket.emit(
                                "meeting:error",
                                {

                                    code:
                                        "ROOM_FULL",

                                    message:
                                        "This meeting has reached its participant limit."

                                }
                            );

                            return;

                        }


                        /*
                        -----------------------------------------
                        EXISTING PARTICIPANTS
                        -----------------------------------------
                        */

                        const existingParticipants =
                            getParticipants(
                                room
                            );


                        /*
                        -----------------------------------------
                        CREATE PARTICIPANT
                        -----------------------------------------
                        */

                        const participant =
                            createParticipant(
                                socket,
                                user
                            );


                        room.set(
                            socket.id,
                            participant
                        );


                        socket.data.meetingRoom =
                            roomId;

                        socket.data.meetingUser =
                            participant;


                        socket.join(
                            roomId
                        );


                        /*
                        -----------------------------------------
                        TELL JOINER
                        -----------------------------------------
                        */

                        socket.emit(
                            "meeting:joined",
                            {

                                roomId,

                                participant:
                                    publicParticipant(
                                        participant
                                    ),

                                participants:
                                    existingParticipants

                            }
                        );


                        /*
                        -----------------------------------------
                        TELL EXISTING USERS
                        -----------------------------------------
                        */

                        socket
                            .to(
                                roomId
                            )
                            .emit(
                                "meeting:user-joined",
                                publicParticipant(
                                    participant
                                )
                            );


                        /*
                        -----------------------------------------
                        COUNT
                        -----------------------------------------
                        */

                        broadcastParticipantCount(
                            io,
                            roomId
                        );


                        console.log(
                            `MEETING JOIN: ${getUserName(
                                participant
                            )} -> ${roomId} (${room.size})`
                        );

                    } catch (error) {

                        console.error(
                            "meeting:join error:",
                            error
                        );


                        socket.emit(
                            "meeting:error",
                            {

                                code:
                                    "JOIN_ERROR",

                                message:
                                    "Unable to join meeting."

                            }
                        );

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