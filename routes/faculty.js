"use strict";


const express = require("express");

const db = require("../db/connection");

const {
    authenticateToken,
    requireFaculty
} = require("../middleware/auth");

const router = express.Router();


/*
=========================================================
FACULTY ROUTER
=========================================================

Mounted in server.js as:

app.use(
    "/api/faculty",
    facultyRoutes
);

Therefore:

GET /api/faculty/me
GET /api/faculty/statistics
GET /api/faculty/announcements
GET /api/faculty/students
GET /api/faculty/profile
PUT /api/faculty/profile

Meetings intentionally use the existing:

/api/meetings

=========================================================
*/


/*
=========================================================
AUTHENTICATION
=========================================================
*/

router.use(
    authenticateToken
);

router.use(
    requireFaculty
);


/*
=========================================================
HELPER
=========================================================
*/

function clean(value) {

    return String(
        value ?? ""
    ).trim();

}


/*
=========================================================
CURRENT FACULTY
GET /api/faculty/me
=========================================================
*/

router.get(
    "/me",
    async (req, res) => {

        try {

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
                        req.user.id
                    ]
                );


            if (!rows.length) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Faculty account not found."

                });

            }


            const user =
                rows[0];


            if (
                String(
                    user.role
                ).toLowerCase() !== "faculty"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Faculty account required."

                });

            }


            return res.json({

                success: true,

                user

            });

        } catch (error) {

            console.error(
                "GET /api/faculty/me ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load faculty account."

            });

        }

    }
);


/*
=========================================================
STATISTICS
GET /api/faculty/statistics
=========================================================
*/

router.get(
    "/statistics",
    async (req, res) => {

        let announcements = 0;

        let meetings = 0;

        let students = 0;

        let messages = 0;


        /*
        -------------------------------------------------
        ANNOUNCEMENTS
        -------------------------------------------------
        */

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT COUNT(*) AS total
                    FROM announcements
                    `
                );


            announcements =
                Number(
                    rows[0]?.total || 0
                );

        } catch (error) {

            console.warn(
                "Faculty announcement statistics unavailable:",
                error.message
            );

        }


        /*
        -------------------------------------------------
        MEETINGS
        -------------------------------------------------
        */

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT COUNT(*) AS total
                    FROM meetings
                    WHERE
                        status IS NULL
                        OR status <> 'cancelled'
                    `
                );


            meetings =
                Number(
                    rows[0]?.total || 0
                );

        } catch (error) {

            console.warn(
                "Faculty meeting statistics unavailable:",
                error.message
            );

        }


        /*
        -------------------------------------------------
        STUDENTS
        -------------------------------------------------
        */

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT COUNT(*) AS total
                    FROM users
                    WHERE
                        role = 'student'
                        AND account_status = 'active'
                    `
                );


            students =
                Number(
                    rows[0]?.total || 0
                );

        } catch (error) {

            console.warn(
                "Faculty student statistics unavailable:",
                error.message
            );

        }


        /*
        -------------------------------------------------
        MESSAGES
        -------------------------------------------------
        */

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT COUNT(*) AS total
                    FROM messages
                    WHERE sender_id = ?
                    `,
                    [
                        req.user.id
                    ]
                );


            messages =
                Number(
                    rows[0]?.total || 0
                );

        } catch (error) {

            /*
            Messages may not exist yet.
            Do not make dashboard fail.
            */

            console.warn(
                "Faculty message statistics unavailable:",
                error.message
            );

        }


        return res.json({

            success: true,

            statistics: {

                announcements,

                meetings,

                students,

                messages

            }

        });

    }
);


/*
=========================================================
ANNOUNCEMENTS
READ ONLY
GET /api/faculty/announcements

Faculty can READ announcements.

Faculty cannot create/update/delete them here.
=========================================================
*/

router.get(
    "/announcements",
    async (req, res) => {

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT

                        a.id,

                        a.title,

                        a.content,

                        a.author_id,

                        a.created_at,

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
                                ''
                            ),
                            u.username,
                            'CAPSU'
                        ) AS author

                    FROM announcements AS a

                    LEFT JOIN users AS u
                        ON u.id = a.author_id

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
                "GET /api/announcements ERROR:",
                error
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
STUDENTS
GET /api/faculty/students

Faculty can view active students.
=========================================================
*/

