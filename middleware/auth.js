"use strict";

const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;


/*
=========================================================
CHECK JWT SECRET
=========================================================
*/

if (!JWT_SECRET) {

    console.error(
        "ERROR: JWT_SECRET is not configured in .env"
    );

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
AUTHENTICATE TOKEN
=========================================================
*/

function authenticateToken(
    req,
    res,
    next
) {

    try {

        if (!JWT_SECRET) {

            return res.status(500).json({

                success: false,

                message:
                    "JWT authentication is not configured."

            });

        }


        const authorization =
            req.headers.authorization;


        /*
        -------------------------------------------------
        NO AUTHORIZATION HEADER
        -------------------------------------------------
        */

        if (!authorization) {

            return res.status(401).json({

                success: false,

                message:
                    "Authorization header is missing."

            });

        }


        /*
        -------------------------------------------------
        BEARER TOKEN
        -------------------------------------------------
        */

        if (
            !authorization.startsWith(
                "Bearer "
            )
        ) {

            return res.status(401).json({

                success: false,

                message:
                    "Authorization must use Bearer token."

            });

        }


        /*
        -------------------------------------------------
        EXTRACT TOKEN
        -------------------------------------------------
        */

        const token =
            authorization
                .substring(7)
                .trim();


        if (!token) {

            return res.status(401).json({

                success: false,

                message:
                    "JWT token is empty."

            });

        }


        /*
        -------------------------------------------------
        VERIFY TOKEN
        -------------------------------------------------
        */

        const decoded =
            jwt.verify(
                token,
                JWT_SECRET
            );


        /*
        -------------------------------------------------
        VALIDATE ROLE
        -------------------------------------------------
        */

        const role =
            String(
                decoded.role || ""
            )
                .trim()
                .toLowerCase();


        const allowedRoles = [
            "student",
            "faculty",
            "admin"
        ];


        if (
            !allowedRoles.includes(
                role
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "Invalid account role."

            });

        }


        /*
        -------------------------------------------------
        NORMALIZE ROLE
        -------------------------------------------------
        */

        decoded.role =
            role;


        /*
        -------------------------------------------------
        STORE USER
        -------------------------------------------------
        */

        req.user =
            decoded;


        next();

    } catch (error) {

        console.error(
            "JWT error:",
            error.message
        );


        return res.status(401).json({

            success: false,

            message:
                "Invalid or expired authentication token."

        });

    }

}


/*
=========================================================
ROLE MIDDLEWARE
=========================================================
*/

function requireRoles(
    ...allowedRoles
) {

    return (
        req,
        res,
        next
    ) => {

        if (!req.user) {

            return res.status(401).json({

                success: false,

                message:
                    "Authentication required."

            });

        }


        const currentRole =
            getRole(req);


        const normalizedRoles =
            allowedRoles.map(
                role =>
                    String(
                        role
                    )
                        .trim()
                        .toLowerCase()
            );


        if (
            !normalizedRoles.includes(
                currentRole
            )
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "You do not have permission to perform this action."

            });

        }


        next();

    };

}


/*
=========================================================
ADMIN ONLY
=========================================================
*/

function requireAdmin(
    req,
    res,
    next
) {

    return requireRoles(
        "admin"
    )(
        req,
        res,
        next
    );

}


/*
=========================================================
FACULTY OR ADMIN
=========================================================
*/

function requireFaculty(
    req,
    res,
    next
) {

    return requireRoles(
        "faculty",
        "admin"
    )(
        req,
        res,
        next
    );

}


/*
=========================================================
ALL CAPSU USERS
=========================================================
*/

function requireCapsuUser(
    req,
    res,
    next
) {

    return requireRoles(
        "student",
        "faculty",
        "admin"
    )(
        req,
        res,
        next
    );

}


/*
=========================================================
EXPORT
=========================================================
*/

module.exports = {

    authenticateToken,

    requireRoles,

    requireAdmin,

    requireFaculty,

    requireCapsuUser

};