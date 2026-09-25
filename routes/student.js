"use strict";

const express = require("express");

const db = require("../db/connection");

const {
    authenticateToken
} = require("../middleware/auth");

const router = express.Router();

/*
=========================================================
STUDENT ROLE CHECK
=========================================================
*/

function requireStudent(req, res, next) {

    if (!req.user) {

        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });

    }

    const role = String(
        req.user.role || ""
    )
        .trim()
        .toLowerCase();

    if (role !== "student") {

        return res.status(403).json({
            success: false,
            message: "Student access required."
        });

    }

    next();

}


/*
=========================================================
AUTHENTICATION
=========================================================
*/

router.use(
    authenticateToken
);

router.use(
    requireStudent
);


/*
=========================================================
GET CURRENT STUDENT
=========================================================

GET /api/student/me
=========================================================
*/

router.get(
    "/me",
    async (req, res) => {

        try {

            const userId =
                req.user.id ||
                req.user.userId;


            if (!userId) {

                return res.status(401).json({
                    success: false,
                    message: "Invalid authentication user."
                });

            }


            const [rows] =
                await db.execute(
                    `
                    SELECT
                        id,
                        username,
                        email,
                        first_name,
                        last_name,
                        role,
                        campus,
                        department,
                        course,
                        year_level,
                        section,
                        student_id,
                        account_status,
                        email_verified,
                        avatar,
                        is_online,
                        last_seen,
                        created_at,
                        updated_at
                    FROM users
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [
                        userId
                    ]
                );


            if (!rows.length) {

                return res.status(404).json({
                    success: false,
                    message: "Student account not found."
                });

            }


            return res.json({

                success: true,

                user: rows[0]

            });

        } catch (error) {

            console.error(
                "GET /api/student/me:",
                error
            );


            return res.status(500).json({
                success: false,
                message: "Unable to load student account."
            });

        }

    }
);


/*
=========================================================
STUDENT STATISTICS
=========================================================

GET /api/student/statistics
=========================================================
*/

router.get(
    "/statistics",
    async (req, res) => {

        try {

            /*
            -------------------------------------------------
            ANNOUNCEMENTS
            -------------------------------------------------
            */

            let announcementsTotal = 0;

            try {

                const [
                    rows
                ] =
                    await db.execute(
                        `
                        SELECT
                            COUNT(*) AS total
                        FROM announcements
                        `
                    );


                announcementsTotal =
                    Number(
                        rows[0]?.total || 0
                    );

            } catch (error) {

                console.warn(
                    "Student announcement statistics unavailable:",
                    error.message
                );

            }


            /*
            -------------------------------------------------
            MEETINGS
            -------------------------------------------------
            */

            let meetingsTotal = 0;

            try {

                const [
                    rows
                ] =
                    await db.execute(
                        `
                        SELECT
                            COUNT(*) AS total
                        FROM meetings
                        WHERE
                            status IS NULL
                            OR status != 'cancelled'
                        `
                    );


                meetingsTotal =
                    Number(
                        rows[0]?.total || 0
                    );

            } catch (error) {

                console.warn(
                    "Student meeting statistics unavailable:",
                    error.message
                );

            }


            /*
            -------------------------------------------------
            FACULTY
            -------------------------------------------------
            */

            let facultyTotal = 0;

            try {

                const [
                    rows
                ] =
                    await db.execute(
                        `
                        SELECT
                            COUNT(*) AS total
                        FROM users
                        WHERE
                            role = 'faculty'
                            AND account_status = 'active'
                        `
                    );


                facultyTotal =
                    Number(
                        rows[0]?.total || 0
                    );

            } catch (error) {

                console.warn(
                    "Student faculty statistics unavailable:",
                    error.message
                );

            }


            /*
            -------------------------------------------------
            MESSAGES
            -------------------------------------------------
            */

            let messagesTotal = 0;

            try {

                const [
                    rows
                ] =
                    await db.execute(
                        `
                        SELECT
                            COUNT(*) AS total
                        FROM messages
                        WHERE
                            sender_id = ?
                            OR recipient_id = ?
                        `,
                        [
                            req.user.id,
                            req.user.id
                        ]
                    );


                messagesTotal =
                    Number(
                        rows[0]?.total || 0
                    );

            } catch (error) {

                console.warn(
                    "Student message statistics unavailable:",
                    error.message
                );

            }


            /*
            -------------------------------------------------
            RESPONSE
            -------------------------------------------------
            */

            return res.json({

                success: true,

                statistics: {

                    announcements:
                        announcementsTotal,

                    meetings:
                        meetingsTotal,

                    faculty:
                        facultyTotal,

                    messages:
                        messagesTotal

                }

            });

        } catch (error) {

            console.error(
                "GET /api/student/statistics:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load statistics."

            });

        }

    }
);


/*
=========================================================
FACULTY DIRECTORY
=========================================================

GET /api/student/faculty
=========================================================
*/

router.get(
    "/faculty",
    async (req, res) => {

        try {

            const search =
                String(
                    req.query.search || ""
                ).trim();


            let sql = `
                SELECT
                    id,
                    username,
                    email,
                    first_name,
                    last_name,
                    role,
                    campus,
                    department,
                    course,
                    avatar,
                    is_online,
                    last_seen
                FROM users
                WHERE
                    role = 'faculty'
                    AND account_status = 'active'
            `;


            const params = [];


            if (search) {

                sql += `
                    AND (
                        first_name LIKE ?
                        OR last_name LIKE ?
                        OR username LIKE ?
                        OR email LIKE ?
                        OR department LIKE ?
                        OR campus LIKE ?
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
                    value
                );

            }


            sql += `
                ORDER BY
                    first_name ASC,
                    last_name ASC
            `;


            const [
                rows
            ] =
                await db.execute(
                    sql,
                    params
                );


            return res.json({

                success: true,

                faculty:
                    rows

            });

        } catch (error) {

            console.error(
                "GET /api/student/faculty:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load faculty."

            });

        }

    }
);


