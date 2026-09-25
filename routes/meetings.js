"use strict";

const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db/connection");

const router = express.Router();

/*
=========================================================
AUTHENTICATION
=========================================================
*/

function requireAuth(req, res, next) {

    try {

        const authorization =
            req.headers.authorization;

        if (!authorization) {

            return res.status(401).json({
                success: false,
                message: "Authorization header is missing."
            });

        }

        if (
            !authorization.startsWith("Bearer ")
        ) {

            return res.status(401).json({
                success: false,
                message: "Authorization must use Bearer token."
            });

        }

        const token =
            authorization
                .substring(7)
                .trim();

        if (!token) {

            return res.status(401).json({
                success: false,
                message: "JWT token is empty."
            });

        }

        if (!process.env.JWT_SECRET) {

            console.error(
                "JWT_SECRET is missing from .env"
            );

            return res.status(500).json({
                success: false,
                message: "Server authentication configuration is missing."
            });

        }

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );

        req.user =
            decoded;

        next();

    } catch (error) {

        console.error(
            "MEETING AUTH ERROR:",
            error.message
        );

        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });

    }

}


/*
=========================================================
ROLE HELPERS
=========================================================
*/

function getUserRole(req) {

    return String(
        req.user?.role || ""
    )
        .trim()
        .toLowerCase();

}


function isAdmin(req) {

    return getUserRole(req) === "admin";

}


function isFaculty(req) {

    return getUserRole(req) === "faculty";

}


function isStudent(req) {

    return getUserRole(req) === "student";

}


function canManageMeeting(req, meeting) {

    if (isAdmin(req)) {

        return true;

    }

    if (
        isFaculty(req) &&
        Number(meeting.host_id) ===
        Number(req.user?.id)
    ) {

        return true;

    }

    return false;

}


/*
=========================================================
CREATE ROOM CODE
=========================================================
*/

function generateRoomCode(length = 8) {

    const characters =
        "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let result = "";

    for (
        let i = 0;
        i < length;
        i++
    ) {

        result +=
            characters.charAt(
                Math.floor(
                    Math.random() *
                    characters.length
                )
            );

    }

    return result;

}


/*
=========================================================
ENSURE UNIQUE ROOM CODE
=========================================================
*/

async function generateUniqueRoomCode() {

    for (
        let attempt = 0;
        attempt < 20;
        attempt++
    ) {

        const roomCode =
            generateRoomCode(8);

        const [rows] =
            await db.execute(
                `
                SELECT id
                FROM meetings
                WHERE room_id = ?
                LIMIT 1
                `,
                [roomCode]
            );

        if (!rows.length) {

            return roomCode;

        }

    }

    throw new Error(
        "Unable to generate a unique meeting room code."
    );

}


/*
=========================================================
GET ALL MEETINGS
=========================================================
GET /api/meetings
=========================================================
*/

