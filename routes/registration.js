"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");

const db = require("../db/connection");

const router = express.Router();

function clean(value) {
    return String(value ?? "").trim();
}

function normalizeEmail(value) {
    return clean(value).toLowerCase();
}

function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}


/*
=========================================================
CHECK EMAIL
POST /api/registration/check-email
=========================================================
*/

router.post("/check-email", async (req, res) => {

    try {

        const email =
            normalizeEmail(req.body?.email);

        if (!email) {

            return res.status(400).json({
                success: false,
                message: "Email address is required."
            });

        }

        if (!validEmail(email)) {

            return res.status(400).json({
                success: false,
                message: "Invalid email address."
            });

        }

        const [rows] = await db.execute(
            `
            SELECT
                id,
                email,
                role,
                account_status
            FROM users
            WHERE LOWER(email) = ?
            LIMIT 1
            `,
            [email]
        );

        if (rows.length > 0) {

            const user = rows[0];

            if (user.account_status === "pending") {

                return res.status(409).json({
                    success: false,
                    message:
                        "This email already has a registration waiting for administrator approval."
                });

            }

            if (user.account_status === "active") {

                return res.status(409).json({
                    success: false,
                    message:
                        "An account with this email already exists."
                });

            }

            if (user.account_status === "suspended") {

                return res.status(409).json({
                    success: false,
                    message:
                        "This account has been suspended."
                });

            }

            if (user.account_status === "archived") {

                return res.status(409).json({
                    success: false,
                    message:
                        "This account has been archived."
                });

            }

            /*
             * Rejected accounts can register again.
             */

            if (user.account_status === "rejected") {

                return res.json({
                    success: true,
                    available: true,
                    message: "Email is available."
                });

            }

        }

        return res.json({
            success: true,
            available: true,
            message: "Email is available."
        });

    } catch (error) {

        console.error(
            "POST /api/registration/check-email ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to check email address."
        });

    }

});


/*
=========================================================
REGISTER STUDENT
POST /api/registration/register
=========================================================
*/

router.post("/register", async (req, res) => {

    try {

        const email =
            normalizeEmail(req.body?.email);

        const firstName =
            clean(req.body?.first_name);

        const lastName =
            clean(req.body?.last_name);

        const studentId =
            clean(req.body?.student_id);

        const course =
            clean(req.body?.course);

        const yearLevel =
            clean(req.body?.year_level);

        const section =
            clean(req.body?.section);

        const password =
            String(req.body?.password ?? "");


        /*
        -------------------------------------------------
        VALIDATION
        -------------------------------------------------
        */

        if (
            !email ||
            !firstName ||
            !lastName ||
            !studentId ||
            !course ||
            !yearLevel ||
            !section ||
            !password
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "Please complete all required fields."
            });

        }


        if (!validEmail(email)) {

            return res.status(400).json({
                success: false,
                message:
                    "Please enter a valid email address."
            });

        }


        if (password.length < 8) {

            return res.status(400).json({
                success: false,
                message:
                    "Password must contain at least 8 characters."
            });

        }


        /*
        -------------------------------------------------
        CHECK EMAIL
        -------------------------------------------------
        */

        const [emailRows] =
            await db.execute(
                `
                SELECT
                    id,
                    account_status
                FROM users
                WHERE LOWER(email) = ?
                LIMIT 1
                `,
                [email]
            );


        if (emailRows.length > 0) {

            const existing =
                emailRows[0];


            /*
             * Remove rejected account so
             * student can register again.
             */

            if (
                existing.account_status ===
                "rejected"
            ) {

                await db.execute(
                    `
                    DELETE FROM users
                    WHERE id = ?
                    AND account_status = 'rejected'
                    `,
                    [existing.id]
                );

            } else {

                return res.status(409).json({
                    success: false,
                    message:
                        "An account with this email already exists."
                });

            }

        }


        /*
        -------------------------------------------------
        CHECK STUDENT ID
        -------------------------------------------------
        */

        const [studentRows] =
            await db.execute(
                `
                SELECT
                    id
                FROM users
                WHERE student_id = ?
                LIMIT 1
                `,
                [studentId]
            );


        if (studentRows.length > 0) {

            return res.status(409).json({
                success: false,
                message:
                    "This student ID is already registered."
            });

        }


        /*
        -------------------------------------------------
        CREATE USERNAME
        -------------------------------------------------
        */

        const username =
            `student_${Date.now()}`;


        /*
        -------------------------------------------------
        HASH PASSWORD
        -------------------------------------------------
        */

        const hashedPassword =
            await bcrypt.hash(
                password,
                12
            );


        /*
        -------------------------------------------------
        CREATE PENDING ACCOUNT
        -------------------------------------------------
        */

        const [result] =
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
                    email_verified,
                    is_online
                )
                VALUES
                (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    'student',
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    'pending',
                    0,
                    0
                )
                `,
                [
                    username,
                    email,
                    hashedPassword,
                    firstName,
                    lastName,
                    "Mambusao Satellite College",
                    null,
                    course,
                    yearLevel,
                    section,
                    studentId
                ]
            );


        console.log(
            "Student registration created:",
            result.insertId
        );


        return res.status(201).json({

            success: true,

            message:
                "Registration submitted successfully.",

            user: {

                id:
                    result.insertId,

                username,

                email,

                first_name:
                    firstName,

                last_name:
                    lastName,

                role:
                    "student",

                course,

                year_level:
                    yearLevel,

                section,

                student_id:
                    studentId,

                account_status:
                    "pending"

            }

        });

    } catch (error) {

        console.error(
            "POST /api/registration/register ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to complete registration."
        });

    }

});


module.exports = router;