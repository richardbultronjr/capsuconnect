"use strict";

require("dotenv").config();


const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");

const profileRoutes = require("./routes/profile");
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

const courseRoutes =
    require("./routes/courses");

const notificationRoutes =
    require("./routes/notifications");


/*
=========================================================
MEETING SOCKET
=========================================================
*/

const {
    initializeMeetingSocket
} = require("./socket/meeting");

const {
    initializeChatSocket
} = require("./socket/chat");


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

const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean)
    .map(value => {
        try {
            const url = new URL(value.includes("://") ? value : `https://${value}`);
            return url.origin;
        } catch {
            return null;
        }
    })
    .filter(Boolean);

const allowedOrigins = [...new Set([
    ...configuredOrigins,
    "https://capsuconnect.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
])];

const io =
    new Server(
        server,
        {
            cors: {
                origin: allowedOrigins,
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

initializeChatSocket(io);


/*
=========================================================
GENERAL MIDDLEWARE
=========================================================
*/

// ---------------------------------------------------------
// CORS
// ---------------------------------------------------------
const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(v => v.trim())
    .filter(Boolean);

const staticOrigins = [
    "https://capsuconnect.vercel.app",
    "https://capsuconnect.onrender.com",
    "https://www.capsuconnect.onrender.com",
    "https://capsuconnect-api.onrender.com",   // <- API's own origin (needed for same-origin POST Origin header)
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://localhost:5500"
];

const allowedOrigins = new Set([...configuredOrigins, ...staticOrigins]);

// Regex allow-lists (edit or remove if you don't want them)
const allowedOriginPatterns = [
    /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.onrender\.com$/i,     // any Render preview
    /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.vercel\.app$/i,       // any Vercel preview
    /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i // LAN dev
];

function isOriginAllowed(origin) {
    if (!origin) return true;                                  // curl / Render health checks
    if (allowedOrigins.has(origin)) return true;
    return allowedOriginPatterns.some(re => re.test(origin));
}

const corsOptions = {
    origin(origin, callback) {
        if (isOriginAllowed(origin)) {
            return callback(null, true);
        }
        console.error("[CORS] Rejected origin:", origin);
        // Return false, NOT an Error. Returning an Error makes Express send
        // a 500 with no CORS headers, which the browser turns into a
        // misleading "network / CORS" failure. Returning false lets the
        // request go through without Access-Control-Allow-Origin so the
        // browser blocks it cleanly at the CORS layer.
        return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept"],
    exposedHeaders: ["Content-Length"],
    maxAge: 86400
};

app.use(cors(corsOptions));

// Preflight for every route (Express 5 needs a regex, not "*")
app.options(/.*/, cors(corsOptions));


app.use(
    express.json({
        limit:
            "45mb"
    })
);


app.use(
    express.urlencoded({
        extended:
            true,

        limit:
            "45mb"
    })
);


/*
=========================================================
STATIC FILES
=========================================================
*/
app.get("/assets/:id/profile.jpg", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) return next();
        const { getDb } = require("./database/mongo");
        const db = await getDb();
        const doc = await db.collection("profile_images").findOne({ user_id: id }, { projection: { _id: 0, data_base64: 1, content_type: 1 } });
        if (!doc?.data_base64) return next();
        res.set({
            "Content-Type": doc.content_type || "image/jpeg",
            "Cache-Control": "public, max-age=3600",
            "Cross-Origin-Resource-Policy": "cross-origin"
        });
        return res.send(Buffer.from(doc.data_base64, "base64"));
    } catch (e) { return next(); }
});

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

app.use("/api/profile", profileRoutes);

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

app.use(
    "/api/courses",
    courseRoutes
);

app.use(
    "/api/notifications",
    notificationRoutes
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

app.get("/api/db-test", async (req, res) => {
    try {
        const { getDb } = require("./database/mongo");
        const db = await getDb();
        await db.command({ ping: 1 });
        return res.json({ success: true, database: "connected", engine: "MongoDB Atlas" });
    } catch (error) {
        console.error("DATABASE TEST ERROR:", error.message);
        return res.status(500).json({ success: false, database: "disconnected", error: "MongoDB connection failed." });
    }
});

/*
=========================================================
HEALTH CHECK
=========================================================
*/

app.get("/healthz", (req, res) => {
    res.status(200).json({ status: "ok" });
});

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

        // Do not block the HTTP listener on Atlas startup; log connection/index errors clearly.
        require("./database/mongo").ensureIndexes()
            .then(() => console.log("CAPSU Connect: MongoDB indexes ready"))
            .catch(error => console.error("CAPSU Connect MongoDB initialization ERROR:", error.message));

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