router.get(
    "/",
    requireAuth,
    async (req, res) => {

        try {

            const search =
                String(
                    req.query.search || ""
                ).trim();

            const status =
                String(
                    req.query.status || ""
                ).trim();

            const meetingType =
                String(
                    req.query.meeting_type || ""
                ).trim();


            const role =
                getUserRole(req);


            /*
            =================================================
            STUDENT
            -------------------------------------------------
            Only return meetings where the student is an
            invited participant.
            =================================================
            */

            if (
                role === "student"
            ) {

                let sql = `
                    SELECT DISTINCT

                        m.*,

                        CONCAT(
                            COALESCE(
                                u.first_name,
                                ''
                            ),
                            ' ',
                            COALESCE(
                                u.last_name,
                                ''
                            )
                        ) AS host,

                        u.username AS host_username,

                        u.email AS host_email

                    FROM meetings m

                    INNER JOIN meeting_participants mp

                        ON mp.meeting_id =
                           m.id

                       AND mp.user_id =
                           ?

                    LEFT JOIN users u

                        ON u.id =
                           m.host_id

                    WHERE
                        m.status <> 'cancelled'
                `;


                const params = [

                    Number(
                        req.user.id
                    )

                ];


                if (search) {

                    sql += `
                        AND (
                            m.title LIKE ?
                            OR m.description LIKE ?
                            OR u.username LIKE ?
                            OR u.first_name LIKE ?
                            OR u.last_name LIKE ?
                            OR m.room_id LIKE ?
                            OR m.class_name LIKE ?
                        )
                    `;


                    const value =
                        `%${search}%`;


                    params.push(

                        value,
                        value,
                        value,
                        value,
                        value,
                        value,
                        value

                    );

                }


                if (status) {

                    sql += `
                        AND m.status = ?
                    `;


                    params.push(
                        status
                    );

                }


                if (meetingType) {

                    sql += `
                        AND m.meeting_type = ?
                    `;


                    params.push(
                        meetingType
                    );

                }


                sql += `
                    ORDER BY

                        COALESCE(
                            m.start_time,
                            m.scheduled_at
                        ) DESC,

                        m.id DESC
                `;


                const [rows] =
                    await db.execute(
                        sql,
                        params
                    );


                return res.json({

                    success:
                        true,

                    meetings:
                        rows

                });

            }


            /*
            =================================================
            FACULTY / ADMIN
            -------------------------------------------------
            Keep existing behavior.
            =================================================
            */

            let sql = `
                SELECT

                    m.*,

                    CONCAT(
                        COALESCE(u.first_name, ''),
                        ' ',
                        COALESCE(u.last_name, '')
                    ) AS host,

                    u.username AS host_username,

                    u.email AS host_email

                FROM meetings m

                LEFT JOIN users u
                    ON u.id = m.host_id

                WHERE 1 = 1
            `;


            const params = [];


            if (search) {

                sql += `
                    AND (
                        m.title LIKE ?
                        OR m.description LIKE ?
                        OR u.username LIKE ?
                        OR u.first_name LIKE ?
                        OR u.last_name LIKE ?
                        OR m.room_id LIKE ?
                        OR m.class_name LIKE ?
                    )
                `;


                const value =
                    `%${search}%`;


                params.push(

                    value,
                    value,
                    value,
                    value,
                    value,
                    value,
                    value

                );

            }


            if (status) {

                sql += `
                    AND m.status = ?
                `;

                params.push(
                    status
                );

            }


            if (meetingType) {

                sql += `
                    AND m.meeting_type = ?
                `;

                params.push(
                    meetingType
                );

            }


            sql += `
                ORDER BY

                    COALESCE(
                        m.start_time,
                        m.scheduled_at
                    ) DESC,

                    m.id DESC
            `;


            const [rows] =
                await db.execute(
                    sql,
                    params
                );


            return res.json({

                success:
                    true,

                meetings:
                    rows

            });

        } catch (error) {

            console.error(
                "GET /api/meetings ERROR:",
                error
            );


            return res.status(500).json({

                success:
                    false,

                message:
                    "Unable to load meetings.",

                code:
                    error.code,

                sqlMessage:
                    error.sqlMessage

            });

        }

    }
);


/*
=========================================================
CREATE MEETING
=========================================================
POST /api/meetings
=========================================================
*/

