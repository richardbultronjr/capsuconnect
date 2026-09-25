require("dotenv").config();

const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");

async function resetPassword() {

    const username = "admin";
    const newPassword = "Admin@123";

    try {

        const hash = await bcrypt.hash(
            newPassword,
            10
        );

        const db = await mysql.createConnection({

            host:
                process.env.DB_HOST || "localhost",

            port:
                Number(process.env.DB_PORT || 3306),

            user:
                process.env.DB_USER || "root",

            password:
                process.env.DB_PASSWORD || "",

            database:
                process.env.DB_NAME || "capsuconnect"

        });

        const [result] = await db.execute(
            `
            UPDATE users
            SET password = ?
            WHERE username = ?
            `,
            [
                hash,
                username
            ]
        );

        if (result.affectedRows === 0) {

            console.log(
                "Admin user was not found."
            );

        } else {

            console.log("");
            console.log(
                "================================"
            );
            console.log(
                "ADMIN PASSWORD RESET"
            );
            console.log(
                "================================"
            );
            console.log(
                "Username: admin"
            );
            console.log(
                "Password: Admin@123"
            );
            console.log(
                "================================"
            );
            console.log("");

        }

        await db.end();

    } catch (error) {

        console.error(
            "Password reset failed:"
        );

        console.error(error);

    }

}

resetPassword();
