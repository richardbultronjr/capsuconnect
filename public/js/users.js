const express = require("express");
const bcrypt = require("bcryptjs");

const router = express.Router();

const db = require("../db/connection");

const {
    requireAuth,
    requireAdmin
} = require("../middleware/auth");


/* =====================================================
   HELPER
===================================================== */

function getPool() {
    return db.pool || db;
}


/* =====================================================
   GET ALL USERS
   GET /api/users
===================================================== */

router.get(
    "/",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const {
                search,
                role,
                status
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
                    created_at
                FROM users
                WHERE 1 = 1
            `;

            const params = [];

            if (role) {

                sql += `
                    AND role = ?
                `;

                params.push(role);
            }

            if (status) {

                sql += `
                    AND account_status = ?
                `;

                params.push(status);
            }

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
                    )
                `;

                const searchValue =
                    `%${search}%`;

                params.push(
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue
                );
            }

            sql += `
                ORDER BY created_at DESC
            `;

            const [users] =
                await pool.execute(
                    sql,
                    params
                );

            res.json({
                success: true,
                users
            });

        } catch (error) {

            console.error(
                "GET /api/users ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message: "Unable to load users."
            });

        }

    }
);


/* =====================================================
   GET USER STATISTICS
   GET /api/users/statistics
===================================================== */

router.get(
    "/statistics",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const [rows] =
                await pool.execute(`
                    SELECT

                        COUNT(*) AS total_users,

                        SUM(
                            account_status = 'active'
                        ) AS active_accounts,

                        SUM(
                            account_status = 'pending'
                        ) AS pending_accounts,

                        SUM(
                            account_status = 'suspended'
                        ) AS suspended_accounts,

                        SUM(
                            account_status = 'rejected'
                        ) AS rejected_accounts,

                        SUM(
                            role = 'student'
                        ) AS students,

                        SUM(
                            role = 'faculty'
                        ) AS faculty,

                        SUM(
                            role = 'staff'
                        ) AS staff

                    FROM users
                `);

            res.json({
                success: true,
                statistics:
                    rows[0] || {}
            });

        } catch (error) {

            console.error(
                "GET /api/users/statistics ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to load statistics."
            });

        }

    }
);


/* =====================================================
   GET SINGLE USER
   GET /api/users/:id
===================================================== */

router.get(
    "/:id",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const [rows] =
                await pool.execute(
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
                        created_at
                    FROM users
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [req.params.id]
                );

            if (!rows.length) {

                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });

            }

            res.json({
                success: true,
                user: rows[0]
            });

        } catch (error) {

            console.error(
                "GET /api/users/:id ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message: "Unable to load user."
            });

        }

    }
);


/* =====================================================
   CREATE USER
   POST /api/users
===================================================== */

router.post(
    "/",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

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


            /* -----------------------------------------
               VALIDATION
            ----------------------------------------- */

            if (
                !username ||
                !email ||
                !password ||
                !first_name ||
                !last_name
            ) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Username, email, password, first name and last name are required."
                });

            }


            if (password.length < 8) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Password must contain at least 8 characters."
                });

            }


            const allowedRoles = [
                "admin",
                "faculty",
                "student",
                "staff",
                "moderator"
            ];

            if (!allowedRoles.includes(role)) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid user role."
                });

            }


            /* -----------------------------------------
               CHECK USERNAME
            ----------------------------------------- */

            const [existingUsername] =
                await pool.execute(
                    `
                    SELECT id
                    FROM users
                    WHERE username = ?
                    LIMIT 1
                    `,
                    [username]
                );

            if (existingUsername.length) {

                return res.status(409).json({
                    success: false,
                    message:
                        "Username already exists."
                });

            }


            /* -----------------------------------------
               CHECK EMAIL
            ----------------------------------------- */

            const [existingEmail] =
                await pool.execute(
                    `
                    SELECT id
                    FROM users
                    WHERE email = ?
                    LIMIT 1
                    `,
                    [email]
                );

            if (existingEmail.length) {

                return res.status(409).json({
                    success: false,
                    message:
                        "Email address already exists."
                });

            }


            /* -----------------------------------------
               HASH PASSWORD
            ----------------------------------------- */

            const hashedPassword =
                await bcrypt.hash(
                    password,
                    10
                );


            /* -----------------------------------------
               INSERT
            ----------------------------------------- */

            const [result] =
                await pool.execute(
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
                        username,
                        email,
                        hashedPassword,
                        first_name,
                        last_name,
                        role,
                        campus,
                        department,
                        course,
                        year_level,
                        section,
                        student_id || null,
                        account_status,
                        Boolean(email_verified)
                    ]
                );


            /* -----------------------------------------
               RESPONSE
            ----------------------------------------- */

            res.status(201).json({

                success: true,

                message:
                    "User created successfully.",

                user: {
                    id: result.insertId,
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
                    email_verified:
                        Boolean(email_verified)
                }

            });

        } catch (error) {

            console.error(
                "POST /api/users ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to create user."
            });

        }

    }
);