router.post(
    "/",
    requireAuth,
    async (req, res) => {

        const connection =
            await db.getConnection();


        try {

            /*
            =================================================
            ONLY ADMIN / FACULTY
            =================================================
            */

            if (
                !isAdmin(req) &&
                !isFaculty(req)
            ) {

                connection.release();

                return res.status(403).json({

                    success:
                        false,

                    message:
                        "Only administrators and faculty can create meetings."

                });

            }


            /*
            =================================================
            BASIC VALUES
            =================================================
            */

            const title =
                String(
                    req.body?.title ||
                    ""
                ).trim();


            const description =
                String(
                    req.body?.description ||
                    ""
                ).trim();


            const meetingType =
                String(
                    req.body?.meeting_type ||
                    req.body?.meetingType ||
                    "other"
                )
                    .trim()
                    .toLowerCase();


            const className =
                String(
                    req.body?.class_name ||
                    req.body?.course ||
                    ""
                ).trim();


            const rawInviteeIds =
                Array.isArray(
                    req.body?.invitee_ids
                )
                    ? req.body.invitee_ids
                    : [];


            const startTime =
                req.body?.start_time ||
                req.body?.startTime ||
                null;


            const endTime =
                req.body?.end_time ||
                req.body?.endTime ||
                null;


            /*
            =================================================
            VALIDATION
            =================================================
            */

            if (!title) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Meeting title is required."

                });

            }


            const allowedMeetingTypes = [

                "interview",
                "class",
                "faculty",
                "group",
                "other"

            ];


            if (
                !allowedMeetingTypes.includes(
                    meetingType
                )
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Invalid meeting type."

                });

            }


            if (!startTime) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Meeting start time is required."

                });

            }


            if (!endTime) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Meeting end time is required."

                });

            }


            /*
            =================================================
            CLASS VALIDATION
            =================================================
            */

            if (
                meetingType === "class" &&
                !className
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Course is required for class meetings."

                });

            }


            /*
            =================================================
            FACULTY VALIDATION
            =================================================
            */

            if (
                meetingType === "faculty" &&
                !rawInviteeIds.length
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Select at least one faculty member."

                });

            }


            /*
            =================================================
            INTERVIEW VALIDATION
            =================================================
            */

            if (
                meetingType === "interview" &&
                rawInviteeIds.length !== 1
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Interview meetings require exactly one user."

                });

            }


            /*
            =================================================
            OTHER VALIDATION
            =================================================
            */

            if (
                meetingType === "other" &&
                !rawInviteeIds.length
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Select at least one user."

                });

            }


            /*
            =================================================
            DATE VALIDATION
            =================================================
            */

            const startDate =
                new Date(
                    startTime
                );


            const endDate =
                new Date(
                    endTime
                );


            if (
                Number.isNaN(
                    startDate.getTime()
                )
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Invalid meeting start time."

                });

            }


            if (
                Number.isNaN(
                    endDate.getTime()
                )
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Invalid meeting end time."

                });

            }


            if (
                endDate <= startDate
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "Meeting end time must be after start time."

                });

            }


            /*
            =================================================
            ROOM
            =================================================
            */

            const roomId =
                await generateUniqueRoomCode();


            const status =
                "pending";


            /*
            =================================================
            CREATE MEETING
            =================================================
            */

            const [
                result
            ] =
                await connection.execute(
                    `
                    INSERT INTO meetings
                    (
                        title,
                        description,
                        host_id,
                        meeting_type,
                        class_name,
                        start_time,
                        end_time,
                        status,
                        room_id,
                        scheduled_at
                    )

                    VALUES
                    (
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?
                    )
                    `,
                    [

                        title,

                        description ||
                            null,

                        Number(
                            req.user.id
                        ),

                        meetingType,

                        className ||
                            null,

                        startTime,

                        endTime,

                        status,

                        roomId,

                        startTime

                    ]
                );


            const meetingId =
                result.insertId;


            /*
            =================================================
            BUILD INVITED USERS
            =================================================
            */

            let invitedUserIds = [];


            /*
            -------------------------------------------------
            CLASS

            Use users.course

            Example:

                selected course = BSCS

                users.course = BSCS

            Only ACTIVE STUDENTS are invited.
            -------------------------------------------------
            */

            if (
                meetingType === "class"
            ) {

                const [
                    students
                ] =
                    await connection.execute(
                        `
                        SELECT
                            id

                        FROM users

                        WHERE
                            role = 'student'

                            AND account_status = 'active'

                            AND course IS NOT NULL

                            AND TRIM(course) <> ''

                            AND LOWER(
                                TRIM(course)
                            )
                            =
                            LOWER(
                                TRIM(?)
                            )
                        `,
                        [
                            className
                        ]
                    );


                invitedUserIds =
                    students.map(
                        row =>
                            Number(
                                row.id
                            )
                    );

            }


            /*
            -------------------------------------------------
            FACULTY

            Only selected faculty IDs.
            -------------------------------------------------
            */

            if (
                meetingType === "faculty"
            ) {

                const ids =
                    rawInviteeIds

                        .map(
                            Number
                        )

                        .filter(
                            id =>
                                Number.isInteger(
                                    id
                                ) &&
                                id > 0
                        );


                if (ids.length) {

                    const placeholders =
                        ids
                            .map(
                                () =>
                                    "?"
                            )
                            .join(",");


                    const [
                        facultyRows
                    ] =
                        await connection.execute(
                            `
                            SELECT
                                id

                            FROM users

                            WHERE
                                id IN (
                                    ${placeholders}
                                )

                                AND role = 'faculty'

                                AND account_status = 'active'
                            `,
                            ids
                        );


                    invitedUserIds =
                        facultyRows.map(
                            row =>
                                Number(
                                    row.id
                                )
                        );

                }

            }


            /*
            -------------------------------------------------
            INTERVIEW

            Exactly one user.
            -------------------------------------------------
            */

            if (
                meetingType === "interview"
            ) {

                const selectedUserId =
                    Number(
                        rawInviteeIds[0]
                    );


                const [
                    interviewRows
                ] =
                    await connection.execute(
                        `
                        SELECT
                            id

                        FROM users

                        WHERE
                            id = ?

                            AND account_status = 'active'

                        LIMIT 1
                        `,
                        [
                            selectedUserId
                        ]
                    );


                invitedUserIds =
                    interviewRows.map(
                        row =>
                            Number(
                                row.id
                            )
                    );

            }


            /*
            -------------------------------------------------
            OTHER

            Selected active users.
            -------------------------------------------------
            */

            if (
                meetingType === "other"
            ) {

                const ids =
                    rawInviteeIds

                        .map(
                            Number
                        )

                        .filter(
                            id =>
                                Number.isInteger(
                                    id
                                ) &&
                                id > 0
                        );


                if (ids.length) {

                    const placeholders =
                        ids
                            .map(
                                () =>
                                    "?"
                            )
                            .join(",");


                    const [
                        otherRows
                    ] =
                        await connection.execute(
                            `
                            SELECT
                                id

                            FROM users

                            WHERE
                                id IN (
                                    ${placeholders}
                                )

                                AND account_status = 'active'
                            `,
                            ids
                        );


                    invitedUserIds =
                        otherRows.map(
                            row =>
                                Number(
                                    row.id
                                )
                        );

                }

            }


            /*
            =================================================
            ALWAYS INCLUDE THE HOST
            =================================================
            */

            const hostId =
                Number(
                    req.user.id
                );


            if (
                Number.isInteger(
                    hostId
                ) &&
                hostId > 0
            ) {

                invitedUserIds.push(
                    hostId
                );

            }


            /*
            =================================================
            REMOVE DUPLICATES
            =================================================
            */

            invitedUserIds =
                Array.from(
                    new Set(
                        invitedUserIds
                            .filter(
                                id =>
                                    Number.isInteger(
                                        id
                                    )
                            )
                    )
                );


            /*
            =================================================
            INSERT PARTICIPANTS
            =================================================
            */

            for (
                const userId
                of invitedUserIds
            ) {

                await connection.execute(
                    `
                    INSERT INTO meeting_participants
                    (
                        meeting_id,
                        user_id,
                        attendance_status
                    )

                    VALUES
                    (
                        ?,
                        ?,
                        'invited'
                    )
                    `,
                    [
                        meetingId,
                        userId
                    ]
                );

            }


            /*
            =================================================
            COMMIT
            =================================================
            */

            await connection.commit();


            /*
            =================================================
            GET CREATED MEETING
            =================================================
            */

            const [
                rows
            ] =
                await connection.execute(
                    `
                    SELECT

                        m.*,

                        CONCAT(
                            COALESCE(
                                u.first_name,
                                ''
                            ),
                            ' ',
                            COALESCE(
                                u.last_name,
                                ''
                            )
                        ) AS host,

                        u.username AS host_username,

                        u.email AS host_email

                    FROM meetings m

                    LEFT JOIN users u
                        ON u.id = m.host_id

                    WHERE
                        m.id = ?

                    LIMIT 1
                    `,
                    [
                        meetingId
                    ]
                );


            connection.release();


            return res.status(201).json({

                success:
                    true,

                message:
                    "Meeting created successfully.",

                meeting:
                    rows[0] || {

                        id:
                            meetingId,

                        title,

                        description,

                        host_id:
                            Number(
                                req.user.id
                            ),

                        meeting_type:
                            meetingType,

                        class_name:
                            className ||
                            null,

                        start_time:
                            startTime,

                        end_time:
                            endTime,

                        status,

                        room_id:
                            roomId,

                        scheduled_at:
                            startTime

                    }

            });

        } catch (error) {

            try {

                await connection.rollback();

            } catch (_) {}


            connection.release();


            console.error(
                "CREATE MEETING ERROR:",
                error
            );


            return res.status(500).json({

                success:
                    false,

                message:
                    "Unable to create meeting.",

                code:
                    error.code,

                sqlMessage:
                    error.sqlMessage

            });

        }

    }
);


