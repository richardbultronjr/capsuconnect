
"use strict";

require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");

// =========================================================
// ROUTES
// =========================================================

const profileRoutes = require("./routes/profile");
const authRoutes = require("./routes/auth");
const registrationRoutes = require("./routes/registration");
const announcementRoutes = require("./routes/announcements");
const userRoutes = require("./routes/users");
const roleRoutes = require("./routes/roles");
const meetingRoutes = require("./routes/meetings");
const emailListRoutes = require("./routes/email-lists");
const guestRoutes = require("./routes/guests");
const studentRoutes = require("./routes/student");
const facultyRoutes = require("./routes/faculty");
const messageRoutes = require("./routes/messages");
const courseRoutes = require("./routes/courses");
const notificationRoutes = require("./routes/notifications");

// =========================================================
// SOCKET INITIALIZERS
// =========================================================

const { initializeMeetingSocket } = require("./socket/meeting");
const { initializeChatSocket } = require("./socket/chat");

// =========================================================
// APP AND HTTP SERVER
// =========================================================

const app = express();
const server = http.createServer(app);

// =========================================================
// CENTRALIZED CORS CONFIGURATION
// Used by BOTH Express and Socket.IO.
// =========================================================

const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean)
    .map(value => {
        try {
            const url = new URL(
                value.includes("://") ? value : `https://${value}`
            );
            return url.origin;
        } catch {
            return null;
        }
    })
    .filter(Boolean);

const staticOrigins = [
    "https://capsuconnect.vercel.app",
    "https://capsuconnect.onrender.com",
    "https://www.capsuconnect.onrender.com",
    "https://capsuconnect-api.onrender.com",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://localhost:5500"
];

const allowedOrigins = new Set([
    ...configuredOrigins,
    ...staticOrigins
]);

// Allow Render and Vercel preview deployments.
const allowedOriginPatterns = [
    /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.onrender\.com$/i,
    /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.vercel\.app$/i,

    // Local network development.
    /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i
];

function isOriginAllowed(origin) {
    // Allow requests without Origin, such as curl and health checks.
    if (!origin) return true;

    if (allowedOrigins.has(origin)) {
        return true;
    }

    return allowedOriginPatterns.some(pattern =>
        pattern.test(origin)
    );
}

// Express CORS options.
const corsOptions = {
    origin(origin, callback) {
        if (isOriginAllowed(origin)) {
            return callback(null, true);
        }

        console.error("[CORS] Rejected origin:", origin);
        return callback(null, false);
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "Accept"
    ],

    exposedHeaders: [
        "Content-Length"
    ],

    maxAge: 86400
};

// =========================================================
// SOCKET.IO
// =========================================================

const io = new Server(server, {
    cors: {
        origin(origin, callback) {
            if (isOriginAllowed(origin)) {
                return callback(null, true);
            }

            console.error("[Socket.IO CORS] Rejected origin:", origin);
            return callback(new Error("Origin not allowed"));
        },

        credentials: true,

        methods: [
            "GET",
            "POST"
        ]
    },

    transports: [
        "websocket",
        "polling"
    ],

    pingInterval: 25000,
    pingTimeout: 20000,
    maxHttpBufferSize: 1e6,

    connectionStateRecovery: {
        maxDisconnectionDuration: 120000,
        skipMiddlewares: false
    }
});

// =========================================================
// MEETING AND CHAT SOCKET INITIALIZATION
// Only ONE initialization for each socket system.
// =========================================================

app.set("io", io);
require("./services/meeting-realtime").setIo(io);
initializeMeetingSocket(io);
initializeChatSocket(io);

// =========================================================
// SOCKET.IO CONNECTION DIAGNOSTICS
// =========================================================

io.on("connection", (socket) => {
    console.log("[SOCKET] Client connected:", socket.id);
    console.log("[SOCKET] Client origin:", socket.handshake.headers.origin);

    socket.on("disconnect", (reason) => {
        console.log("[SOCKET] Client disconnected:", socket.id, reason);
    });
});

io.engine.on("connection_error", (error) => {
    console.error("[SOCKET] CONNECTION ERROR:", {
        code: error.code,
        message: error.message,
        context: error.context
    });
});
// =========================================================
// GENERAL MIDDLEWARE
// =========================================================

app.use(cors(corsOptions));

// Express 5-compatible preflight handling.
app.options(/.*/, cors(corsOptions));

// Signed LiveKit webhook must receive the untouched request body for signature verification.
app.post("/api/livekit/webhook", express.raw({ type: "*/*", limit: "1mb" }),
    require("./services/meeting-livekit-webhook").handleLivekitWebhook);

app.use(express.json({
    limit: "55mb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "45mb"
}));

// =========================================================
// PROFILE IMAGE RETRIEVAL FROM MONGODB
// =========================================================

