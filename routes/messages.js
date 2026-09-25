"use strict";

const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db/connection");

const router = express.Router();


/* =====================================================
   AUTH
===================================================== */

function requireAuth(req, res, next) {

    try {

        const header =
            req.headers.authorization;


        if (
            !header ||
            !header.startsWith("Bearer ")
        ) {

            return res.status(401).json({

                success: false,

                message:
                    "Authentication token required."

            });

        }


        const token =
            header.substring(7);


        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );


        req.user =
            decoded;


        if (!req.user.id) {

            return res.status(401).json({

                success: false,

                message:
                    "Invalid token."

            });

        }


        next();

    } catch (error) {

        console.error(
            "Message auth error:",
            error.message
        );


        return res.status(401).json({

            success: false,

            message:
                "Invalid or expired token."

        });

    }

}


/* =====================================================
   GET CONVERSATIONS
   GET /api/messages/conversations
===================================================== */

router.get(
    "/conversations",
    requireAuth,
    async (req, res) => {

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT

                        c.id,

                        c.conversation_type,

                        c.title,

                        c.created_by,

                        c.created_at,

                        c.updated_at,

                        (
                            SELECT
                                m.message

                            FROM messages m

                            WHERE
                                m.conversation_id = c.id

                            ORDER BY
                                m.created_at DESC

                            LIMIT 1

                        ) AS last_message,


                        (
                            SELECT
                                m.created_at

                            FROM messages m

                            WHERE
                                m.conversation_id = c.id

                            ORDER BY
                                m.created_at DESC

                            LIMIT 1

                        ) AS last_message_at,


                        (
                            SELECT
                                COUNT(*)

                            FROM messages m

                            WHERE
                                m.conversation_id = c.id

                                AND m.sender_id != ?

                                AND m.is_read = 0

                        ) AS unread_count,


                        (
                            SELECT
                                u.id

                            FROM conversation_participants cp2

                            INNER JOIN users u
                                ON u.id = cp2.user_id

                            WHERE
                                cp2.conversation_id = c.id

                                AND cp2.user_id != ?

                            LIMIT 1

                        ) AS other_user_id,


                        (
                            SELECT
                                COALESCE(
                                    NULLIF(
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
                                        ),
                                        ' '
                                    ),
                                    u.username
                                )

                            FROM conversation_participants cp2

                            INNER JOIN users u
                                ON u.id = cp2.user_id

                            WHERE
                                cp2.conversation_id = c.id

                                AND cp2.user_id != ?

                            LIMIT 1

                        ) AS other_user_name,


                        (
                            SELECT
                                u.role

                            FROM conversation_participants cp2

                            INNER JOIN users u
                                ON u.id = cp2.user_id

                            WHERE
                                cp2.conversation_id = c.id

                                AND cp2.user_id != ?

                            LIMIT 1

                        ) AS role

                    FROM conversations c

                    INNER JOIN conversation_participants cp
                        ON cp.conversation_id = c.id

                    WHERE
                        cp.user_id = ?

                    ORDER BY
                        COALESCE(
                            last_message_at,
                            c.updated_at
                        ) DESC
                    `,
                    [
                        req.user.id,
                        req.user.id,
                        req.user.id,
                        req.user.id,
                        req.user.id
                    ]
                );


            return res.json({

                success: true,

                conversations:
                    rows.map(
                        row => ({

                            ...row,

                            name:
                                row.other_user_name ||
                                row.title ||
                                "Conversation",

                            participant_name:
                                row.other_user_name

                        })
                    )

            });

        } catch (error) {

            console.error(
                "GET /api/messages/conversations ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load conversations."

            });

        }

    }
);


/* =====================================================
   CREATE CONVERSATION
   POST /api/messages/conversations
===================================================== */

router.post(
    "/conversations",
    requireAuth,
    async (req, res) => {

        const connection =
            await db.getConnection();


        try {

            await connection.beginTransaction();


            const participantId =
                Number(
                    req.body.participant_id
                );


            const message =
                String(
                    req.body.message ||
                    ""
                ).trim();


            if (
                !Number.isInteger(
                    participantId
                ) ||
                participantId <= 0
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "Participant is required."

                });

            }


            if (!message) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "Message is required."

                });

            }


            if (
                participantId ===
                Number(req.user.id)
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "You cannot message yourself."

                });

            }


            /*
             * Verify recipient.
             */

            const [users] =
                await connection.execute(
                    `
                    SELECT
                        id,
                        role,
                        account_status

                    FROM users

                    WHERE id = ?

                    LIMIT 1
                    `,
                    [participantId]
                );


            if (!users.length) {

                await connection.rollback();

                connection.release();

                return res.status(404).json({

                    success: false,

                    message:
                        "User not found."

                });

            }


            const recipient =
                users[0];


            const recipientRole =
                String(
                    recipient.role ||
                    ""
                ).toLowerCase();


            /*
             * Student can only initiate
             * conversation with faculty/staff/admin.
             */

            if (
                String(
                    req.user.role ||
                    ""
                ).toLowerCase() === "student"

                &&

                ![
                    "faculty",
                    "staff",
                    "admin"
                ].includes(
                    recipientRole
                )
            ) {

                await connection.rollback();

                connection.release();

                return res.status(403).json({

                    success: false,

                    message:
                        "Students can only message faculty or staff."

                });

            }


            /*
             * Check if private conversation
             * already exists.
             */

            const [existing] =
                await connection.execute(
                    `
                    SELECT
                        c.id

                    FROM conversations c

                    INNER JOIN conversation_participants cp1
                        ON cp1.conversation_id = c.id

                    INNER JOIN conversation_participants cp2
                        ON cp2.conversation_id = c.id

                    WHERE
                        c.conversation_type = 'private'

                        AND cp1.user_id = ?

                        AND cp2.user_id = ?

                    LIMIT 1
                    `,
                    [
                        req.user.id,
                        participantId
                    ]
                );


            let conversationId;


            if (existing.length) {

                conversationId =
                    existing[0].id;

            } else {

                /*
                 * Create conversation.
                 */

                const [result] =
                    await connection.execute(
                        `
                        INSERT INTO conversations
                        (
                            conversation_type,
                            title,
                            created_by
                        )
                        VALUES
                        (
                            'private',
                            NULL,
                            ?
                        )
                        `,
                        [req.user.id]
                    );


                conversationId =
                    result.insertId;


                /*
                 * Add creator.
                 */

                await connection.execute(
                    `
                    INSERT INTO conversation_participants
                    (
                        conversation_id,
                        user_id
                    )
                    VALUES
                    (
                        ?,
                        ?
                    )
                    `,
                    [
                        conversationId,
                        req.user.id
                    ]
                );


                /*
                 * Add recipient.
                 */

                await connection.execute(
                    `
                    INSERT INTO conversation_participants
                    (
                        conversation_id,
                        user_id
                    )
                    VALUES
                    (
                        ?,
                        ?
                    )
                    `,
                    [
                        conversationId,
                        participantId
                    ]
                );

            }


            /*
             * Insert first message.
             */

            const [messageResult] =
                await connection.execute(
                    `
                    INSERT INTO messages
                    (
                        conversation_id,
                        sender_id,
                        message,
                        message_type,
                        is_read
                    )
                    VALUES
                    (
                        ?,
                        ?,
                        ?,
                        'text',
                        0
                    )
                    `,
                    [
                        conversationId,
                        req.user.id,
                        message
                    ]
                );


            /*
             * Update conversation time.
             */

            await connection.execute(
                `
                UPDATE conversations

                SET
                    updated_at =
                        CURRENT_TIMESTAMP

                WHERE
                    id = ?
                `,
                [
                    conversationId
                ]
            );


            await connection.commit();


            connection.release();


            return res.status(201).json({

                success: true,

                message:
                    "Conversation created successfully.",

                conversation_id:
                    conversationId,

                conversation: {

                    id:
                        conversationId

                },

                message_id:
                    messageResult.insertId

            });

        } catch (error) {

            try {

                await connection.rollback();

            } catch (_) {}


            connection.release();


            console.error(
                "POST /api/messages/conversations ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to create conversation.",

                code:
                    error.code,

                sqlMessage:
                    error.sqlMessage

            });

        }

    }
);


/* =====================================================
   SEND NEW MESSAGE
   POST /api/messages

   COMPATIBILITY ROUTE FOR FACULTY
===================================================== */

router.post(
    "/",
    requireAuth,
    async (req, res) => {

        const connection =
            await db.getConnection();


        try {

            await connection.beginTransaction();


            /*
            -------------------------------------------------
            RECIPIENT
            -------------------------------------------------
            */

            const recipientId =
                Number(
                    req.body?.recipient_id ||
                    req.body?.participant_id ||
                    req.body?.receiver_id ||
                    req.body?.user_id
                );


            /*
            -------------------------------------------------
            MESSAGE
            -------------------------------------------------
            */

            const message =
                String(
                    req.body?.message ||
                    req.body?.content ||
                    req.body?.text ||
                    ""
                ).trim();


            const messageType =
                String(
                    req.body?.message_type ||
                    "text"
                ).trim();


            /*
            -------------------------------------------------
            VALIDATION
            -------------------------------------------------
            */

            if (
                !Number.isInteger(
                    recipientId
                ) ||
                recipientId <= 0
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "Recipient is required."

                });

            }


            if (!message) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "Message is required."

                });

            }


            if (
                recipientId ===
                Number(req.user.id)
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "You cannot message yourself."

                });

            }


            /*
            -------------------------------------------------
            MESSAGE TYPE
            -------------------------------------------------
            */

            const allowedTypes = [

                "text",
                "image",
                "file",
                "system"

            ];


            if (
                !allowedTypes.includes(
                    messageType
                )
            ) {

                await connection.rollback();

                connection.release();

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid message type."

                });

            }


            /*
            -------------------------------------------------
            VERIFY RECIPIENT
            -------------------------------------------------
            */

            const [users] =
                await connection.execute(
                    `
                    SELECT

                        id,

                        username,

                        first_name,

                        last_name,

                        role,

                        account_status

                    FROM users

                    WHERE id = ?

                    LIMIT 1
                    `,
                    [
                        recipientId
                    ]
                );


            if (!users.length) {

                await connection.rollback();

                connection.release();

                return res.status(404).json({

                    success: false,

                    message:
                        "Recipient not found."

                });

            }


            const recipient =
                users[0];


            /*
            -------------------------------------------------
            FACULTY / STUDENT MESSAGE RULE
            -------------------------------------------------

            Students can message:

                faculty
                staff
                admin

            Faculty can message:

                students
                faculty
                staff
                admin

            Admin/staff remain unrestricted.
            -------------------------------------------------
            */

            const senderRole =
                String(
                    req.user.role ||
                    ""
                ).toLowerCase();


            const recipientRole =
                String(
                    recipient.role ||
                    ""
                ).toLowerCase();


            if (
                senderRole ===
                "student"
                &&
                ![
                    "faculty",
                    "staff",
                    "admin"
                ].includes(
                    recipientRole
                )
            ) {

                await connection.rollback();

                connection.release();

                return res.status(403).json({

                    success: false,

                    message:
                        "Students can only message faculty or staff."

                });

            }


            /*
            -------------------------------------------------
            FIND PRIVATE CONVERSATION
            -------------------------------------------------
            */

            const [existing] =
                await connection.execute(
                    `
                    SELECT

                        c.id

                    FROM conversations c

                    INNER JOIN conversation_participants cp1

                        ON cp1.conversation_id =
                           c.id

                    INNER JOIN conversation_participants cp2

                        ON cp2.conversation_id =
                           c.id

                    WHERE

                        c.conversation_type =
                        'private'

                        AND cp1.user_id =
                        ?

                        AND cp2.user_id =
                        ?

                    LIMIT 1
                    `,
                    [
                        req.user.id,
                        recipientId
                    ]
                );


            let conversationId;


            /*
            -------------------------------------------------
            EXISTING CONVERSATION
            -------------------------------------------------
            */

            if (
                existing.length
            ) {

                conversationId =
                    existing[0].id;

            }


            /*
            -------------------------------------------------
            CREATE CONVERSATION
            -------------------------------------------------
            */

            else {

                const [conversationResult] =
                    await connection.execute(
                        `
                        INSERT INTO conversations
                        (
                            conversation_type,
                            title,
                            created_by
                        )
                        VALUES
                        (
                            'private',
                            NULL,
                            ?
                        )
                        `,
                        [
                            req.user.id
                        ]
                    );


                conversationId =
                    conversationResult.insertId;


                /*
                Creator participant
                */

                await connection.execute(
                    `
                    INSERT INTO conversation_participants
                    (
                        conversation_id,
                        user_id
                    )
                    VALUES
                    (
                        ?,
                        ?
                    )
                    `,
                    [
                        conversationId,
                        req.user.id
                    ]
                );


                /*
                Recipient participant
                */

                await connection.execute(
                    `
                    INSERT INTO conversation_participants
                    (
                        conversation_id,
                        user_id
                    )
                    VALUES
                    (
                        ?,
                        ?
                    )
                    `,
                    [
                        conversationId,
                        recipientId
                    ]
                );

            }


            /*
            -------------------------------------------------
            INSERT MESSAGE
            -------------------------------------------------
            */

            const [messageResult] =
                await connection.execute(
                    `
                    INSERT INTO messages
                    (
                        conversation_id,
                        sender_id,
                        message,
                        message_type,
                        is_read
                    )
                    VALUES
                    (
                        ?,
                        ?,
                        ?,
                        ?,
                        0
                    )
                    `,
                    [
                        conversationId,

                        req.user.id,

                        message,

                        messageType

                    ]
                );


            /*
            -------------------------------------------------
            UPDATE CONVERSATION
            -------------------------------------------------
            */

            await connection.execute(
                `
                UPDATE conversations

                SET
                    updated_at =
                        CURRENT_TIMESTAMP

                WHERE
                    id = ?
                `,
                [
                    conversationId
                ]
            );


            await connection.commit();


            connection.release();


            /*
            -------------------------------------------------
            RESPONSE
            -------------------------------------------------
            */

            return res.status(201).json({

                success: true,

                message:
                    "Message sent successfully.",

                conversation_id:
                    conversationId,

                conversation: {

                    id:
                        conversationId

                },

                message_id:
                    messageResult.insertId

            });


        } catch (error) {

            try {

                await connection.rollback();

            } catch (_) {}


            connection.release();


            console.error(
                "POST /api/messages ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to send message.",

                code:
                    error.code,

                sqlMessage:
                    error.sqlMessage

            });

        }

    }
);


/* =====================================================
   GET CONVERSATION MESSAGES
   GET /api/messages/conversations/:id
===================================================== */

router.get(
    "/conversations/:id",
    requireAuth,
    async (req, res) => {

        try {

            const conversationId =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(
                    conversationId
                ) ||
                conversationId <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid conversation."

                });

            }


            /*
             * Verify participant.
             */

            const [participants] =
                await db.execute(
                    `
                    SELECT
                        1

                    FROM conversation_participants

                    WHERE
                        conversation_id = ?

                        AND user_id = ?

                    LIMIT 1
                    `,
                    [
                        conversationId,
                        req.user.id
                    ]
                );


            if (!participants.length) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You are not a participant in this conversation."

                });

            }


            const [rows] =
                await db.execute(
                    `
                    SELECT

                        m.conversation_id,

                        m.sender_id,

                        m.message,

                        m.message_type,

                        m.file_url,

                        m.is_read,

                        m.created_at,

                        u.username,

                        u.first_name,

                        u.last_name,

                        u.role

                    FROM messages m

                    LEFT JOIN users u
                        ON u.id = m.sender_id

                    WHERE
                        m.conversation_id = ?

                    ORDER BY
                        m.created_at ASC
                    `,
                    [
                        conversationId
                    ]
                );


            return res.json({

                success: true,

                messages:
                    rows

            });

        } catch (error) {

            console.error(
                "GET conversation messages ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load messages."

            });

        }

    }
);


/* =====================================================
   SEND MESSAGE IN EXISTING CONVERSATION

   POST /api/messages/conversations/:id/messages
===================================================== */

router.post(
    "/conversations/:id/messages",
    requireAuth,
    async (req, res) => {

        try {

            const conversationId =
                Number(
                    req.params.id
                );


            const message =
                String(
                    req.body.message ||
                    ""
                ).trim();


            const messageType =
                req.body.message_type ||
                "text";


            if (
                !Number.isInteger(
                    conversationId
                ) ||
                conversationId <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid conversation."

                });

            }


            if (!message) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Message is required."

                });

            }


            const allowedTypes = [

                "text",
                "image",
                "file",
                "system"

            ];


            if (
                !allowedTypes.includes(
                    messageType
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid message type."

                });

            }


            const [participant] =
                await db.execute(
                    `
                    SELECT
                        1

                    FROM conversation_participants

                    WHERE
                        conversation_id = ?

                        AND user_id = ?

                    LIMIT 1
                    `,
                    [
                        conversationId,
                        req.user.id
                    ]
                );


            if (!participant.length) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You are not part of this conversation."

                });

            }


            const [result] =
                await db.execute(
                    `
                    INSERT INTO messages
                    (
                        conversation_id,
                        sender_id,
                        message,
                        message_type,
                        is_read
                    )
                    VALUES
                    (
                        ?,
                        ?,
                        ?,
                        ?,
                        0
                    )
                    `,
                    [
                        conversationId,
                        req.user.id,
                        message,
                        messageType
                    ]
                );


            /*
            -------------------------------------------------
            Update conversation timestamp
            -------------------------------------------------
            */

            await db.execute(
                `
                UPDATE conversations

                SET
                    updated_at =
                        CURRENT_TIMESTAMP

                WHERE
                    id = ?
                `,
                [
                    conversationId
                ]
            );


            return res.status(201).json({

                success: true,

                message:
                    "Message sent.",

                message_id:
                    result.insertId

            });

        } catch (error) {

            console.error(
                "POST message ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to send message.",

                code:
                    error.code,

                sqlMessage:
                    error.sqlMessage

            });

        }

    }
);


/* =====================================================
   MARK CONVERSATION READ

   PUT /api/messages/conversations/:id/read
===================================================== */

router.put(
    "/conversations/:id/read",
    requireAuth,
    async (req, res) => {

        try {

            const conversationId =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(
                    conversationId
                ) ||
                conversationId <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid conversation."

                });

            }


            const [participant] =
                await db.execute(
                    `
                    SELECT
                        1

                    FROM conversation_participants

                    WHERE
                        conversation_id = ?

                        AND user_id = ?

                    LIMIT 1
                    `,
                    [
                        conversationId,
                        req.user.id
                    ]
                );


            if (!participant.length) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You are not part of this conversation."

                });

            }


            await db.execute(
                `
                UPDATE messages

                SET
                    is_read = 1

                WHERE
                    conversation_id = ?

                    AND sender_id != ?

                    AND is_read = 0
                `,
                [
                    conversationId,
                    req.user.id
                ]
            );


            return res.json({

                success: true,

                message:
                    "Messages marked as read."

            });

        } catch (error) {

            console.error(
                "Mark messages read ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to mark messages as read."

            });

        }

    }
);


/* =====================================================
   EXPORT
===================================================== */

module.exports =
    router;