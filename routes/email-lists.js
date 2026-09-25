const express = require("express");

const pool = require("../db/connection");
const router = express.Router();


/* =====================================================
   DOMAINS
===================================================== */

router.get(
    "/domains",
    async (req, res) => {

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT *
                    FROM email_domains
                    ORDER BY domain
                    `
                );

            res.json({
                success: true,
                domains: rows
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false
            });

        }

    }
);


/* =====================================================
   ADD DOMAIN
===================================================== */

router.post(
    "/domains",
    async (req, res) => {

        try {

            const {
                domain,
                description,
                account_type
            } = req.body;

            await db.execute(
                `
                INSERT INTO email_domains
                (
                    domain,
                    description,
                    account_type
                )
                VALUES
                (?, ?, ?)
                `,
                [
                    domain,
                    description || null,
                    account_type || "general"
                ]
            );

            res.json({
                success: true
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false
            });

        }

    }
);


/* =====================================================
   EMAIL LIST
===================================================== */

router.get(
    "/",
    async (req, res) => {

        try {

            const [rows] =
                await db.execute(
                    `
                    SELECT *
                    FROM email_list
                    ORDER BY created_at DESC
                    `
                );

            res.json({
                success: true,
                emails: rows
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false
            });

        }

    }
);


/* =====================================================
   ADD EMAIL
===================================================== */

router.post(
    "/",
    async (req, res) => {

        try {

            const {
                email,
                name,
                account_type
            } = req.body;

            await db.execute(
                `
                INSERT INTO email_list
                (
                    email,
                    name,
                    account_type
                )
                VALUES
                (?, ?, ?)
                `,
                [
                    email,
                    name || null,
                    account_type || "general"
                ]
            );

            res.json({
                success: true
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