app.get("/assets/:id/profile.jpg", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return next();
        }

        const { getDb } = require("./database/mongo");
        const db = await getDb();

        const doc = await db.collection("profile_images").findOne(
            { user_id: id },
            {
                projection: {
                    _id: 0,
                    data_base64: 1,
                    image_data: 1,
                    content_type: 1
                }
            }
        );

        // Pending registration photos should only be fetched through the
        // authenticated administrator review endpoint.
        const account = await db.collection("users").findOne({ id }, { projection: { account_status: 1 } });
        if (!account || String(account.account_status) !== "active") return next();
        const { imageBytes } = require("./services/registration-images");
        const bytes = imageBytes(doc);
        if (!bytes?.length) return next();

        res.set({
            "Content-Type": doc.content_type || "image/jpeg",
            "Cache-Control": "public, max-age=3600",
            "Cross-Origin-Resource-Policy": "cross-origin"
        });

        return res.send(bytes);

    } catch (error) {
        console.error("PROFILE IMAGE ERROR:", error.message);
        return next();
    }
});

// Never serve old school-ID files directly through express.static.
// Administrators can access legacy files through /api/users/:id/school-id/:side.
app.use("/assets/:folder/:filename", (req, res, next) => {
    // Express has already decoded route parameters, including encoded dashes.
    if (/^[FB]-[^/]+\.(?:jpg|png|webp)$/i.test(String(req.params.filename || ""))) return res.sendStatus(404);
    return next();
});

// =========================================================
// STATIC FILES
// =========================================================

app.use(
    express.static(
        path.join(__dirname, "public"),
        {
            maxAge:
                process.env.NODE_ENV === "production"
                    ? "1h"
                    : 0
        }
    )
);

// =========================================================
// ROOT
// =========================================================

app.get("/", (req, res) => {
    res.redirect("/student-login.html");
});

// =========================================================
// MEETING ROOM PAGE
// =========================================================

app.get("/meeting/:code", (req, res) => {
    res.sendFile(
        path.join(
            __dirname,
            "public",
            "meeting",
            "meetings.html"
        )
    );
});

// =========================================================
// API ROUTES
// =========================================================

app.use("/api/auth", authRoutes);
app.use("/api/registration", registrationRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/users", userRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/email-lists", emailListRoutes);
app.use("/api/guests", guestRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/notifications", notificationRoutes);

// =========================================================
// API TEST
// =========================================================

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "CAPSU Connect API is running."
    });
});

// =========================================================
// DATABASE TEST
// =========================================================

app.get("/api/db-test", async (req, res) => {
    try {
        const { getDb } = require("./database/mongo");
        const db = await getDb();

        await db.command({ ping: 1 });

        return res.json({
            success: true,
            database: "connected",
            engine: "MongoDB Atlas"
        });

    } catch (error) {
        console.error("DATABASE TEST ERROR:", error.message);

        return res.status(500).json({
            success: false,
            database: "disconnected",
            error: "MongoDB connection failed."
        });
    }
});

// =========================================================
// HEALTH CHECKS
// =========================================================

app.get("/healthz", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        server: "online",
        timestamp: new Date().toISOString(),
        socket: io.engine ? "enabled" : "disabled"
    });
});

// =========================================================
// API 404
// =========================================================

app.use("/api", (req, res) => {
    return res.status(404).json({
        success: false,
        message: `API route not found: ${req.method} ${req.originalUrl}`
    });
});

// =========================================================
// GENERAL ERROR HANDLER
// =========================================================

app.use((error, req, res, next) => {
    console.error("EXPRESS ERROR:", error);

    if (res.headersSent) {
        return next(error);
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// =========================================================
// START SERVER
// =========================================================

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";

server.listen(PORT, HOST, () => {

    // Start the expiry scheduler whenever MongoDB connects. Index creation
    // is independent, so an index warning cannot disable automatic meeting end.
    const { getDb, ensureIndexes } = require("./database/mongo");
    const { startMeetingLifecycle } = require("./services/meeting-lifecycle");
    getDb().then(db => {
        startMeetingLifecycle(db, io);
        require("./services/announcement-email-delivery").startAnnouncementEmailWorker(db);
    })
        .catch(error => console.error("CAPSU meeting expiry startup ERROR:", error.message));
    ensureIndexes().then(() => console.log("CAPSU Connect: MongoDB indexes ready"))
        .catch(error => console.error("CAPSU Connect MongoDB indexes ERROR:", error.message));

    console.log("");
    console.log("==========================================");
    console.log("          CAPSU CONNECT SERVER");
    console.log("==========================================");
    console.log("");

    console.log(`Local: http://localhost:${PORT}`);
    console.log(`Port:  ${PORT}`);
    console.log("");

    console.log("REST API:          ENABLED");
    console.log("Socket.IO:         ENABLED");
    console.log("Meeting Socket:    ENABLED");
    console.log("WebRTC Signaling:  ENABLED");
    console.log("");

    console.log("Meetings API:      /api/meetings");
    console.log("Meeting rooms:     /meeting/:code");
    console.log("");

    console.log("Allowed CORS origins:");
    [...allowedOrigins].forEach(origin => {
        console.log(" -", origin);
    });
});

// =========================================================
// GRACEFUL SHUTDOWN
// =========================================================

let isShuttingDown = false;

function shutdown(signal) {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Shutting down...`);
    require("./services/announcement-email-delivery").stopAnnouncementEmailWorker();

    io.close(() => {
        console.log("Socket.IO server closed.");

        server.close(() => {
            console.log("HTTP server closed.");
            process.exit(0);
        });
    });

    // Prevent an indefinitely hanging shutdown.
    setTimeout(() => {
        console.error("Forced shutdown after timeout.");
        process.exit(1);
    }, 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