/*
=========================================================
GET STUDENT PROFILE
=========================================================

GET /api/student/profile
=========================================================
*/

router.get(
    "/profile",
    async (req, res) => {

        try {

            const [
                rows
            ] =
                await db.execute(
                    `
                    SELECT
                        id,
                        username,
                        email,
                        first_name,
                        last_name,
                        role,
                        campus,
                        department,
                        course,
                        year_level,
                        section,
                        student_id,
                        account_status,
                        email_verified,
                        avatar
                    FROM users
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [
                        req.user.id
                    ]
                );


            if (!rows.length) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Student not found."

                });

            }


            return res.json({

                success: true,

                user:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "GET /api/student/profile:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load profile."

            });

        }

    }
);


/*
=========================================================
UPDATE STUDENT PROFILE
=========================================================

PUT /api/student/profile
=========================================================
*/

router.put(
    "/profile",
    async (req, res) => {

        try {

            const firstName =
                String(
                    req.body?.first_name || ""
                ).trim();


            const lastName =
                String(
                    req.body?.last_name || ""
                ).trim();


            if (
                !firstName ||
                !lastName
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "First name and last name are required."

                });

            }


            const campus =
                String(
                    req.body?.campus || ""
                ).trim();


            const department =
                String(
                    req.body?.department || ""
                ).trim();


            const course =
                String(
                    req.body?.course || ""
                ).trim();


            const yearLevel =
                String(
                    req.body?.year_level || ""
                ).trim();


            const section =
                String(
                    req.body?.section || ""
                ).trim();


            await db.execute(
                `
                UPDATE users
                SET
                    first_name = ?,
                    last_name = ?,
                    campus = ?,
                    department = ?,
                    course = ?,
                    year_level = ?,
                    section = ?
                WHERE id = ?
                `,
                [

                    firstName,

                    lastName,

                    campus,

                    department,

                    course,

                    yearLevel,

                    section,

                    req.user.id

                ]
            );


            /*
            -------------------------------------------------
            RETURN UPDATED USER
            -------------------------------------------------
            */

            const [
                rows
            ] =
                await db.execute(
                    `
                    SELECT
                        id,
                        username,
                        email,
                        first_name,
                        last_name,
                        role,
                        campus,
                        department,
                        course,
                        year_level,
                        section,
                        student_id,
                        account_status,
                        email_verified,
                        avatar
                    FROM users
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [
                        req.user.id
                    ]
                );


            return res.json({

                success: true,

                message:
                    "Profile updated successfully.",

                user:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "PUT /api/student/profile:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to update profile."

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