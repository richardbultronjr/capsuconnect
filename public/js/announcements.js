const express = require("express");

const pool = require("../db/connection");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/auth");

const router = express.Router();


// =====================================================
// GET ANNOUNCEMENTS
// =====================================================

router.get("/", async (req, res) => {

    try {

        const [rows] = await pool.execute(`
            SELECT
                a.id,
                a.title,
                a.content,
                a.priority,
                a.is_published,
                a.created_at,

                CONCAT(
                    COALESCE(u.first_name, ''),
                    ' ',
                    COALESCE(u.last_name, '')
                ) AS author

            FROM announcements a

            LEFT JOIN users u
                ON u.id = a.author_id

            WHERE a.is_published = TRUE

            ORDER BY a.created_at DESC
        `);


        res.json({
            success: true,
            announcements: rows
        });

    } catch (error) {

        console.error(
            "GET ANNOUNCEMENTS ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Unable to load announcements."
        });

    }

});


// =====================================================
// CREATE ANNOUNCEMENT
// ADMIN ONLY
// =====================================================

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            const {
                title,
                content,
                priority = "normal"
            } = req.body;


            if (!title || !content) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Title and content are required."
                });

            }


            const allowedPriorities = [
                "normal",
                "important",
                "urgent"
            ];


            if (
                !allowedPriorities.includes(
                    priority
                )
            ) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid announcement priority."
                });

            }


            await pool.execute(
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
                (?, ?, ?, ?, TRUE)
                `,
                [
                    title,
                    content,
                    req.user.id,
                    priority
                ]
            );


            res.json({
                success: true,
                message:
                    "Announcement created successfully."
            });

        } catch (error) {

            console.error(
                "CREATE ANNOUNCEMENT ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to create announcement."
            });

        }

    }
);


// =====================================================
// DELETE ANNOUNCEMENT
// ADMIN ONLY
// =====================================================

router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    async (req, res) => {

        try {

            await pool.execute(
                `
                DELETE FROM announcements
                WHERE id = ?
                `,
                [
                    req.params.id
                ]
            );


            res.json({
                success: true,
                message:
                    "Announcement deleted successfully."
            });

        } catch (error) {

            console.error(
                "DELETE ANNOUNCEMENT ERROR:",
                error
            );

            res.status(500).json({
                success: false,
                message:
                    "Unable to delete announcement."
            });

        }

    }
);


module.exports = router;