const express = require("express");
const crypto = require("crypto");

const pool =
    require("../db/connection");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/auth");

const router =
    express.Router();


router.use(
    authenticateToken
);

router.use(
    requireAdmin
);


// =====================================================
// GET GUESTS
// =====================================================

router.get(
    "/",
    async (req, res) => {

        try {

            const [rows] =
                await pool.execute(`
                    SELECT

                        g.id,

                        g.access_id,

                        g.guest_name,

                        g.purpose,

                        g.duration_hours,

                        g.status,

                        g.expires_at,

                        g.created_at,

                        g.created_by

                    FROM guest_access g

                    ORDER BY
                        g.created_at DESC
                `);


            res.json({

                success: true,

                guests: rows

            });

        } catch (error) {

            console.error(
                "GET GUESTS ERROR:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Unable to load guest accounts.",

                error:
                    error.message

            });

        }

    }
);


// =====================================================
// CREATE GUEST
// =====================================================

router.post(
    "/",
    async (req, res) => {

        try {

            const {

                guestName,

                durationHours,

                purpose

            } = req.body;


            if (!guestName) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Guest name is required."

                });

            }


            const duration =
                Number(
                    durationHours
                ) || 24;


            if (
                duration < 1 ||
                duration > 168
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Duration must be between 1 and 168 hours."

                });

            }


            const accessId =
                "GUEST-" +
                crypto
                    .randomBytes(4)
                    .toString("hex")
                    .toUpperCase();


            const expiresAt =
                new Date(
                    Date.now() +
                    duration *
                    60 *
                    60 *
                    1000
                );


            const [result] =
                await pool.execute(
                    `
                    INSERT INTO guest_access
                    (
                        access_id,
                        guest_name,
                        purpose,
                        duration_hours,
                        status,
                        expires_at,
                        created_by
                    )
                    VALUES
                    (
                        ?, ?, ?, ?,
                        'active',
                        ?, ?
                    )
                    `,
                    [

                        accessId,

                        guestName,

                        purpose ||
                            null,

                        duration,

                        expiresAt,

                        req.user.id

                    ]
                );


            res.status(201).json({

                success: true,

                message:
                    "Guest access created.",

                guest: {

                    id:
                        result.insertId,

                    accessId,

                    guestName,

                    purpose:
                        purpose ||
                        null,

                    status:
                        "active",

                    expiresAt

                }

            });

        } catch (error) {

            console.error(
                "CREATE GUEST ERROR:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Unable to create guest account."

            });

        }

    }
);


// =====================================================
// REVOKE
// =====================================================

router.put(
    "/:id/revoke",
    async (req, res) => {

        try {

            await pool.execute(
                `
                UPDATE guest_access
                SET status = 'revoked'
                WHERE id = ?
                `,
                [
                    req.params.id
                ]
            );


            res.json({

                success: true,

                message:
                    "Guest access revoked."

            });

        } catch (error) {

            console.error(
                "REVOKE GUEST ERROR:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Unable to revoke guest access."

            });

        }

    }
);


module.exports = router;