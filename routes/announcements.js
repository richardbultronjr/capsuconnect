"use strict";

const express = require("express");

const router = express.Router();

const db = require("../db/connection");

const {
    authenticateToken
} = require("../middleware/auth");

const {
    isAdmin,
    isFaculty
} = require("../middleware/permissions");


/*
=========================================================
AUTHENTICATION
=========================================================
*/

router.use(
    authenticateToken
);


/*
=========================================================
HELPERS
=========================================================
*/

function getUserId(req) {

    const possibleIds = [
        req.user?.id,
        req.user?.user_id,
        req.user?.userId,
        req.user?.sub
    ];

    for (const value of possibleIds) {

        const id = Number(value);

        if (
            Number.isInteger(id) &&
            id > 0
        ) {

            return id;

        }

    }

    return null;

}


/*
=========================================================
GET ROLE
=========================================================
*/

function getRole(req) {

    return String(
        req.user?.role || ""
    )
        .trim()
        .toLowerCase();

}


/*
=========================================================
CHECK USER EXISTS
=========================================================
*/

async function userExists(userId) {

    if (!userId) {

        return false;

    }

    const [rows] =
        await db.query(
            `
            SELECT
                id,
                username,
                email,
                first_name,
                last_name,
                role,
                account_status

            FROM users

            WHERE id = ?

            LIMIT 1
            `,
            [
                userId
            ]
        );

    return rows.length > 0;

}


/*
=========================================================
GET ANNOUNCEMENT
=========================================================
*/

async function getAnnouncementById(id) {

    const [rows] =
        await db.query(
            `
            SELECT

                a.id,

                a.title,

                a.content,

                a.author_id,

                a.priority,

                a.is_published,

                a.created_at,

                CONCAT(
                    COALESCE(u.first_name, ''),
                    ' ',
                    COALESCE(u.last_name, '')
                ) AS author,

                u.username AS author_username,

                u.email AS author_email,

                u.role AS author_role

            FROM announcements a

            LEFT JOIN users u
                ON u.id = a.author_id

            WHERE a.id = ?

            LIMIT 1
            `,
            [
                id
            ]
        );

    if (!rows.length) {

        return null;

    }

    return rows[0];

}


/*
=========================================================
GET ALL ANNOUNCEMENTS
=========================================================

GET /api/announcements

Faculty:
    READ

Admin:
    READ

Student:
    READ
=========================================================
*/

router.get(
    "/",
    async (req, res) => {

        try {

            const [rows] =
                await db.query(
                    `
                    SELECT

                        a.id,

                        a.title,

                        a.content,

                        a.author_id,

                        a.priority,

                        a.is_published,

                        a.created_at,

                        CONCAT(
                            COALESCE(u.first_name, ''),
                            ' ',
                            COALESCE(u.last_name, '')
                        ) AS author,

                        u.username AS author_username,

                        u.email AS author_email,

                        u.role AS author_role

                    FROM announcements a

                    LEFT JOIN users u
                        ON u.id = a.author_id

                    WHERE
                        a.is_published = 1

                    ORDER BY
                        a.created_at DESC
                    `
                );


            return res.json({

                success: true,

                announcements:
                    rows

            });

        } catch (error) {

            console.error(
                "================================================="
            );

            console.error(
                "GET /api/announcements ERROR"
            );

            console.error(
                error
            );

            console.error(
                "================================================="
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load announcements."

            });

        }

    }
);


/*
=========================================================
GET SINGLE ANNOUNCEMENT
=========================================================

GET /api/announcements/:id
=========================================================
*/

router.get(
    "/:id",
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
                        "Invalid announcement ID."

                });

            }


            const announcement =
                await getAnnouncementById(
                    id
                );


            if (!announcement) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Announcement not found."

                });

            }


            return res.json({

                success: true,

                announcement

            });

        } catch (error) {

            console.error(
                "GET single announcement ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load announcement."

            });

        }

    }
);


/*
=========================================================
CREATE ANNOUNCEMENT
=========================================================

POST /api/announcements

ADMIN:
    YES

FACULTY:
    YES

STUDENT:
    NO
=========================================================
*/

