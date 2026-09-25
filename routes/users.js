"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");

const router = express.Router();

const db = require("../db/connection");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/auth");

console.log(
    "CAPSU Connect: users router loaded"
);


/*
=========================================================
ALLOWED ROLES
=========================================================
*/

const ALLOWED_ROLES = [
    "student",
    "faculty",
    "admin"
];


/*
=========================================================
ALLOWED ACCOUNT STATUSES
=========================================================
*/

const ALLOWED_STATUSES = [
    "pending",
    "active",
    "rejected",
    "suspended",
    "archived"
];


/*
=========================================================
GET USERS
GET /api/users
=========================================================

ADMIN ONLY
=========================================================
*/

router.get(
    "/",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const {
                search = "",
                role = "",
                status = ""
            } = req.query;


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
                    is_online,
                    last_seen,
                    created_at,
                    updated_at
                FROM users
                WHERE 1 = 1
            `;


            const params = [];


            /*
            -------------------------------------------------
            SEARCH
            -------------------------------------------------
            */

            if (
                String(search).trim()
            ) {

                sql += `
                    AND (
                        username LIKE ?
                        OR email LIKE ?
                        OR first_name LIKE ?
                        OR last_name LIKE ?
                        OR student_id LIKE ?
                        OR course LIKE ?
                        OR department LIKE ?
                    )
                `;


                const value =
                    `%${String(search).trim()}%`;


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


            /*
            -------------------------------------------------
            ROLE FILTER
            -------------------------------------------------
            */

            if (
                String(role).trim()
            ) {

                const cleanRole =
                    String(role)
                        .trim()
                        .toLowerCase();


                if (
                    !ALLOWED_ROLES.includes(
                        cleanRole
                    )
                ) {

                    return res.status(400).json({

                        success: false,

                        message:
                            "Invalid role filter."

                    });

                }


                sql += `
                    AND role = ?
                `;

                params.push(
                    cleanRole
                );

            }


            /*
            -------------------------------------------------
            STATUS FILTER
            -------------------------------------------------
            */

            if (
                String(status).trim()
            ) {

                const cleanStatus =
                    String(status)
                        .trim()
                        .toLowerCase();


                if (
                    !ALLOWED_STATUSES.includes(
                        cleanStatus
                    )
                ) {

                    return res.status(400).json({

                        success: false,

                        message:
                            "Invalid account status filter."

                    });

                }


                sql += `
                    AND account_status = ?
                `;

                params.push(
                    cleanStatus
                );

            }


            sql += `
                ORDER BY created_at DESC
            `;


            const [users] =
                await db.execute(
                    sql,
                    params
                );


            return res.json({

                success: true,

                users

            });

        } catch (error) {

            console.error(
                "GET /api/users ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load users."

            });

        }

    }
);


/*
=========================================================
USER STATISTICS
GET /api/users/statistics
=========================================================

ADMIN ONLY
=========================================================
*/

router.get(
    "/statistics",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const [rows] =
                await db.execute(`
                    SELECT

                        COUNT(*) AS total_users,

                        COALESCE(
                            SUM(
                                account_status = 'active'
                            ),
                            0
                        ) AS active_accounts,

                        COALESCE(
                            SUM(
                                account_status = 'pending'
                            ),
                            0
                        ) AS pending_accounts,

                        COALESCE(
                            SUM(
                                account_status = 'suspended'
                            ),
                            0
                        ) AS suspended_accounts,

                        COALESCE(
                            SUM(
                                account_status = 'rejected'
                            ),
                            0
                        ) AS rejected_accounts,

                        COALESCE(
                            SUM(
                                role = 'student'
                            ),
                            0
                        ) AS students,

                        COALESCE(
                            SUM(
                                role = 'faculty'
                            ),
                            0
                        ) AS faculty,

                        COALESCE(
                            SUM(
                                role = 'admin'
                            ),
                            0
                        ) AS administrators

                    FROM users
                `);


            return res.json({

                success: true,

                statistics:
                    rows[0] || {}

            });

        } catch (error) {

            console.error(
                "GET /api/users/statistics ERROR:",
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
GET PENDING STUDENTS
GET /api/users/pending-students
=========================================================

ADMIN ONLY
=========================================================
*/

router.get(
    "/pending-students",
    authenticateToken,
    requireAdmin,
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
                        campus,
                        department,
                        course,
                        year_level,
                        section,
                        student_id,
                        account_status,
                        email_verified,
                        created_at
                    FROM users
                    WHERE
                        role = 'student'
                        AND account_status = 'pending'
                    ORDER BY
                        created_at DESC
                    `
                );


            return res.json({

                success: true,

                students:
                    rows

            });

        } catch (error) {

            console.error(
                "GET PENDING STUDENTS ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load pending students."

            });

        }

    }
);


