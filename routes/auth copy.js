const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const pool =
    require("../db/connection");

const router =
    express.Router();


const JWT_SECRET =
    process.env.JWT_SECRET;


/*
=========================================================
LOGIN
POST /api/auth/login
=========================================================
*/

router.post(
    "/login",
    async (req, res) => {

        try {

            const {
                username,
                password
            } = req.body;


            /*
            -------------------------------------------------
            Validate input
            -------------------------------------------------
            */

            if (
                !username ||
                !password
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Username and password are required."

                });

            }


            /*
            -------------------------------------------------
            Find user
            -------------------------------------------------
            */

            const [
                rows
            ] =
                await pool.execute(
                    `
                    SELECT
                        id,
                        username,
                        email,
                        password,
                        first_name,
                        last_name,
                        role,
                        account_status,
                        email_verified,
                        campus,
                        department,
                        course,
                        year_level,
                        section,
                        student_id
                    FROM users
                    WHERE username = ?
                    LIMIT 1
                    `,
                    [
                        username
                    ]
                );


            /*
            -------------------------------------------------
            User not found
            -------------------------------------------------
            */

            if (
                rows.length === 0
            ) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid username or password."

                });

            }


            const user =
                rows[0];


            /*
            -------------------------------------------------
            Check account status
            -------------------------------------------------
            */

            if (
                user.account_status !==
                "active"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        `Account is currently ${user.account_status}.`

                });

            }


            /*
            -------------------------------------------------
            Compare password
            -------------------------------------------------
            */

            const passwordValid =
                await bcrypt.compare(
                    password,
                    user.password
                );


            if (!passwordValid) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid username or password."

                });

            }


            /*
            -------------------------------------------------
            CREATE JWT
            -------------------------------------------------
            */

            const token =
                jwt.sign(

                    {
                        id: user.id,

                        username:
                            user.username,

                        role:
                            user.role

                    },

                    JWT_SECRET,

                    {
                        expiresIn:
                            "8h"
                    }

                );


            /*
            -------------------------------------------------
            RETURN RESPONSE
            -------------------------------------------------
            */

            return res.json({

                success: true,

                message:
                    "Login successful.",

                token,

                user: {

                    id:
                        user.id,

                    username:
                        user.username,

                    email:
                        user.email,

                    first_name:
                        user.first_name,

                    last_name:
                        user.last_name,

                    role:
                        user.role,

                    account_status:
                        user.account_status,

                    email_verified:
                        user.email_verified,

                    campus:
                        user.campus,

                    department:
                        user.department,

                    course:
                        user.course,

                    year_level:
                        user.year_level,

                    section:
                        user.section,

                    student_id:
                        user.student_id

                }

            });

        } catch (error) {

            console.error(
                "LOGIN ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Server error during login."

            });

        }

    }
);


/*
=========================================================
REGISTER
POST /api/auth/register
=========================================================
*/

router.post(
    "/register",
    async (req, res) => {

        try {

            const {

                username,

                email,

                password,

                first_name,

                last_name,

                role = "student",

                campus,

                department,

                course,

                year_level,

                section,

                student_id

            } = req.body;


            /*
            -------------------------------------------------
            Validate
            -------------------------------------------------
            */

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
                        "Please complete all required fields."

                });

            }


            /*
            -------------------------------------------------
            Check duplicate username/email
            -------------------------------------------------
            */

            const [
                existing
            ] =
                await pool.execute(
                    `
                    SELECT id
                    FROM users
                    WHERE username = ?
                       OR email = ?
                    LIMIT 1
                    `,
                    [
                        username,
                        email
                    ]
                );


            if (
                existing.length > 0
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "Username or email already exists."

                });

            }


            /*
            -------------------------------------------------
            Hash password
            -------------------------------------------------
            */

            const passwordHash =
                await bcrypt.hash(
                    password,
                    10
                );


            /*
            -------------------------------------------------
            IMPORTANT:
            New registrations are PENDING
            -------------------------------------------------
            */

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
                    ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?,
                    ?, ?, 'pending', FALSE
                )
                `,
                [

                    username,

                    email,

                    passwordHash,

                    first_name,

                    last_name,

                    role,

                    campus || null,

                    department || null,

                    course || null,

                    year_level || null,

                    section || null,

                    student_id || null

                ]
            );


            return res.status(201).json({

                success: true,

                message:
                    "Registration submitted. Please wait for administrator approval."

            });

        } catch (error) {

            console.error(
                "REGISTER ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Server error during registration."

            });

        }

    }
);


module.exports = router;