"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../db/connection");

const router = express.Router();

function clean(value) {
    return String(value ?? "").trim();
}

/*
|--------------------------------------------------------------------------
| LOGIN
| POST /api/auth/login
|--------------------------------------------------------------------------
*/

router.post("/login", async (req, res) => {

    try {

        const identifier =
            clean(
                req.body?.username ||
                req.body?.email
            );

        const password =
            String(
                req.body?.password ?? ""
            );


        if (!identifier || !password) {

            return res.status(400).json({

                success: false,

                message:
                    "Username/email and password are required."

            });

        }


        /*
        |--------------------------------------------------------------------------
        | FIND USER
        |--------------------------------------------------------------------------
        */

        const [rows] =
            await db.execute(
                `
                SELECT
                    id,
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
                    avatar,
                    is_online,
                    last_seen
                FROM users
                WHERE
                    LOWER(username) = LOWER(?)
                    OR LOWER(email) = LOWER(?)
                LIMIT 1
                `,
                [
                    identifier,
                    identifier
                ]
            );


        if (!rows.length) {

            return res.status(401).json({

                success: false,

                message:
                    "Invalid username or password."

            });

        }


        const user =
            rows[0];


        /*
        |--------------------------------------------------------------------------
        | PASSWORD
        |--------------------------------------------------------------------------
        */

        const passwordMatches =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordMatches) {

            return res.status(401).json({

                success: false,

                message:
                    "Invalid username or password."

            });

        }


        /*
        |--------------------------------------------------------------------------
        | ACCOUNT STATUS
        |--------------------------------------------------------------------------
        */

        const status =
            String(
                user.account_status || ""
            ).toLowerCase();


        if (status === "pending") {

            return res.status(403).json({

                success: false,

                message:
                    "Your account is waiting for administrator approval.",

                account_status:
                    "pending",

                user: {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    account_status:
                        user.account_status
                }

            });

        }


        if (status === "rejected") {

            return res.status(403).json({

                success: false,

                message:
                    "Your account registration was rejected.",

                account_status:
                    "rejected"

            });

        }


        if (status === "suspended") {

            return res.status(403).json({

                success: false,

                message:
                    "Your account has been suspended.",

                account_status:
                    "suspended"

            });

        }


        if (status === "archived") {

            return res.status(403).json({

                success: false,

                message:
                    "Your account has been archived.",

                account_status:
                    "archived"

            });

        }


        if (status !== "active") {

            return res.status(403).json({

                success: false,

                message:
                    "Your account is not active.",

                account_status:
                    user.account_status

            });

        }


        /*
        |--------------------------------------------------------------------------
        | ROLE
        |--------------------------------------------------------------------------
        */

        const role =
            String(
                user.role || ""
            ).toLowerCase();
/*
|--------------------------------------------------------------------------
| NORMAL USER LOGIN
| Student + Faculty
|
| Admin must use the administrator login.
|--------------------------------------------------------------------------
*/

const userLogin =
    req.body?.login_type === "user" ||
    req.body?.loginType === "user";


if (
    userLogin &&
    role === "admin"
) {

    return res.status(403).json({

        success: false,

        message:
            "Administrators must use the Administrator Login."

    });

}

        const allowedRoles = [
            "admin",
            "staff",
            "faculty",
            "student",
            "interviewer",
            "applicant"
        ];


        if (
            !allowedRoles.includes(
                role
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "This account type is not allowed to log in."

            });

        }


        /*
        |--------------------------------------------------------------------------
        | JWT SECRET
        |--------------------------------------------------------------------------
        */

        if (!process.env.JWT_SECRET) {

            console.error(
                "JWT_SECRET is missing from .env"
            );

            return res.status(500).json({

                success: false,

                message:
                    "Server authentication configuration is missing."

            });

        }


        /*
        |--------------------------------------------------------------------------
        | JWT
        |--------------------------------------------------------------------------
        */

        const token =
            jwt.sign(

                {
                    id:
                        user.id,

                    userId:
                        user.id,

                    username:
                        user.username,

                    email:
                        user.email,

                    role:
                        role

                },

                process.env.JWT_SECRET,

                {
                    expiresIn:
                        "8h"
                }

            );


        /*
        |--------------------------------------------------------------------------
        | UPDATE ONLINE STATUS
        |--------------------------------------------------------------------------
        */

        await db.execute(
            `
            UPDATE users
            SET
                is_online = 1,
                last_seen = CURRENT_TIMESTAMP
            WHERE id = ?
            `,
            [user.id]
        );


        /*
        |--------------------------------------------------------------------------
        | REMOVE PASSWORD FROM RESPONSE
        |--------------------------------------------------------------------------
        */

        delete user.password;


        /*
        |--------------------------------------------------------------------------
        | RESPONSE
        |--------------------------------------------------------------------------
        */

        return res.json({

            success: true,

            message:
                "Login successful.",

            token,

            user

        });


    } catch (error) {

        console.error(
            "POST /api/auth/login ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to login."

        });

    }

});


/*
|--------------------------------------------------------------------------
| LOGOUT
| POST /api/auth/logout
|--------------------------------------------------------------------------
*/

router.post("/logout", async (req, res) => {

    try {

        const userId =
            req.body?.user_id ||
            req.body?.userId;


        if (userId) {

            await db.execute(
                `
                UPDATE users
                SET
                    is_online = 0,
                    last_seen = CURRENT_TIMESTAMP
                WHERE id = ?
                `,
                [userId]
            );

        }


        return res.json({

            success: true,

            message:
                "Logged out successfully."

        });

    } catch (error) {

        console.error(
            "LOGOUT ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to logout."

        });

    }

});


module.exports = router;