/*
=========================================================
GET MEETING BY ROOM CODE
=========================================================
GET /api/meetings/room/:roomId

IMPORTANT:
This route MUST appear BEFORE /:id.
=========================================================
*/

router.get(
    "/room/:roomId",
    requireAuth,
    async (req, res) => {

        try {

            const roomId =
                String(
                    req.params.roomId || ""
                ).trim();


            if (!roomId) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Meeting room code is required."

                });

            }


            const [rows] =
                await db.execute(
                    `
                    SELECT

                        m.*,

                        CONCAT(
                            COALESCE(u.first_name, ''),
                            ' ',
                            COALESCE(u.last_name, '')
                        ) AS host,

                        u.username AS host_username,

                        u.email AS host_email

                    FROM meetings m

                    LEFT JOIN users u
                        ON u.id = m.host_id

                    WHERE m.room_id = ?

                    LIMIT 1
                    `,
                    [roomId]
                );


            if (!rows.length) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Meeting room not found."

                });

            }


            return res.json({

                success: true,

                meeting:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "GET /api/meetings/room/:roomId ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load meeting room."

            });

        }

    }
);


/*
=========================================================
GET SINGLE MEETING
=========================================================
GET /api/meetings/:id
=========================================================
*/
/*
=========================================================
START MEETING
POST /api/meetings/:id/start
=========================================================
*/

