"use strict";

require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");


/*
=========================================================
ROUTES
=========================================================
*/

const authRoutes =
    require("./routes/auth");

const registrationRoutes =
    require("./routes/registration");

const announcementRoutes =
    require("./routes/announcements");

const userRoutes =
    require("./routes/users");

const roleRoutes =
    require("./routes/roles");

const meetingRoutes =
    require("./routes/meetings");

const emailListRoutes =
    require("./routes/email-lists");

const guestRoutes =
    require("./routes/guests");

const studentRoutes =
    require("./routes/student");

const facultyRoutes =
    require("./routes/faculty");

const messageRoutes =
    require("./routes/messages");


/*
=========================================================
MEETING SOCKET
=========================================================
*/

const {
    initializeMeetingSocket
} = require("./socket/meeting");


/*
=========================================================
APP
=========================================================
*/

const app =
    express();

const server =
    http.createServer(app);


/*
=========================================================
SOCKET.IO
=========================================================
*/

const io =
    new Server(
        server,
        {
            cors: {
                origin: true,
                credentials: true
            },

            transports: [
                "websocket",
                "polling"
            ],

            pingInterval:
                25000,

            pingTimeout:
                20000,

            maxHttpBufferSize:
                1e6,

            connectionStateRecovery: {

                maxDisconnectionDuration:
                    120000,

                skipMiddlewares:
                    true

            }

        }
    );


/*
=========================================================
MEETING SOCKET INITIALIZATION
=========================================================

IMPORTANT:

There must only be ONE meeting Socket.IO
implementation.

Do NOT add another io.on("connection")
for meetings elsewhere.
=========================================================
*/

initializeMeetingSocket(
    io
);


/*
=========================================================
GENERAL MIDDLEWARE
=========================================================
*/

app.use(
    cors({
        origin: true,
        credentials: true
    })
);


app.use(
    express.json({
        limit:
            "10mb"
    })
);


app.use(
    express.urlencoded({
        extended:
            true,

        limit:
            "10mb"
    })
);


/*
=========================================================
STATIC FILES
=========================================================
*/

app.use(
    express.static(
        path.join(
            __dirname,
            "public"
        ),
        {
            maxAge:
                process.env.NODE_ENV ===
                "production"
                    ? "1h"
                    : 0
        }
    )
);


/*
=========================================================
ROOT
=========================================================
*/

app.get(
    "/",
    (req, res) => {

        res.redirect(
            "/student-login.html"
        );

    }
);


/*
=========================================================
MEETING ROOM PAGE
=========================================================

Example:

/meeting/26QS9ZD7

loads:

/public/meeting/meetings.html
=========================================================
*/

app.get(
    "/meeting/:code",
    (req, res) => {

        res.sendFile(
            path.join(
                __dirname,
                "public",
                "meeting",
                "meetings.html"
            )
        );

    }
);


/*
=========================================================
API ROUTES
=========================================================
*/

app.use(
    "/api/auth",
    authRoutes
);


app.use(
    "/api/registration",
    registrationRoutes
);


app.use(
    "/api/announcements",
    announcementRoutes
);


app.use(
    "/api/users",
    userRoutes
);


app.use(
    "/api/roles",
    roleRoutes
);


app.use(
    "/api/meetings",
    meetingRoutes
);


app.use(
    "/api/email-lists",
    emailListRoutes
);


app.use(
    "/api/guests",
    guestRoutes
);


app.use(
    "/api/messages",
    messageRoutes
);


app.use(
    "/api/student",
    studentRoutes
);


app.use(
    "/api/faculty",
    facultyRoutes
);


/*
=========================================================
API TEST
=========================================================
*/

app.get(
    "/api/test",
    (req, res) => {

        res.json({

            success:
                true,

            message:
                "CAPSU Connect API is running."

        });

    }
);


/*
=========================================================
DATABASE TEST
=========================================================
*/

app.get(
    "/api/db-test",
    async (req, res) => {

        try {

            const db =
                require(
                    "./db/connection"
                );


            const [
                rows
            ] =
                await db.execute(
                    "SELECT 1 AS test"
                );


            return res.json({

                success:
                    true,

                database:
                    "connected",

                result:
                    rows

            });

        } catch (error) {

            console.error(
                "DATABASE TEST ERROR:",
                error
            );


            return res.status(
                500
            ).json({

                success:
                    false,

                error:
                    error.message

            });

        }

    }
);


/*
=========================================================
HEALTH CHECK
=========================================================
*/

app.get(
    "/api/health",
    (req, res) => {

        res.json({

            success:
                true,

            server:
                "online",

            timestamp:
                new Date().toISOString(),

            socket:
                io.engine
                    ? "enabled"
                    : "disabled"

        });

    }
);


/*
=========================================================
API 404
=========================================================
*/

app.use(
    "/api",
    (req, res) => {

        return res.status(
            404
        ).json({

            success:
                false,

            message:
                `API route not found: ${req.method} ${req.originalUrl}`

        });

    }
);


/*
=========================================================
GENERAL ERROR HANDLER
=========================================================
*/

app.use(
    (error, req, res, next) => {

        console.error(
            "EXPRESS ERROR:",
            error
        );


        if (
            res.headersSent
        ) {

            return next(
                error
            );

        }


        return res.status(
            500
        ).json({

            success:
                false,

            message:
                "Internal server error."

        });

    }
);


/*
=========================================================
START SERVER
=========================================================
*/

const PORT =
    Number(
        process.env.PORT
    ) || 3000;


const HOST =
    process.env.HOST ||
    "0.0.0.0";


server.listen(
    PORT,
    HOST,
    () => {

        console.log("");
        console.log(
            "=========================================="
        );

        console.log(
            "          CAPSU CONNECT SERVER"
        );

        console.log(
            "=========================================="
        );

        console.log("");

        console.log(
            `Local: http://localhost:${PORT}`
        );

        console.log(
            `Port:  ${PORT}`
        );

        console.log("");

        console.log(
            "REST API:          ENABLED"
        );

        console.log(
            "Socket.IO:         ENABLED"
        );

        console.log(
            "Meeting Socket:    ENABLED"
        );

        console.log(
            "WebRTC Signaling:  ENABLED"
        );

        console.log("");

        console.log(
            "Meetings API:      /api/meetings"
        );

        console.log(
            "Meeting rooms:     /meeting/:code"
        );

        console.log("");

    }
);


/*
=========================================================
GRACEFUL SHUTDOWN
=========================================================
*/

function shutdown(
    signal
) {

    console.log(
        `${signal} received. Shutting down...`
    );


    server.close(
        () => {

            console.log(
                "HTTP server closed."
            );

            process.exit(
                0
            );

        }
    );

}


process.on(
    "SIGINT",
    () => shutdown("SIGINT")
);


process.on(
    "SIGTERM",
    () => shutdown("SIGTERM")
);