router.get(
    "/students",
    async (req, res) => {

        try {

            const search =
                clean(
                    req.query.search
                );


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

                    year_level,

                    section,

                    student_id,

                    account_status,

                    email_verified,

                    avatar,

                    created_at

                FROM users

                WHERE
                    role = 'student'

                    AND account_status = 'active'
            `;


            const params = [];


            if (search) {

                sql += `
                    AND (
                        username LIKE ?
                        OR email LIKE ?
                        OR first_name LIKE ?
                        OR last_name LIKE ?
                        OR student_id LIKE ?
                        OR course LIKE ?
                        OR department LIKE ?
                        OR section LIKE ?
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
                    value,
                    value
                );

            }


            sql += `
                ORDER BY
                    first_name ASC,
                    last_name ASC
            `;


            const [rows] =
                await db.execute(
                    sql,
                    params
                );


            return res.json({

                success: true,

                students:
                    rows

            });

        } catch (error) {

            console.error(
                "GET /api/faculty/students ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load students."

            });

        }

    }
);


/*
=========================================================
PROFILE
GET /api/faculty/profile
=========================================================
*/

router.get(
    "/profile",
    async (req, res) => {

        try {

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
                        req.user.id
                    ]
                );


            if (!rows.length) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Faculty profile not found."

                });

            }


            return res.json({

                success: true,

                user:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "GET /api/faculty/profile ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load faculty profile."

            });

        }

    }
);


/*
=========================================================
UPDATE PROFILE
PUT /api/faculty/profile
=========================================================
*/

router.put(
    "/profile",
    async (req, res) => {

        try {

            const firstName =
                clean(
                    req.body?.first_name
                );


            const lastName =
                clean(
                    req.body?.last_name
                );


            const campus =
                clean(
                    req.body?.campus
                );


            const department =
                clean(
                    req.body?.department
                );


            const course =
                clean(
                    req.body?.course
                );


            const yearLevel =
                clean(
                    req.body?.year_level
                );


            const section =
                clean(
                    req.body?.section
                );


            /*
            -------------------------------------------------
            REQUIRED
            -------------------------------------------------
            */

            if (!firstName) {

                return res.status(400).json({

                    success: false,

                    message:
                        "First name is required."

                });

            }


            if (!lastName) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Last name is required."

                });

            }


            /*
            -------------------------------------------------
            UPDATE
            -------------------------------------------------
            */

            const [result] =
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

                    AND role = 'faculty'
                    `,
                    [

                        firstName,

                        lastName,

                        campus || null,

                        department || null,

                        course || null,

                        yearLevel || null,

                        section || null,

                        req.user.id

                    ]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Faculty account not found."

                });

            }


            /*
            -------------------------------------------------
            GET UPDATED PROFILE
            -------------------------------------------------
            */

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
                        req.user.id
                    ]
                );


            return res.json({

                success: true,

                message:
                    "Faculty profile updated successfully.",

                user:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "PUT /api/faculty/profile ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to update faculty profile."

            });

        }

    }
);

/*
=========================================================
GET FACULTY CLASS LIST
=========================================================

Returns unique course / section combinations
from the users table.

Faculty can use this when creating meetings.

=========================================================
*/

/*
=========================================================
GET FACULTY COURSE LIST
=========================================================

GET /api/faculty/courses

Returns unique courses from active student accounts.

Example response:

{
    "success": true,
    "courses": [
        "BSCS",
        "BSIT",
        "BSED"
    ]
}

=========================================================
*/

/*
=========================================================
GET FACULTY COURSES
=========================================================

GET /api/faculty/courses

Returns unique courses belonging to active students.

Example response:

{
    "success": true,
    "courses": [
        "BSCS",
        "BSIT"
    ]
}

=========================================================
*/

/*
=========================================================
GET FACULTY COURSES
=========================================================
*/

/*
=========================================================
GET FACULTY COURSES
=========================================================
*/

router.get(
    "/courses",
    authenticateToken,
    requireFaculty,
    async (req, res) => {

        try {

            console.log(
                "GET /api/faculty/courses"
            );


            const [rows] =
                await db.query(`
                    SELECT DISTINCT
                        TRIM(course) AS course
                    FROM users
                    WHERE role = 'student'
                      AND course IS NOT NULL
                      AND TRIM(course) <> ''
                    ORDER BY course ASC
                `);


            console.log(
                "COURSES FROM DATABASE:",
                rows
            );


            const courses =
                rows
                    .map(
                        row =>
                            row.course
                    )
                    .filter(Boolean);


            return res.json({

                success: true,

                courses

            });


        } catch (error) {

            console.error(
                "GET COURSES MYSQL ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load courses.",

                error:
                    error.message,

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
EXPORT
=========================================================
*/

module.exports =
    router;