/*
=========================================================
CREATE USER
POST /api/users
=========================================================

ADMIN ONLY

Allowed roles:
student
faculty
admin
=========================================================
*/

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        console.log(
            "POST /api/users reached"
        );


        try {

            const {

                username,
                email,
                password,

                first_name,
                last_name,

                role = "student",

                campus = "",
                department = "",
                course = "",
                year_level = "",
                section = "",
                student_id = "",

                account_status = "active",
                email_verified = false

            } = req.body;


            /*
            -------------------------------------------------
            CLEAN VALUES
            -------------------------------------------------
            */

            const cleanUsername =
                String(
                    username || ""
                ).trim();


            const cleanEmail =
                String(
                    email || ""
                )
                    .trim()
                    .toLowerCase();


            const cleanFirstName =
                String(
                    first_name || ""
                ).trim();


            const cleanLastName =
                String(
                    last_name || ""
                ).trim();


            const cleanRole =
                String(
                    role || "student"
                )
                    .trim()
                    .toLowerCase();


            const cleanStatus =
                String(
                    account_status || "active"
                )
                    .trim()
                    .toLowerCase();


            /*
            -------------------------------------------------
            VALIDATION
            -------------------------------------------------
            */

            if (
                !cleanUsername ||
                !cleanEmail ||
                !password ||
                !cleanFirstName ||
                !cleanLastName
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Username, email, password, first name and last name are required."

                });

            }


            if (
                String(password).length < 8
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Password must contain at least 8 characters."

                });

            }


            /*
            -------------------------------------------------
            ROLE
            -------------------------------------------------
            */

            if (
                !ALLOWED_ROLES.includes(
                    cleanRole
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid user role. Allowed roles: student, faculty, admin."

                });

            }


            /*
            -------------------------------------------------
            STATUS
            -------------------------------------------------
            */

            if (
                !ALLOWED_STATUSES.includes(
                    cleanStatus
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid account status."

                });

            }


            /*
            -------------------------------------------------
            CHECK USERNAME
            -------------------------------------------------
            */

            const [
                usernameRows
            ] =
                await db.execute(
                    `
                    SELECT id
                    FROM users
                    WHERE username = ?
                    LIMIT 1
                    `,
                    [
                        cleanUsername
                    ]
                );


            if (
                usernameRows.length > 0
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "Username already exists."

                });

            }


            /*
            -------------------------------------------------
            CHECK EMAIL
            -------------------------------------------------
            */

            const [
                emailRows
            ] =
                await db.execute(
                    `
                    SELECT id
                    FROM users
                    WHERE LOWER(email) = ?
                    LIMIT 1
                    `,
                    [
                        cleanEmail
                    ]
                );


            if (
                emailRows.length > 0
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "Email address already exists."

                });

            }


            /*
            -------------------------------------------------
            CHECK STUDENT ID
            -------------------------------------------------
            */

            if (
                String(student_id).trim()
            ) {

                const [
                    studentRows
                ] =
                    await db.execute(
                        `
                        SELECT id
                        FROM users
                        WHERE student_id = ?
                        LIMIT 1
                        `,
                        [
                            String(
                                student_id
                            ).trim()
                        ]
                    );


                if (
                    studentRows.length > 0
                ) {

                    return res.status(409).json({

                        success: false,

                        message:
                            "Student ID already exists."

                    });

                }

            }


            /*
            -------------------------------------------------
            HASH PASSWORD
            -------------------------------------------------
            */

            const hashedPassword =
                await bcrypt.hash(
                    String(password),
                    12
                );


            /*
            -------------------------------------------------
            CREATE USER
            -------------------------------------------------
            */

            const [
                result
            ] =
                await db.execute(
                    `
                    INSERT INTO users
                    (
                        username,
                        email,
                        password,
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
                        email_verified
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
                        ?,
                        ?,
                        ?,
                        ?,
                        ?
                    )
                    `,
                    [

                        cleanUsername,

                        cleanEmail,

                        hashedPassword,

                        cleanFirstName,

                        cleanLastName,

                        cleanRole,

                        String(campus).trim() ||
                            null,

                        String(department).trim() ||
                            null,

                        String(course).trim() ||
                            null,

                        String(year_level).trim() ||
                            null,

                        String(section).trim() ||
                            null,

                        String(student_id).trim() ||
                            null,

                        cleanStatus,

                        email_verified
                            ? 1
                            : 0

                    ]
                );


            console.log(
                `Created user ${cleanUsername} (#${result.insertId})`
            );


            return res.status(201).json({

                success: true,

                message:
                    "User created successfully.",

                user: {

                    id:
                        result.insertId,

                    username:
                        cleanUsername,

                    email:
                        cleanEmail,

                    first_name:
                        cleanFirstName,

                    last_name:
                        cleanLastName,

                    role:
                        cleanRole,

                    campus:
                        campus || null,

                    department:
                        department || null,

                    course:
                        course || null,

                    year_level:
                        year_level || null,

                    section:
                        section || null,

                    student_id:
                        student_id || null,

                    account_status:
                        cleanStatus,

                    email_verified:
                        Boolean(
                            email_verified
                        )

                }

            });

        } catch (error) {

            console.error(
                "POST /api/users ERROR:",
                error
            );


            if (
                error.code ===
                "ER_DUP_ENTRY"
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "Username, email, or student ID already exists."

                });

            }


            return res.status(500).json({

                success: false,

                message:
                    "Unable to create user.",

                error:
                    process.env.NODE_ENV ===
                    "development"
                        ? error.message
                        : undefined

            });

        }

    }
);