/* =====================================================
   UPDATE USER
   PUT /api/users/:id
===================================================== */

router.put(
    "/:id",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const id =
                Number(req.params.id);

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


            if (!id) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid user ID."
                });

            }


            await pool.execute(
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
                    role,
                    campus,
                    department,
                    course,
                    year_level,
                    section,
                    student_id || null,
                    account_status,
                    Boolean(email_verified),
                    id
                ]
            );


            res.json({
                success: true,
                message:
                    "User updated successfully."
            });

        } catch (error) {

            console.error(
                "PUT /api/users/:id ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to update user."
            });

        }

    }
);


/* =====================================================
   CHANGE ROLE
   PUT /api/users/:id/role
===================================================== */

router.put(
    "/:id/role",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const id =
                Number(req.params.id);

            const {
                role
            } = req.body;

            const allowedRoles = [
                "admin",
                "faculty",
                "student",
                "staff",
                "moderator"
            ];

            if (!allowedRoles.includes(role)) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid role."
                });

            }

            await pool.execute(
                `
                UPDATE users
                SET role = ?
                WHERE id = ?
                `,
                [
                    role,
                    id
                ]
            );

            res.json({
                success: true,
                message:
                    "Role updated successfully."
            });

        } catch (error) {

            console.error(
                "CHANGE ROLE ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to change role."
            });

        }

    }
);


/* =====================================================
   CHANGE STATUS
   PUT /api/users/:id/status
===================================================== */

router.put(
    "/:id/status",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const id =
                Number(req.params.id);

            const status =
                req.body.status ||
                req.body.account_status;


            const allowedStatuses = [
                "pending",
                "active",
                "suspended",
                "rejected"
            ];

            if (
                !allowedStatuses.includes(
                    status
                )
            ) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid account status."
                });

            }


            await pool.execute(
                `
                UPDATE users
                SET account_status = ?
                WHERE id = ?
                `,
                [
                    status,
                    id
                ]
            );


            res.json({
                success: true,
                message:
                    "Account status updated successfully."
            });

        } catch (error) {

            console.error(
                "CHANGE STATUS ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to update account status."
            });

        }

    }
);


/* =====================================================
   RESET PASSWORD
   PUT /api/users/:id/password
===================================================== */

router.put(
    "/:id/password",
    requireAuth,
    requireAdmin,
    async (req, res) => {

        try {

            const pool = getPool();

            const id =
                Number(req.params.id);

            const {
                password
            } = req.body;


            if (
                !password ||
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
                    10
                );


            await pool.execute(
                `
                UPDATE users
                SET password = ?
                WHERE id = ?
                `,
                [
                    hashedPassword,
                    id
                ]
            );


            res.json({
                success: true,
                message:
                    "Password reset successfully."
            });

        } catch (error) {

            console.error(
                "RESET PASSWORD ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to reset password."
            });

        }

    }
);


module.exports = router;