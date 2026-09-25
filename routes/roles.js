const express = require("express");

const pool = require("../db/connection");
const router = express.Router();


router.get(
    "/",
    async (req, res) => {

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT
                        role,
                        COUNT(*) AS user_count
                    FROM users
                    GROUP BY role
                    ORDER BY role
                    `
                );

            res.json({
                success: true,
                roles: rows
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false
            });

        }

    }
);


module.exports = router;