/*
=========================================================
APPROVE STUDENT
PUT /api/users/:id/approve
=========================================================
*/

router.put(
    "/:id/approve",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const [
                result
            ] =
                await db.execute(
                    `
                    UPDATE users
                    SET
                        account_status = 'active',
                        email_verified = 1
                    WHERE
                        id = ?
                        AND role = 'student'
                        AND account_status = 'pending'
                    `,
                    [
                        req.params.id
                    ]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Pending student account not found."

                });

            }


            return res.json({

                success: true,

                message:
                    "Student account approved."

            });

        } catch (error) {

            console.error(
                "APPROVE STUDENT ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to approve student account."

            });

        }

    }
);


/*
=========================================================
REJECT STUDENT
PUT /api/users/:id/reject
=========================================================
*/

router.put(
    "/:id/reject",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const [
                result
            ] =
                await db.execute(
                    `
                    UPDATE users
                    SET
                        account_status = 'rejected'
                    WHERE
                        id = ?
                        AND role = 'student'
                        AND account_status = 'pending'
                    `,
                    [
                        req.params.id
                    ]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Pending student account not found."

                });

            }


            return res.json({

                success: true,

                message:
                    "Student registration rejected."

            });

        } catch (error) {

            console.error(
                "REJECT STUDENT ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to reject student registration."

            });

        }

    }
);


/*
=========================================================
GET SINGLE USER
GET /api/users/:id
=========================================================
*/

router.get(
    "/:id",
    authenticateToken,
    requireAdmin,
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
                        req.params.id
                    ]
                );


            if (
                !rows.length
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "User not found."

                });

            }


            return res.json({

                success: true,

                user:
                    rows[0]

            });

        } catch (error) {

            console.error(
                "GET USER ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load user."

            });

        }

    }
);


/*
=========================================================
UPDATE USER
PUT /api/users/:id
=========================================================

ADMIN ONLY
=========================================================
*/