router.post(
    "/",
    async (req, res) => {

        try {

            console.log(
                "================================================="
            );

            console.log(
                "CREATE ANNOUNCEMENT"
            );

            console.log(
                "Authenticated user:",
                req.user
            );


            /*
            -------------------------------------------------
            ROLE
            -------------------------------------------------
            */

            const role =
                getRole(req);


            console.log(
                "User role:",
                role
            );


            if (
                role !== "admin" &&
                role !== "faculty"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Only administrators and faculty can create announcements."

                });

            }


            /*
            -------------------------------------------------
            USER ID
            -------------------------------------------------
            */

            const userId =
                getUserId(req);


            console.log(
                "Resolved user ID:",
                userId
            );


            if (!userId) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Unable to determine authenticated user."

                });

            }


            /*
            -------------------------------------------------
            VERIFY USER
            -------------------------------------------------
            */

            const exists =
                await userExists(
                    userId
                );


            console.log(
                "User exists:",
                exists
            );


            if (!exists) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Authenticated user does not exist."

                });

            }


            /*
            -------------------------------------------------
            TITLE
            -------------------------------------------------
            */

            const title =
                String(
                    req.body?.title || ""
                )
                    .trim();


            /*
            -------------------------------------------------
            CONTENT
            -------------------------------------------------
            */

            const content =
                String(
                    req.body?.content || ""
                )
                    .trim();


            /*
            -------------------------------------------------
            PRIORITY
            -------------------------------------------------
            */

            const requestedPriority =
                String(
                    req.body?.priority ||
                    "normal"
                )
                    .trim()
                    .toLowerCase();


            const allowedPriority = [
                "low",
                "normal",
                "high",
                "urgent"
            ];


            const priority =
                allowedPriority.includes(
                    requestedPriority
                )
                    ? requestedPriority
                    : "normal";


            /*
            -------------------------------------------------
            PUBLISHED
            -------------------------------------------------
            */

            let isPublished = 1;


            if (
                req.body &&
                Object.prototype.hasOwnProperty.call(
                    req.body,
                    "is_published"
                )
            ) {

                const value =
                    req.body.is_published;


                if (
                    value === false ||
                    value === 0 ||
                    value === "0" ||
                    value === "false"
                ) {

                    isPublished = 0;

                } else {

                    isPublished = 1;

                }

            }


            console.log(
                "Announcement data:",
                {
                    title,
                    contentLength:
                        content.length,
                    priority,
                    isPublished,
                    authorId:
                        userId
                }
            );


            /*
            -------------------------------------------------
            VALIDATION
            -------------------------------------------------
            */

            if (!title) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement title is required."

                });

            }


            if (
                title.length > 255
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement title must not exceed 255 characters."

                });

            }


            if (!content) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement content is required."

                });

            }


            /*
            -------------------------------------------------
            INSERT
            -------------------------------------------------
            */

            console.log(
                "Executing announcement INSERT..."
            );


            const [result] =
                await db.query(
                    `
                    INSERT INTO announcements
                    (
                        title,
                        content,
                        author_id,
                        priority,
                        is_published
                    )

                    VALUES
                    (
                        ?,
                        ?,
                        ?,
                        ?,
                        ?
                    )
                    `,
                    [
                        title,
                        content,
                        userId,
                        priority,
                        isPublished
                    ]
                );


            console.log(
                "INSERT SUCCESS"
            );


            console.log(
                "New announcement ID:",
                result.insertId
            );


            /*
            -------------------------------------------------
            GET CREATED ANNOUNCEMENT
            -------------------------------------------------
            */

            const announcement =
                await getAnnouncementById(
                    result.insertId
                );


            if (!announcement) {

                console.error(
                    "Announcement was inserted but could not be retrieved."
                );


                return res.status(500).json({

                    success: false,

                    message:
                        "Announcement was created but could not be loaded."

                });

            }


            console.log(
                "CREATE ANNOUNCEMENT SUCCESS"
            );


            console.log(
                "================================================="
            );


            return res.status(201).json({

                success: true,

                message:
                    "Announcement created successfully.",

                announcement

            });

        } catch (error) {

            console.error(
                "================================================="
            );

            console.error(
                "CREATE ANNOUNCEMENT DATABASE ERROR"
            );

            console.error(
                "Message:",
                error.message
            );

            console.error(
                "Code:",
                error.code
            );

            console.error(
                "SQL State:",
                error.sqlState
            );

            console.error(
                "SQL Message:",
                error.sqlMessage
            );

            console.error(
                "Full error:",
                error
            );

            console.error(
                "================================================="
            );


            /*
            -------------------------------------------------
            FRIENDLY DATABASE ERRORS
            -------------------------------------------------
            */

            if (
                error.code ===
                "ER_NO_REFERENCED_ROW_2"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "The authenticated faculty account is not valid."

                });

            }


            if (
                error.code ===
                "ER_BAD_FIELD_ERROR"
            ) {

                return res.status(500).json({

                    success: false,

                    message:
                        "Announcement database structure does not match the application."

                });

            }


            if (
                error.code ===
                "ER_DATA_TOO_LONG"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement data is too long."

                });

            }


            if (
                error.code ===
                "ER_TRUNCATED_WRONG_VALUE"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "One of the announcement values has an invalid format."

                });

            }


            return res.status(500).json({

                success: false,

                message:
                    "Unable to create announcement."

            });

        }

    }
);