router.post(
    "/:id/start",
    requireAuth,
    async (req, res) => {

        try {

            const id =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(id) ||
                id <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid meeting ID."

                });

            }


            /*
            =================================================
            FIND MEETING
            =================================================
            */

            const [rows] =
                await db.execute(
                    `
                    SELECT
                        *
                    FROM meetings
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [id]
                );


            if (!rows.length) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Meeting not found."

                });

            }


            const meeting =
                rows[0];

/*
=========================================================
STRICT MEETING ACCESS
=========================================================
*/

const role =
    getUserRole(req);


if (
    role !== "admin"
) {

    const [
        accessRows
    ] =
        await db.execute(
            `
            SELECT
                id,
                attendance_status

            FROM meeting_participants

            WHERE
                meeting_id = ?

                AND user_id = ?

            LIMIT 1
            `,
            [
                meeting.id,
                Number(
                    req.user.id
                )
            ]
        );


    if (!accessRows.length) {

        return res.status(403).json({

            success:
                false,

            message:
                "You are not invited to this meeting."

        });

    }

}
            /*
            =================================================
            CHECK MEETING STATUS
            =================================================
            */

            if (
                meeting.status ===
                "ongoing"
            ) {

                return res.json({

                    success: true,

                    message:
                        "Meeting is already started.",

                    meeting

                });

            }


            /*
            =================================================
            UPDATE STATUS
            =================================================
            */

            await db.execute(
                `
                UPDATE meetings
                SET
                    status = 'started'
                WHERE id = ?
                `,
                [id]
            );


            /*
            =================================================
            GET UPDATED MEETING
            =================================================
            */

            const [updatedRows] =
                await db.execute(
                    `
                    SELECT

                        m.*,

                        CONCAT(
                            COALESCE(u.first_name, ''),
                            ' ',
                            COALESCE(u.last_name, '')
                        ) AS host,

                        u.username AS host_username,

                        u.email AS host_email

                    FROM meetings m

                    LEFT JOIN users u
                        ON u.id = m.host_id

                    WHERE m.id = ?

                    LIMIT 1
                    `,
                    [id]
                );


            return res.json({

                success: true,

                message:
                    "Meeting started successfully.",

                meeting:
                    updatedRows[0]

            });


        } catch (error) {

            console.error(
                "POST /api/meetings/:id/start ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to start meeting.",

                code:
                    error.code,

                sqlMessage:
                    error.sqlMessage

            });

        }

    }
);

router.get(
    "/:id",
    requireAuth,
    async (req, res) => {

        try {

            const id =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(id) ||
                id <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid meeting ID."

                });

            }


            const [rows] =
                await db.execute(
                    `
                    SELECT

                        m.*,

                        CONCAT(
                            COALESCE(u.first_name, ''),
                            ' ',
                            COALESCE(u.last_name, '')
                        ) AS host,

                        u.username AS host_username,

                        u.email AS host_email

                    FROM meetings m

                    LEFT JOIN users u
                        ON u.id = m.host_id

                    WHERE m.id = ?

                    LIMIT 1
                    `,
                    [id]
                );


            if (!rows.length) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Meeting not found."

                });

            }


            return res.json({

                success: true,

                meeting:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "GET /api/meetings/:id ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load meeting."

            });

        }

    }
);


/*
=========================================================
UPDATE MEETING
=========================================================
PUT /api/meetings/:id
PATCH /api/meetings/:id
=========================================================
*/

async function updateMeetingHandler(
    req,
    res
) {

    try {

        const id =
            Number(
                req.params.id
            );


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting ID."

            });

        }


        const [rows] =
            await db.execute(
                `
                SELECT
                    *
                FROM meetings
                WHERE id = ?
                LIMIT 1
                `,
                [id]
            );


        if (!rows.length) {

            return res.status(404).json({

                success: false,

                message:
                    "Meeting not found."

            });

        }


        const meeting =
            rows[0];


        if (
            !canManageMeeting(
                req,
                meeting
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "You cannot modify this meeting."

            });

        }


        const title =
            req.body?.title !== undefined
                ? String(
                    req.body.title
                ).trim()
                : meeting.title;


        const description =
            req.body?.description !== undefined
                ? String(
                    req.body.description
                ).trim()
                : meeting.description;


        const meetingType =
            req.body?.meeting_type !== undefined
                ? String(
                    req.body.meeting_type
                )
                    .trim()
                    .toLowerCase()
                : meeting.meeting_type;


        const status =
            req.body?.status !== undefined
                ? String(
                    req.body.status
                )
                    .trim()
                    .toLowerCase()
                : meeting.status;


        const roomId =
            req.body?.room_id !== undefined
                ? String(
                    req.body.room_id
                ).trim()
                : meeting.room_id;


        const startTime =
            req.body?.start_time !== undefined
                ? req.body.start_time
                : meeting.start_time;


        const endTime =
            req.body?.end_time !== undefined
                ? req.body.end_time
                : meeting.end_time;


        const allowedTypes = [

            "interview",
            "class",
            "faculty",
            "group",
            "other"

        ];


        const allowedStatuses = [

            "pending",
            "approved",
            "ongoing",
            "completed",
            "cancelled"

        ];


        if (!title) {

            return res.status(400).json({

                success: false,

                message:
                    "Meeting title is required."

            });

        }


        if (
            !allowedTypes.includes(
                meetingType
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting type."

            });

        }


        if (
            !allowedStatuses.includes(
                status
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting status."

            });

        }


        await db.execute(
            `
            UPDATE meetings

            SET

                title = ?,

                description = ?,

                meeting_type = ?,

                status = ?,

                room_id = ?,

                start_time = ?,

                end_time = ?,

                scheduled_at = ?

            WHERE id = ?
            `,
            [
                title,
                description || null,
                meetingType,
                status,
                roomId || null,
                startTime,
                endTime,
                startTime,
                id
            ]
        );


        const [updatedRows] =
            await db.execute(
                `
                SELECT

                    m.*,

                    CONCAT(
                        COALESCE(u.first_name, ''),
                        ' ',
                        COALESCE(u.last_name, '')
                    ) AS host,

                    u.username AS host_username,

                    u.email AS host_email

                FROM meetings m

                LEFT JOIN users u
                    ON u.id = m.host_id

                WHERE m.id = ?

                LIMIT 1
                `,
                [id]
            );


        return res.json({

            success: true,

            message:
                "Meeting updated successfully.",

            meeting:
                updatedRows[0]

        });

    } catch (error) {

        console.error(
            "UPDATE MEETING ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to update meeting."

        });

    }

}


router.put(
    "/:id",
    requireAuth,
    updateMeetingHandler
);


router.patch(
    "/:id",
    requireAuth,
    updateMeetingHandler
);


/*
=========================================================
APPROVE MEETING
=========================================================
PUT  /api/meetings/:id/approve
PATCH /api/meetings/:id/approve
=========================================================
*/

async function approveMeetingHandler(
    req,
    res
) {

    try {

        if (!isAdmin(req)) {

            return res.status(403).json({

                success: false,

                message:
                    "Only administrators can approve meetings."

            });

        }


        const id =
            Number(
                req.params.id
            );


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting ID."

            });

        }


        const [result] =
            await db.execute(
                `
                UPDATE meetings

                SET
                    status = 'approved'

                WHERE id = ?
                `,
                [id]
            );


        if (
            result.affectedRows === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Meeting not found."

            });

        }


        return res.json({

            success: true,

            message:
                "Meeting approved successfully."

        });

    } catch (error) {

        console.error(
            "APPROVE MEETING ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to approve meeting."

        });

    }

}


router.put(
    "/:id/approve",
    requireAuth,
    approveMeetingHandler
);


router.patch(
    "/:id/approve",
    requireAuth,
    approveMeetingHandler
);


/*
=========================================================
CANCEL MEETING
=========================================================
PUT   /api/meetings/:id/cancel
PATCH /api/meetings/:id/cancel
=========================================================
*/

async function cancelMeetingHandler(
    req,
    res
) {

    try {

        const id =
            Number(
                req.params.id
            );


        const [rows] =
            await db.execute(
                `
                SELECT

                    id,
                    host_id,
                    status,
                    room_id

                FROM meetings

                WHERE id = ?

                LIMIT 1
                `,
                [id]
            );


        if (!rows.length) {

            return res.status(404).json({

                success: false,

                message:
                    "Meeting not found."

            });

        }


        const meeting =
            rows[0];


        if (
            !canManageMeeting(
                req,
                meeting
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "You cannot cancel this meeting."

            });

        }


        if (
            String(
                meeting.status
            ).toLowerCase() ===
            "completed"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "A completed meeting cannot be cancelled."

            });

        }


        await db.execute(
            `
            UPDATE meetings

            SET
                status = 'cancelled'

            WHERE id = ?
            `,
            [id]
        );


        return res.json({

            success: true,

            message:
                "Meeting cancelled successfully.",

            meeting_id:
                id,

            room_id:
                meeting.room_id

        });

    } catch (error) {

        console.error(
            "CANCEL MEETING ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to cancel meeting."

        });

    }

}


router.put(
    "/:id/cancel",
    requireAuth,
    cancelMeetingHandler
);


router.patch(
    "/:id/cancel",
    requireAuth,
    cancelMeetingHandler
);


/*
=========================================================
UPDATE STATUS
=========================================================
PUT /api/meetings/:id/status

pending
approved
ongoing
completed
cancelled
=========================================================
*/

async function updateMeetingStatusHandler(
    req,
    res
) {

    try {

        const id =
            Number(
                req.params.id
            );


        const status =
            String(
                req.body?.status || ""
            )
                .trim()
                .toLowerCase();


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting ID."

            });

        }


        const allowedStatuses = [

            "pending",
            "approved",
            "ongoing",
            "completed",
            "cancelled"

        ];


        if (
            !allowedStatuses.includes(
                status
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting status."

            });

        }


        const [rows] =
            await db.execute(
                `
                SELECT

                    id,
                    host_id,
                    status,
                    room_id

                FROM meetings

                WHERE id = ?

                LIMIT 1
                `,
                [id]
            );


        if (!rows.length) {

            return res.status(404).json({

                success: false,

                message:
                    "Meeting not found."

            });

        }


        const meeting =
            rows[0];


        if (
            !canManageMeeting(
                req,
                meeting
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "You cannot modify this meeting."

            });

        }


        /*
        -------------------------------------------------
        Completed/cancelled meetings are closed.
        -------------------------------------------------
        */

        const currentStatus =
            String(
                meeting.status || ""
            )
                .toLowerCase();


        if (
            [
                "completed",
                "cancelled"
            ].includes(
                currentStatus
            ) &&
            status !== currentStatus
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "This meeting is already closed."

            });

        }


        await db.execute(
            `
            UPDATE meetings

            SET

                status = ?,

                start_time =
                    CASE

                        WHEN
                            ? = 'ongoing'
                            AND start_time IS NULL

                        THEN CURRENT_TIMESTAMP

                        ELSE start_time

                    END,

                end_time =
                    CASE

                        WHEN
                            ? = 'completed'

                        THEN CURRENT_TIMESTAMP

                        ELSE end_time

                    END

            WHERE id = ?
            `,
            [
                status,
                status,
                status,
                id
            ]
        );


        return res.json({

            success: true,

            message:
                `Meeting status changed to ${status}.`,

            status,

            meeting_id:
                id,

            room_id:
                meeting.room_id

        });

    } catch (error) {

        console.error(
            "UPDATE MEETING STATUS ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to update meeting status."

        });

    }

}


router.put(
    "/:id/status",
    requireAuth,
    updateMeetingStatusHandler
);


router.patch(
    "/:id/status",
    requireAuth,
    updateMeetingStatusHandler
);


/*
=========================================================
END MEETING
=========================================================
POST /api/meetings/:id/end
PUT  /api/meetings/:id/end
PATCH /api/meetings/:id/end
=========================================================
*/

async function endMeetingHandler(
    req,
    res
) {

    try {

        const id =
            Number(
                req.params.id
            );


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid meeting ID."

            });

        }


        const [rows] =
            await db.execute(
                `
                SELECT

                    id,
                    host_id,
                    status,
                    room_id

                FROM meetings

                WHERE id = ?

                LIMIT 1
                `,
                [id]
            );


        if (!rows.length) {

            return res.status(404).json({

                success: false,

                message:
                    "Meeting not found."

            });

        }


        const meeting =
            rows[0];


        if (
            !canManageMeeting(
                req,
                meeting
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "You cannot end this meeting."

            });

        }


        if (
            String(
                meeting.status
            ).toLowerCase() ===
            "completed"
        ) {

            return res.json({

                success: true,

                message:
                    "Meeting is already ended.",

                status:
                    "completed"

            });

        }


        await db.execute(
            `
            UPDATE meetings

            SET

                status = 'completed',

                end_time =
                    CURRENT_TIMESTAMP

            WHERE id = ?
            `,
            [id]
        );


        return res.json({

            success: true,

            message:
                "Meeting ended successfully.",

            status:
                "completed",

            meeting_id:
                id,

            room_id:
                meeting.room_id

        });

    } catch (error) {

        console.error(
            "END MEETING ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to end meeting."

        });

    }

}


router.post(
    "/:id/end",
    requireAuth,
    endMeetingHandler
);


router.put(
    "/:id/end",
    requireAuth,
    endMeetingHandler
);


router.patch(
    "/:id/end",
    requireAuth,
    endMeetingHandler
);


/*
=========================================================
DELETE MEETING
=========================================================
DELETE /api/meetings/:id
=========================================================
*/

router.delete(
    "/:id",
    requireAuth,
    async (req, res) => {

        try {

            if (!isAdmin(req)) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Only administrators can delete meetings."

                });

            }


            const id =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(id) ||
                id <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid meeting ID."

                });

            }


            const [result] =
                await db.execute(
                    `
                    DELETE FROM meetings
                    WHERE id = ?
                    `,
                    [id]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Meeting not found."

                });

            }


            return res.json({

                success: true,

                message:
                    "Meeting deleted successfully."

            });

        } catch (error) {

            console.error(
                "DELETE MEETING ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to delete meeting."

            });

        }

    }
);


/*
=========================================================
EXPORT
=========================================================
*/

module.exports =
    router;