router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const {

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
                email_verified

            } = req.body;


            const cleanRole =
                String(
                    role || ""
                )
                    .trim()
                    .toLowerCase();


            const cleanStatus =
                String(
                    account_status || ""
                )
                    .trim()
                    .toLowerCase();


            /*
            -------------------------------------------------
            VALIDATE ROLE
            -------------------------------------------------
            */

            if (
                !ALLOWED_ROLES.includes(
                    cleanRole
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid role. Allowed roles: student, faculty, admin."

                });

            }


            /*
            -------------------------------------------------
            VALIDATE STATUS
            -------------------------------------------------
            */

            if (
                !ALLOWED_STATUSES.includes(
                    cleanStatus
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid account status."

                });

            }


            await db.execute(
                `
                UPDATE users
                SET
                    username = ?,
                    email = ?,
                    first_name = ?,
                    last_name = ?,
                    role = ?,
                    campus = ?,
                    department = ?,
                    course = ?,
                    year_level = ?,
                    section = ?,
                    student_id = ?,
                    account_status = ?,
                    email_verified = ?
                WHERE id = ?
                `,
                [

                    username,

                    email,

                    first_name,

                    last_name,

                    cleanRole,

                    campus || null,

                    department || null,

                    course || null,

                    year_level || null,

                    section || null,

                    student_id || null,

                    cleanStatus,

                    email_verified
                        ? 1
                        : 0,

                    req.params.id

                ]
            );


            return res.json({

                success: true,

                message:
                    "User updated successfully."

            });

        } catch (error) {

            console.error(
                "PUT USER ERROR:",
                error
            );


            if (
                error.code ===
                "ER_DUP_ENTRY"
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "Username, email, or student ID already exists."

                });

            }


            return res.status(500).json({

                success: false,

                message:
                    "Unable to update user."

            });

        }

    }
);


/*
=========================================================
CHANGE ROLE
PUT /api/users/:id/role
=========================================================

ADMIN ONLY

Allowed:
student
faculty
admin
=========================================================
*/

router.put(
    "/:id/role",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const cleanRole =
                String(
                    req.body?.role || ""
                )
                    .trim()
                    .toLowerCase();


            if (
                !ALLOWED_ROLES.includes(
                    cleanRole
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid role. Allowed roles: student, faculty, admin."

                });

            }


            /*
            -------------------------------------------------
            PREVENT ADMIN FROM CHANGING THEIR OWN ROLE
            -------------------------------------------------
            */

            if (
                Number(req.params.id) ===
                Number(req.user.id)
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "You cannot change your own role."

                });

            }


            const [
                result
            ] =
                await db.execute(
                    `
                    UPDATE users
                    SET role = ?
                    WHERE id = ?
                    `,
                    [
                        cleanRole,
                        req.params.id
                    ]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "User not found."

                });

            }


            return res.json({

                success: true,

                message:
                    "Role updated successfully."

            });

        } catch (error) {

            console.error(
                "ROLE UPDATE ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to update role."

            });

        }

    }
);


/*
=========================================================
CHANGE ACCOUNT STATUS
PUT /api/users/:id/status
=========================================================

ADMIN ONLY
=========================================================
*/

router.put(
    "/:id/status",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const cleanStatus =
                String(
                    req.body?.status ||
                    req.body?.account_status ||
                    ""
                )
                    .trim()
                    .toLowerCase();


            if (
                !ALLOWED_STATUSES.includes(
                    cleanStatus
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid account status."

                });

            }


            const [
                result
            ] =
                await db.execute(
                    `
                    UPDATE users
                    SET account_status = ?
                    WHERE id = ?
                    `,
                    [
                        cleanStatus,
                        req.params.id
                    ]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "User not found."

                });

            }


            return res.json({

                success: true,

                message:
                    "Account status updated successfully."

            });

        } catch (error) {

            console.error(
                "STATUS UPDATE ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to update account status."

            });

        }

    }
);


/*
=========================================================
RESET PASSWORD
PUT /api/users/:id/password
=========================================================
*/

router.put(
    "/:id/password",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const password =
                String(
                    req.body?.password || ""
                );


            if (
                password.length < 8
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Password must contain at least 8 characters."

                });

            }


            const hashedPassword =
                await bcrypt.hash(
                    password,
                    12
                );


            const [
                result
            ] =
                await db.execute(
                    `
                    UPDATE users
                    SET password = ?
                    WHERE id = ?
                    `,
                    [
                        hashedPassword,
                        req.params.id
                    ]
                );


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "User not found."

                });

            }


            return res.json({

                success: true,

                message:
                    "Password reset successfully."

            });

        } catch (error) {

            console.error(
                "PASSWORD RESET ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to reset password."

            });

        }

    }
);


/*
=========================================================
EXPORT
=========================================================
*/

module.exports = router;