/*
=========================================================
UPDATE ANNOUNCEMENT
=========================================================

PUT /api/announcements/:id

ADMIN:
    Can edit ANY announcement.

FACULTY:
    Can edit OWN announcements only.
=========================================================
*/

router.put(
    "/:id",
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
                        "Invalid announcement ID."

                });

            }


            const userId =
                getUserId(req);


            if (!userId) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid authenticated user."

                });

            }


            const role =
                getRole(req);


            if (
                role !== "admin" &&
                role !== "faculty"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You do not have permission to edit announcements."

                });

            }


            /*
            -------------------------------------------------
            GET EXISTING
            -------------------------------------------------
            */

            const existing =
                await getAnnouncementById(
                    id
                );


            if (!existing) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Announcement not found."

                });

            }


            /*
            -------------------------------------------------
            FACULTY OWNERSHIP
            -------------------------------------------------
            */

            if (
                role === "faculty" &&
                Number(
                    existing.author_id
                ) !==
                Number(userId)
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Faculty can only edit their own announcements."

                });

            }


            /*
            -------------------------------------------------
            VALUES
            -------------------------------------------------
            */

            const title =
                String(
                    req.body?.title ??
                    existing.title ??
                    ""
                )
                    .trim();


            const content =
                String(
                    req.body?.content ??
                    existing.content ??
                    ""
                )
                    .trim();


            const requestedPriority =
                String(
                    req.body?.priority ??
                    existing.priority ??
                    "normal"
                )
                    .trim()
                    .toLowerCase();


            const allowedPriority = [
                "low",
                "normal",
                "high",
                "urgent"
            ];


            const priority =
                allowedPriority.includes(
                    requestedPriority
                )
                    ? requestedPriority
                    : "normal";


            let isPublished =
                Number(
                    existing.is_published
                )
                    ? 1
                    : 0;


            if (
                Object.prototype.hasOwnProperty.call(
                    req.body || {},
                    "is_published"
                )
            ) {

                const value =
                    req.body.is_published;


                isPublished =
                    (
                        value === true ||
                        value === 1 ||
                        value === "1" ||
                        value === "true"
                    )
                        ? 1
                        : 0;

            }


            if (!title) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement title is required."

                });

            }


            if (
                title.length > 255
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement title must not exceed 255 characters."

                });

            }


            if (!content) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Announcement content is required."

                });

            }


            /*
            -------------------------------------------------
            UPDATE
            -------------------------------------------------
            */

            await db.query(
                `
                UPDATE announcements

                SET

                    title = ?,

                    content = ?,

                    priority = ?,

                    is_published = ?

                WHERE id = ?
                `,
                [
                    title,
                    content,
                    priority,
                    isPublished,
                    id
                ]
            );


            const updated =
                await getAnnouncementById(
                    id
                );


            return res.json({

                success: true,

                message:
                    "Announcement updated successfully.",

                announcement:
                    updated

            });

        } catch (error) {

            console.error(
                "================================================="
            );

            console.error(
                "UPDATE ANNOUNCEMENT ERROR"
            );

            console.error(
                error
            );

            console.error(
                "================================================="
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to update announcement."

            });

        }

    }
);


/*
=========================================================
DELETE ANNOUNCEMENT
=========================================================

DELETE /api/announcements/:id

ADMIN:
    Can delete ANY.

FACULTY:
    Can delete OWN only.
=========================================================
*/

router.delete(
    "/:id",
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
                        "Invalid announcement ID."

                });

            }


            const userId =
                getUserId(req);


            if (!userId) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid authenticated user."

                });

            }


            const role =
                getRole(req);


            if (
                role !== "admin" &&
                role !== "faculty"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You do not have permission to delete announcements."

                });

            }


            const existing =
                await getAnnouncementById(
                    id
                );


            if (!existing) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Announcement not found."

                });

            }


            /*
            -------------------------------------------------
            FACULTY OWNERSHIP
            -------------------------------------------------
            */

            if (
                role === "faculty" &&
                Number(
                    existing.author_id
                ) !==
                Number(userId)
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Faculty can only delete their own announcements."

                });

            }


            /*
            -------------------------------------------------
            DELETE
            -------------------------------------------------
            */

            await db.query(
                `
                DELETE FROM announcements

                WHERE id = ?
                `,
                [
                    id
                ]
            );


            return res.json({

                success: true,

                message:
                    "Announcement deleted successfully."

            });

        } catch (error) {

            console.error(
                "================================================="
            );

            console.error(
                "DELETE ANNOUNCEMENT ERROR"
            );

            console.error(
                error
            );

            console.error(
                "================================================="
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to delete announcement."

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