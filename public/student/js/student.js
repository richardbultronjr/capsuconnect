"use strict";

/*
=========================================================
CAPSU CONNECT
STUDENT JAVASCRIPT

FILE:
public/student/js/student.js

IMPORTANT:
---------------------------------------------------------
Shared API:
    /api/meetings

Student API:
    /api/student/...

Messages:
    /api/messages/...

Meeting room:
    /meeting/{code}
=========================================================
*/


/* =====================================================
   CONFIGURATION
===================================================== */

const API_BASE = "https://capsuconnect-api.onrender.com/api";


let currentUser = null;

let conversations = [];

let facultyMembers = [];

let messageRecipientStudents = [];
let recipientSearchTimer = null;
let currentConversationId = null;


/* =====================================================
   DOM HELPERS
===================================================== */

function $(id) {

    return document.getElementById(id);

}


function setText(
    id,
    value
) {

    const element =
        document.getElementById(id);

    if (element) {

        element.textContent =
            value ?? "";

    }

}


/* =====================================================
   ROLE
===================================================== */

function formatRole(role) {

    const value =
        String(
            role || ""
        )
            .trim()
            .toLowerCase();


    switch (value) {

        case "admin":
            return "Administrator";

        case "faculty":
            return "Faculty";

        case "staff":
            return "Staff";

        case "student":
            return "Student";

        default:
            return "";

    }

}


/* =====================================================
   TEXT HELPERS
===================================================== */

function truncateText(
    value,
    maxLength = 150
) {

    const text =
        String(
            value ?? ""
        )
            .trim();


    if (
        text.length <= maxLength
    ) {

        return text;

    }


    return (
        text
            .substring(
                0,
                maxLength
            )
            .trim() +
        "..."
    );

}


function escapeHtml(
    value
) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


function escapeJs(
    value
) {

    return String(
        value ?? ""
    )
        .replace(
            /\\/g,
            "\\\\"
        )
        .replace(
            /'/g,
            "\\'"
        )
        .replace(
            /"/g,
            '\\"'
        )
        .replace(
            /\r/g,
            "\\r"
        )
        .replace(
            /\n/g,
            "\\n"
        );

}


/* =====================================================
   DATE HELPERS
===================================================== */

function formatStudentDate(
    value
) {

    if (!value) {

        return "Date unavailable";

    }


    const date =
        new Date(
            value
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return String(
            value
        );

    }


    return date.toLocaleDateString(
        undefined,
        {
            year: "numeric",
            month: "short",
            day: "numeric"
        }
    );

}


function formatStudentTime(
    value
) {

    if (!value) {

        return "";

    }


    const date =
        new Date(
            value
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return String(
            value
        );

    }


    return date.toLocaleTimeString(
        undefined,
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );

}


function formatDate(
    value
) {

    if (!value) {

        return "Unknown date";

    }


    const date =
        new Date(
            value
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return String(
            value
        );

    }


    return date.toLocaleString(
        undefined,
        {
            dateStyle: "medium",
            timeStyle: "short"
        }
    );

}


/* =====================================================
   INITIALS
===================================================== */

function initials(
    name
) {

    if (!name) {

        return "ST";

    }


    const parts =
        String(
            name
        )
            .trim()
            .split(
                /\s+/
            );


    return parts
        .slice(
            0,
            2
        )
        .map(
            part =>
                part
                    .charAt(0)
                    .toUpperCase()
        )
        .join("");

}


/* =====================================================
   TOAST
===================================================== */

function showToast(
    message
) {

    const toast =
        $("toast");


    if (!toast) {

        console.log(
            message
        );

        return;

    }


    toast.textContent =
        message;


    toast.classList.add(
        "show"
    );


    setTimeout(
        () => {

            toast.classList.remove(
                "show"
            );

        },
        3000
    );

}


/* =====================================================
   AUTHENTICATION
===================================================== */

function getToken() {

    return (

        localStorage.getItem(
            "capsuToken"
        ) ||

        localStorage.getItem(
            "token"
        ) ||

        localStorage.getItem(
            "authToken"
        ) ||

        sessionStorage.getItem(
            "capsuToken"
        ) ||

        sessionStorage.getItem(
            "token"
        ) ||

        sessionStorage.getItem(
            "authToken"
        ) ||

        ""

    );

}


function getStoredUser() {

    const raw =

        localStorage.getItem(
            "capsuUser"
        ) ||

        localStorage.getItem(
            "user"
        ) ||

        sessionStorage.getItem(
            "capsuUser"
        ) ||

        sessionStorage.getItem(
            "user"
        );


    if (!raw) {

        return null;

    }


    try {

        return JSON.parse(
            raw
        );

    } catch (error) {

        console.error(
            "Invalid stored user:",
            error
        );

        return null;

    }

}


/* =====================================================
   LOGOUT
===================================================== */

async function logout() {

    const token =
        getToken();


    const userId =
        currentUser?.id;


    /*
    -----------------------------------------------------
    Notify backend
    -----------------------------------------------------
    */

    try {

        if (
            token &&
            userId
        ) {

            await fetch(
                "https://capsuconnect-api.onrender.com/api/auth/logout",
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        Authorization:
                            `Bearer ${token}`

                    },

                    body:
                        JSON.stringify({

                            user_id:
                                userId

                        })

                }
            );

        }

    } catch (error) {

        console.warn(
            "Logout request failed:",
            error
        );

    }


    /*
    -----------------------------------------------------
    Clear local authentication
    -----------------------------------------------------
    */

    localStorage.removeItem(
        "capsuToken"
    );

    localStorage.removeItem(
        "capsuUser"
    );

    localStorage.removeItem(
        "token"
    );

    localStorage.removeItem(
        "authToken"
    );

    localStorage.removeItem(
        "user"
    );


    sessionStorage.removeItem(
        "capsuToken"
    );

    sessionStorage.removeItem(
        "capsuUser"
    );

    sessionStorage.removeItem(
        "token"
    );

    sessionStorage.removeItem(
        "authToken"
    );

    sessionStorage.removeItem(
        "user"
    );

    // Clear every legacy authentication alias so Back cannot restore a session.
    const extraAuthKeys = [
        "capsu_token", "capsu_user", "capsuRole", "role",
        "currentUser", "accessToken", "jwt", "jwtToken"
    ];
    for (const key of extraAuthKeys) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    }

    window.location.replace(
        "/login.html"
    );

}


/* =====================================================
   API HELPER
=====================================================

IMPORTANT:

api("/meetings")
        ↓
/api/meetings

api("/api/meetings")
        ↓
/api/meetings

api("/student/me")
        ↓
/api/student/me

api("/api/student/me")
        ↓
/api/student/me

api("/messages/conversations")
        ↓
/api/messages/conversations

===================================================== */

async function api(
    endpoint,
    options = {}
) {

    let url =
        String(
            endpoint || ""
        )
            .trim();


    /*
    -----------------------------------------------------
    Ensure leading slash
    -----------------------------------------------------
    */

    if (
        !url.startsWith("/")
    ) {

        url =
            "/" +
            url;

    }


    /*
    -----------------------------------------------------
    Remove existing /api prefix
    -----------------------------------------------------
    */

    if (
        url === "/api"
    ) {

        url = "/";

    } else if (
        url.startsWith(
            "/api/"
        )
    ) {

        url =
            url.substring(
                4
            );

    }


    /*
    -----------------------------------------------------
    IMPORTANT
    -----------------------------------------------------

    Always use API_BASE.

    Example:

    /meetings

    becomes:

    /api/meetings
    -----------------------------------------------------
    */

    url =
        `${API_BASE}${url}`;


    console.log(
        "CAPSU API:",
        url
    );


    /*
    -----------------------------------------------------
    TOKEN
    -----------------------------------------------------
    */

    const token =
        getToken();


    /*
    -----------------------------------------------------
    HEADERS
    -----------------------------------------------------
    */

    const headers = {

        Accept:
            "application/json",

        ...(options.headers || {})

    };


    /*
    -----------------------------------------------------
    JSON BODY
    -----------------------------------------------------
    */

    if (
        options.body &&
        !(
            options.body
            instanceof
            FormData
        )
    ) {

        headers[
            "Content-Type"
        ] =
            "application/json";

    }


    /*
    -----------------------------------------------------
    AUTHORIZATION
    -----------------------------------------------------
    */

    if (token) {

        headers.Authorization =
            `Bearer ${token}`;

    }


    /*
    -----------------------------------------------------
    REQUEST
    -----------------------------------------------------
    */

    let response;


    try {

        response =
            await fetch(
                url,
                {

                    ...options,

                    headers

                }
            );

    } catch (error) {

        console.error(
            "CAPSU API NETWORK ERROR:",
            error
        );


        throw new Error(
            "Cannot connect to CAPSU Connect server."
        );

    }


    /*
    -----------------------------------------------------
    RESPONSE TYPE
    -----------------------------------------------------
    */

    const contentType =
        response.headers.get(
            "content-type"
        ) || "";


    const responseText =
        await response.text();


    let data =
        {};


    /*
    -----------------------------------------------------
    JSON
    -----------------------------------------------------
    */

    if (
        contentType.includes(
            "application/json"
        )
    ) {

        try {

            data =
                responseText
                    ? JSON.parse(
                        responseText
                    )
                    : {};

        } catch (error) {

            console.error(
                "Invalid JSON response:",
                responseText
            );


            throw new Error(
                "Server returned invalid JSON."
            );

        }

    } else {

        console.error(
            "Server returned non-JSON:",
            responseText
        );


        throw new Error(
            `Server returned HTTP ${response.status}.`
        );

    }


    /*
    -----------------------------------------------------
    HTTP ERROR
    -----------------------------------------------------
    */

    if (
        !response.ok
    ) {

        console.error(
            "CAPSU API ERROR:",
            url,
            response.status,
            data
        );


        throw new Error(

            data.message ||

            data.error ||

            `Request failed with HTTP ${response.status}.`

        );

    }


    /*
    -----------------------------------------------------
    APPLICATION ERROR
    -----------------------------------------------------
    */

    if (
        data.success === false
    ) {

        throw new Error(

            data.message ||

            "Request failed."

        );

    }


    return data;

}


/* =====================================================
   SECTION NAVIGATION
===================================================== */

function showSection(
    section
) {

    /*
    -----------------------------------------------------
    Hide all sections
    -----------------------------------------------------
    */

    document
        .querySelectorAll(
            ".page-section"
        )
        .forEach(
            element => {

                element.classList.remove(
                    "active"
                );

            }
        );


    /*
    -----------------------------------------------------
    Show selected section
    -----------------------------------------------------
    */

    const target =
        $(
            `section-${section}`
        );


    if (target) {

        target.classList.add(
            "active"
        );

    }


    /*
    -----------------------------------------------------
    Navigation state
    -----------------------------------------------------
    */

    document
        .querySelectorAll(
            ".nav-item"
        )
        .forEach(
            button => {

                button.classList.toggle(
                    "active",
                    button.dataset.section ===
                        section
                );

            }
        );


    /*
    -----------------------------------------------------
    Load section data
    -----------------------------------------------------
    */

    switch (
        section
    ) {

        case "dashboard":

            loadDashboard();

            break;


        case "announcements":

            loadAnnouncements();

            break;


        case "meetings":

            loadMeetings();

            break;


        case "messages":

            loadConversations();

            break;


        case "faculty":

            loadFaculty();

            break;


        case "profile":

            loadProfile();

            break;

    }

}


/* =====================================================
   USER MENU
===================================================== */

function toggleUserMenu() {

    const menu =
        $("userDropdown");


    if (!menu) {

        return;

    }


    menu.classList.toggle(
        "show"
    );

}


document.addEventListener(
    "click",
    event => {

        const menu =
            $("userDropdown");

        const userMenu =
            document.querySelector(
                ".user-menu"
            );


        if (
            menu &&
            userMenu &&
            !userMenu.contains(
                event.target
            )
        ) {

            menu.classList.remove(
                "show"
            );

        }

    }
);


/* =====================================================
   USER INFORMATION
===================================================== */

function getFullName(
    user
) {

    if (!user) {

        return "Student";

    }


    const name =
        [
            user.first_name,
            user.last_name
        ]
            .filter(Boolean)
            .join(" ")
            .trim();


    return (

        name ||

        user.username ||

        "Student"

    );

}


function updateUserDisplay() {

    const name =
        getFullName(
            currentUser
        );


    const userInitials =
        initials(
            name
        );


    setText(
        "headerName",
        name
    );


    setAvatarElement("headerInitials", userInitials, currentUser?.avatar);
    setAvatarElement("sideAvatar", userInitials, currentUser?.avatar);
    setAvatarElement("profileAvatar", userInitials, currentUser?.avatar);
    setAvatarElement("profilePhotoPreview", userInitials, currentUser?.avatar);


    setText(
        "dashboardName",
        name
    );


    setText(
        "profileName",
        name
    );





    const course =
        currentUser?.course ||
        "Student";


    setText(
        "dashboardCourse",
        course
    );


    setText(
        "profileRole",
        "Student"
    );


    if (
        $("profileUsername")
    ) {

        $("profileUsername")
            .value =
                currentUser?.username ||
                "";

    }


    if (
        $("profileEmailInput")
    ) {

        $("profileEmailInput")
            .value =
                currentUser?.email ||
                "";

    }

}


/* =====================================================
   LOAD CURRENT USER
===================================================== */

async function loadCurrentUser() {

    const token =
        getToken();


    console.log(
        "CAPSU Student authentication:",
        token
            ? "TOKEN FOUND"
            : "TOKEN MISSING"
    );


    /*
    -----------------------------------------------------
    Token required
    -----------------------------------------------------
    */

    if (!token) {

        window.location.replace(
            "/login.html"
        );


        return false;

    }


    try {

        const response =
            await api(
                "/student/me"
            );


        currentUser =
            response.user ||
            response.data?.user ||
            response.data ||
            null;


        if (!currentUser) {

            throw new Error(
                "Student account information was not returned."
            );

        }


        /*
        -------------------------------------------------
        Role protection
        -------------------------------------------------
        */

        const role =
            String(
                currentUser.role ||
                ""
            )
                .trim()
                .toLowerCase();


        if (
            role !== "student"
        ) {

            console.warn(
                "Student page opened by:",
                role
            );


            if (
                role === "admin"
            ) {

                window.location.replace(
                    "/admin/admin.html"
                );

            } else if (
                role === "faculty"
            ) {

                window.location.replace(
                    "/faculty/faculty.html"
                );

            } else if (
                role === "staff"
            ) {

                window.location.replace(
                    "/staff/staff.html"
                );

            } else {

                logout();

            }


            return false;

        }


        /*
        -------------------------------------------------
        Synchronize user
        -------------------------------------------------
        */

        localStorage.setItem(
            "capsuUser",
            JSON.stringify(
                currentUser
            )
        );


        localStorage.setItem(
            "user",
            JSON.stringify(
                currentUser
            )
        );


        sessionStorage.setItem(
            "capsuUser",
            JSON.stringify(
                currentUser
            )
        );


        updateUserDisplay();


        console.log(
            "Student authenticated:",
            currentUser
        );


        return true;

    } catch (error) {

        console.error(
            "Student authentication failed:",
            error
        );


        const message =
            String(
                error.message ||
                ""
            )
                .toLowerCase();


        /*
        -------------------------------------------------
        Invalid token
        -------------------------------------------------
        */

        if (

            message.includes(
                "session"
            ) ||

            message.includes(
                "authentication"
            ) ||

            message.includes(
                "token"
            ) ||

            message.includes(
                "401"
            )

        ) {

            logout();

            return false;

        }


        /*
        -------------------------------------------------
        Fallback to local user
        -------------------------------------------------
        */

        const savedUser =
            getStoredUser();


        if (savedUser) {

            const role =
                String(
                    savedUser.role ||
                    ""
                )
                    .toLowerCase();


            if (
                role === "student"
            ) {

                currentUser =
                    savedUser;


                updateUserDisplay();


                console.warn(
                    "Using locally stored student information."
                );


                return true;

            }

        }


        showToast(
            error.message ||
            "Unable to authenticate."
        );


        return false;

    }

}


/* =====================================================
   DASHBOARD
===================================================== */

async function loadDashboard() {

    await Promise.allSettled([

        loadDashboardAnnouncements(),

        loadDashboardMeetings(),

        loadDashboardStatistics()

    ]);

}


/* =====================================================
   DASHBOARD STATISTICS
===================================================== */

async function loadDashboardStatistics() {

    try {

        const response =
            await api(
                "/student/statistics"
            );


        const statistics =
            response.statistics ||
            {};


        setText(
            "statAnnouncements",
            statistics.announcements ||
            0
        );


        setText(
            "statMeetings",
            statistics.meetings ||
            0
        );


        setText(
            "statMessages",
            statistics.messages ||
            0
        );


        setText(
            "statFaculty",
            statistics.faculty ||
            0
        );

    } catch (error) {

        console.error(
            "Statistics unavailable:",
            error
        );


        setText(
            "statAnnouncements",
            0
        );


        setText(
            "statMeetings",
            0
        );


        setText(
            "statMessages",
            0
        );


        setText(
            "statFaculty",
            0
        );

    }

}


/* =====================================================
   DASHBOARD ANNOUNCEMENTS
===================================================== */

async function loadDashboardAnnouncements() {

    console.log(
        "Dashboard: loading announcements..."
    );


    const container =
        $("dashboardAnnouncements");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="loading">
            Loading announcements...
        </div>
    `;


    try {

        /*
        -------------------------------------------------
        Shared announcements endpoint
        -------------------------------------------------
        */

        const response =
            await api(
                "/announcements"
            );


        const announcements =
            Array.isArray(
                response?.announcements
            )
                ? response.announcements
                : [];


        /*
        -------------------------------------------------
        Update counters
        -------------------------------------------------
        */

        setText(
            "statAnnouncements",
            announcements.length
        );


        const notificationCount =
            $("notificationCount");


        if (
            notificationCount
        ) {

            notificationCount.textContent =
                announcements.length;

        }


        /*
        -------------------------------------------------
        Empty
        -------------------------------------------------
        */

        if (
            !announcements.length
        ) {

            container.innerHTML = `

                <div class="empty-state">

                    <div class="empty-state-icon">
                        📢
                    </div>

                    <h3>
                        No announcements yet
                    </h3>

                    <p>
                        There are currently no announcements.
                    </p>

                </div>

            `;

            return;

        }


        /*
        -------------------------------------------------
        Latest five
        -------------------------------------------------
        */

        const latest =
            announcements.slice(
                0,
                5
            );


        container.innerHTML =
            latest
                .map(
                    announcement => {

                        const id =
                            Number(
                                announcement.id
                            ) || 0;


                        const title =
                            escapeHtml(
                                announcement.title ||
                                "Announcement"
                            );


                        const content =
                            escapeHtml(
                                truncateText(
                                    announcement.content ||
                                    "",
                                    150
                                )
                            );


                        const author =
                            escapeHtml(
                                announcement.author ||
                                "CAPSU"
                            );


                        const role =
                            formatRole(
                                announcement.author_role
                            );


                        const date =
                            formatStudentDate(
                                announcement.created_at
                            );


                        return `

                            <div
                                class="dashboard-announcement-item"
                                onclick="openAnnouncementFromDashboard(${id})"
                            >

                                <div
                                    class="dashboard-announcement-icon"
                                >
                                    📢
                                </div>


                                <div
                                    class="dashboard-announcement-content"
                                >

                                    <h4>
                                        ${title}
                                    </h4>


                                    <p>
                                        ${content}
                                    </p>


                                    <div
                                        class="dashboard-announcement-meta"
                                    >

                                        <span>
                                            ${author}
                                        </span>


                                        ${
                                            role
                                                ? `
                                                    <span>
                                                        •
                                                    </span>

                                                    <span>
                                                        ${escapeHtml(
                                                            role
                                                        )}
                                                    </span>
                                                `
                                                : ""
                                        }


                                        <span>
                                            •
                                        </span>


                                        <span>
                                            ${escapeHtml(
                                                date
                                            )}
                                        </span>

                                    </div>

                                </div>

                            </div>

                        `;

                    }
                )
                .join("");


    } catch (error) {

        console.error(
            "Dashboard announcements error:",
            error
        );


        container.innerHTML = `

            <div class="error-message">

                <strong>
                    Unable to load announcements.
                </strong>

                <p>
                    ${escapeHtml(
                        error.message ||
                        "Unknown error."
                    )}
                </p>


                <button
                    type="button"
                    onclick="loadDashboardAnnouncements()"
                >
                    Try Again
                </button>

            </div>

        `;

    }

}


/* =====================================================
   OPEN ANNOUNCEMENT
===================================================== */

function openAnnouncementFromDashboard(
    announcementId
) {

    showSection(
        "announcements"
    );


    window.currentAnnouncementId =
        Number(
            announcementId
        ) || null;

}


window.openAnnouncementFromDashboard =
    openAnnouncementFromDashboard;


/* =====================================================
   DASHBOARD MEETINGS
=====================================================

IMPORTANT:

Uses:

GET /api/meetings

Same API as Faculty/Admin.
===================================================== */

async function loadDashboardMeetings() {

    const container =
        $("dashboardMeetings");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="loading">
            Loading meetings...
        </div>
    `;


    try {

        /*
        -------------------------------------------------
        SHARED MEETING API
        -------------------------------------------------

        api("/meetings")
        =>
        /api/meetings
        -------------------------------------------------
        */

        const response =
            await api(
                "/meetings"
            );


        const meetings =
            Array.isArray(
                response?.meetings
            )
                ? response.meetings
                : Array.isArray(
                    response?.data
                )
                    ? response.data
                    : [];


        /*
        -------------------------------------------------
        Update counter
        -------------------------------------------------
        */

        setText(
            "statMeetings",
            meetings.length
        );


        /*
        -------------------------------------------------
        Empty
        -------------------------------------------------
        */

        if (
            !meetings.length
        ) {

            container.innerHTML = `

                <div class="empty-state">

                    <div class="empty-state-icon">
                        🎥
                    </div>

                    <h3>
                        No upcoming meetings
                    </h3>

                    <p>
                        You don't have any meetings
                        scheduled at the moment.
                    </p>

                </div>

            `;

            return;

        }


        /*
        -------------------------------------------------
        Latest five
        -------------------------------------------------
        */

        container.innerHTML =
            meetings
                .slice(
                    0,
                    5
                )
                .map(
                    renderStudentMeeting
                )
                .join("");


    } catch (error) {

        console.error(
            "Dashboard meetings error:",
            error
        );


        container.innerHTML = `

            <div class="error-message">

                <strong>
                    Unable to load meetings.
                </strong>

                <p>
                    ${escapeHtml(
                        error.message ||
                        "Unable to load meetings."
                    )}
                </p>


                <button
                    type="button"
                    onclick="loadDashboardMeetings()"
                >
                    Try Again
                </button>

            </div>

        `;

    }

}


/* =====================================================
   ANNOUNCEMENTS
===================================================== */

async function loadAnnouncements() {

    console.log(
        "Loading student announcements..."
    );


    const container =
        $("announcementsList");


    if (container) {

        container.innerHTML = `
            <div class="loading">
                Loading announcements...
            </div>
        `;

    }


    try {

        /*
        -------------------------------------------------
        Shared announcements API
        -------------------------------------------------
        */

        const response =
            await api(
                "/announcements"
            );


        const announcements =
            Array.isArray(
                response?.announcements
            )
                ? response.announcements
                : [];


        console.log(
            "Announcements loaded:",
            announcements
        );


        renderAnnouncements(
            announcements
        );


        updateAnnouncementCounters(
            announcements.length
        );


    } catch (error) {

        console.error(
            "Announcements error:",
            error
        );


        if (container) {

            container.innerHTML = `

                <div class="error-message">

                    <strong>
                        Unable to load announcements.
                    </strong>

                    <p>
                        ${escapeHtml(
                            error.message ||
                            ""
                        )}
                    </p>


                    <button
                        type="button"
                        onclick="loadAnnouncements()"
                    >
                        Try Again
                    </button>

                </div>

            `;

        }

    }

}


function renderAnnouncements(
    announcements
) {

    const container =
        $("announcementsList");


    if (!container) {

        return;

    }


    if (
        !Array.isArray(
            announcements
        ) ||
        announcements.length === 0
    ) {

        container.innerHTML = `

            <div class="empty-state">

                <div class="empty-icon">
                    📢
                </div>

                <h3>
                    No announcements
                </h3>

                <p>
                    There are currently no announcements
                    available.
                </p>

            </div>

        `;

        return;

    }


    container.innerHTML =
        announcements
            .map(
                announcement => {

                    const title =
                        escapeHtml(
                            announcement.title ||
                            "Announcement"
                        );


                    const content =
                        escapeHtml(
                            announcement.content ||
                            ""
                        );


                    const author =
                        escapeHtml(
                            announcement.author ||
                            "CAPSU"
                        );


                    const authorRole =
                        escapeHtml(
                            formatRole(
                                announcement.author_role
                            )
                        );


                    const date =
                        formatStudentDate(
                            announcement.created_at
                        );


                    return `

                        <article
                            class="announcement-card"
                        >

                            <div
                                class="announcement-card-header"
                            >

                                <div
                                    class="announcement-icon"
                                >
                                    📢
                                </div>


                                <div
                                    class="announcement-heading"
                                >

                                    <h3>
                                        ${title}
                                    </h3>


                                    <div
                                        class="announcement-meta"
                                    >

                                        <span>
                                            ${author}
                                        </span>


                                        ${
                                            authorRole
                                                ? `
                                                    <span>
                                                        •
                                                    </span>

                                                    <span>
                                                        ${authorRole}
                                                    </span>
                                                `
                                                : ""
                                        }


                                        <span>
                                            •
                                        </span>


                                        <span>
                                            ${date}
                                        </span>

                                    </div>

                                </div>

                            </div>


                            <div
                                class="announcement-content"
                            >
                                ${content.replace(
                                    /\n/g,
                                    "<br>"
                                )}
                            </div>

                        </article>

                    `;

                }
            )
            .join("");

}


function updateAnnouncementCounters(
    count
) {

    const safeCount =
        Number(
            count
        ) || 0;


    setText(
        "statAnnouncements",
        safeCount
    );


    const notification =
        $("notificationCount");


    if (
        notification
    ) {

        notification.textContent =
            String(
                safeCount
            );

    }


    const badge =
        $("announcementBadge");


    if (
        badge
    ) {

        badge.textContent =
            String(
                safeCount
            );


        if (
            safeCount > 0
        ) {

            badge.classList.remove(
                "hidden"
            );

        } else {

            badge.classList.add(
                "hidden"
            );

        }

    }

}


function updateAnnouncementBadge(
    count
) {

    const badge =
        $("notificationCount");


    if (!badge) {

        return;

    }


    if (
        Number(count) > 0
    ) {

        badge.textContent =
            count;

        badge.classList.remove(
            "hidden"
        );

    } else {

        badge.textContent =
            "";

        badge.classList.add(
            "hidden"
        );

    }

}


/* =====================================================
   MEETINGS
=====================================================

IMPORTANT:

Student now uses:

GET /api/meetings

NOT:

GET /api/student/meetings
===================================================== */

async function loadMeetings() {

    const container =
        $("meetingList");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="loading">
            Loading meetings...
        </div>
    `;


    try {

        /*
        -------------------------------------------------
        SAME API USED BY FACULTY AND ADMIN
        -------------------------------------------------
        */

        const response =
            await api(
                "/meetings"
            );


        const meetings =
            Array.isArray(
                response?.meetings
            )
                ? response.meetings
                : Array.isArray(
                    response?.data
                )
                    ? response.data
                    : [];


        /*
        -------------------------------------------------
        Update count
        -------------------------------------------------
        */

        setText(
            "statMeetings",
            meetings.length
        );


        /*
        -------------------------------------------------
        Empty
        -------------------------------------------------
        */

        if (
            !meetings.length
        ) {

            container.innerHTML = `

                <div class="empty-state">

                    <div class="empty-state-icon">
                        🎥
                    </div>

                    <h3>
                        No meetings scheduled
                    </h3>

                    <p>
                        Your scheduled meetings will
                        appear here.
                    </p>

                </div>

            `;

            return;

        }


        /*
        -------------------------------------------------
        Render
        -------------------------------------------------
        */

        container.innerHTML =
            meetings
                .map(
                    renderStudentMeeting
                )
                .join("");


    } catch (error) {

        console.error(
            "Student meetings error:",
            error
        );


        container.innerHTML = `

            <div class="error-message">

                <strong>
                    Unable to load meetings.
                </strong>

                <p>
                    ${escapeHtml(
                        error.message ||
                        "Unable to load meetings."
                    )}
                </p>


                <button
                    type="button"
                    onclick="loadMeetings()"
                >
                    Try Again
                </button>

            </div>

        `;

    }

}


/* =====================================================
   RENDER STUDENT MEETING
===================================================== */

function renderStudentMeeting(
    meeting
) {

    const roomCode =
        meeting.room_id ||
        meeting.code ||
        meeting.room_code ||
        meeting.meeting_code ||
        "";


    const title =
        meeting.title ||
        "CAPSU Meeting";


    const description =
        meeting.description ||
        "";


    const host =
        meeting.host ||
        meeting.host_name ||
        meeting.created_by_name ||
        "Faculty";


    const start =
        meeting.start_time ||
        meeting.scheduled_at ||
        meeting.start_at;


    const end =
        meeting.end_time ||
        meeting.end_at;


    const status =
        String(
            meeting.status ||
            "scheduled"
        )
            .trim()
            .toLowerCase();


    const canJoin =
        Boolean(
            roomCode
        ) &&
        [
            "scheduled",
            "ongoing",
            "active"
        ].includes(
            status
        );


    const statusLabel =
        status
            .charAt(0)
            .toUpperCase() +
        status.slice(1);


    return `

        <article
            class="meeting-card"
            data-meeting-id="${escapeHtml(
                meeting.id ||
                ""
            )}"
        >

            <div class="meeting-info">

                <div
                    class="meeting-card-header"
                >

                    <div
                        class="meeting-icon"
                    >
                        🎥
                    </div>


                    <div>

                        <h3>
                            ${escapeHtml(
                                title
                            )}
                        </h3>


                        <span
                            class="meeting-status ${escapeHtml(
                                status
                            )}"
                        >
                            ${escapeHtml(
                                statusLabel
                            )}
                        </span>

                    </div>

                </div>


                ${
                    description
                        ? `
                            <p
                                class="meeting-description"
                            >
                                ${escapeHtml(
                                    truncateText(
                                        description,
                                        180
                                    )
                                )}
                            </p>
                        `
                        : ""
                }


                <div
                    class="meeting-meta"
                >

                    <div>

                        📅

                        <strong>
                            Date:
                        </strong>

                        ${escapeHtml(
                            formatStudentDate(
                                start
                            )
                        )}

                    </div>


                    ${
                        start
                            ? `
                                <div>

                                    🕐

                                    <strong>
                                        Time:
                                    </strong>

                                    ${escapeHtml(
                                        formatStudentTime(
                                            start
                                        )
                                    )}

                                </div>
                            `
                            : ""
                    }


                    ${
                        end
                            ? `
                                <div>

                                    ⏱

                                    <strong>
                                        Ends:
                                    </strong>

                                    ${escapeHtml(
                                        formatStudentTime(
                                            end
                                        )
                                    )}

                                </div>
                            `
                            : ""
                    }


                    <div>

                        👤

                        <strong>
                            Host:
                        </strong>

                        ${escapeHtml(
                            host
                        )}

                    </div>

                </div>

            </div>


            <div
                class="meeting-actions"
            >

                ${
                    canJoin

                        ?

                        `
                            <button
                                type="button"
                                class="join-button"
                                onclick="joinStudentMeeting('${escapeJs(
                                    roomCode
                                )}')"
                            >
                                🎥 Join Meeting
                            </button>
                        `

                        :

                        `
                            <button
                                type="button"
                                class="join-button disabled"
                                disabled
                            >
                                Meeting Unavailable
                            </button>
                        `

                }

            </div>

        </article>

    `;

}


/* =====================================================
   JOIN STUDENT MEETING
===================================================== */

function joinStudentMeeting(
    roomId
) {

    if (!roomId) {

        showToast(
            "Meeting room is unavailable."
        );

        return;

    }


    const code =
        encodeURIComponent(
            String(
                roomId
            )
        );


    console.log(
        "Joining meeting:",
        code
    );


    window.location.href =
        `/meeting/${code}`;

}


window.joinStudentMeeting =
    joinStudentMeeting;


/* =====================================================
   GENERIC JOIN MEETING
===================================================== */

function joinMeeting(roomId) {

    if (!roomId) {

        if (
            typeof showToast ===
            "function"
        ) {

            showToast(
                "Meeting room is unavailable.",
                "error"
            );

        }

        return;

    }


    window.location.href =
        `/meeting/${encodeURIComponent(
            roomId
        )}`;

}


window.joinMeeting =
    joinMeeting;

/* =====================================================
   FACULTY / STAFF
===================================================== */

async function loadFaculty() {

    const container =
        $("facultyList");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="loading">
            Loading faculty and staff...
        </div>
    `;


    try {

        const response =
            await api(
                "/student/faculty"
            );


        facultyMembers =
            response.faculty ||
            response.users ||
            response.data ||
            [];


        renderFaculty();

        populateFacultySelect();


    } catch (error) {

        console.error(
            "Faculty error:",
            error
        );


        container.innerHTML = `
            <div class="empty">
                Unable to load faculty and staff.
            </div>
        `;

    }

}


function renderFaculty() {

    const container =
        $("facultyList");


    if (!container) {

        return;

    }


    const search =
        (
            $("facultySearch")?.value ||
            ""
        )
            .toLowerCase()
            .trim();


    const filtered =
        facultyMembers.filter(
            user => {

                const text =
                    [

                        user.first_name,

                        user.last_name,

                        user.username,

                        user.email,

                        user.department,

                        user.role

                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();


                return text.includes(
                    search
                );

            }
        );


    if (!filtered.length) {

        container.innerHTML = `
            <div class="empty">
                No faculty or staff found.
            </div>
        `;

        return;

    }


    container.innerHTML =
        filtered
            .map(
                user => {

                    const name =
                        getFullName(
                            user
                        );


                    return `

                        <div
                            class="faculty-card"
                        >

                            <div
                                class="faculty-avatar"
                            >
                                ${escapeHtml(
                                    initials(
                                        name
                                    )
                                )}
                            </div>


                            <h3>
                                ${escapeHtml(
                                    name
                                )}
                            </h3>


                            <p>
                                ${escapeHtml(
                                    formatRole(
                                        user.role
                                    ) ||
                                    "Faculty / Staff"
                                )}
                            </p>


                            <p>
                                ${escapeHtml(
                                    user.department ||
                                    ""
                                )}
                            </p>


                            <p>
                                ${escapeHtml(
                                    user.email ||
                                    ""
                                )}
                            </p>


                            <button
                                type="button"
                                class="message-faculty-button"
                                onclick="startConversationWith(${Number(
                                    user.id
                                )})"
                            >
                                Message
                            </button>

                        </div>

                    `;

                }
            )
            .join("");

}


function filterFaculty() {

    renderFaculty();

}


function populateFacultySelect(students = []) {
    const select = $("facultySelect");
    if (!select) return;
    const previous = select.value;
    select.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = students.length
        ? "Select a student..."
        : "Search by name or ID to see students";
    select.appendChild(placeholder);

    students.forEach(user => {
        const option = document.createElement("option");
        option.value = String(user.id);
        const name = getFullName(user);
        const identifier = user.student_id || user.id;
        const course = [user.course, user.year_level, user.section].filter(Boolean).join(" · ");
        option.textContent = `${name} — ID: ${identifier}${course ? ` — ${course}` : ""}`;
        select.appendChild(option);
    });
    if (previous && students.some(user => String(user.id) === previous)) select.value = previous;
}

async function searchMessageRecipientStudents(query) {
    const select = $("facultySelect");
    const status = $("studentRecipientSearchStatus");
    const search = String(query || "").trim();
    if (!select) return;
    if (!search) {
        messageRecipientStudents = [];
        populateFacultySelect([]);
        if (status) status.textContent = "Enter a name or student ID to find a recipient.";
        return;
    }
    if (status) status.textContent = "Searching students...";
    select.replaceChildren();
    const loading = document.createElement("option");
    loading.value = "";
    loading.textContent = "Searching...";
    select.appendChild(loading);
    try {
        const response = await api(`/student/students?search=${encodeURIComponent(search)}`);
        messageRecipientStudents = response.students || [];
        populateFacultySelect(messageRecipientStudents);
        if (status) status.textContent = messageRecipientStudents.length
            ? `${messageRecipientStudents.length} student${messageRecipientStudents.length === 1 ? "" : "s"} found. Select a recipient from the list.`
            : "No active students found matching that name or ID.";
    } catch (error) {
        console.error("Student recipient search error:", error);
        populateFacultySelect([]);
        if (status) status.textContent = error.message || "Unable to search students. Please try again.";
    }
}

function setupMessageRecipientSearch() {
    const input = $("studentRecipientSearch");
    if (!input || input.dataset.bound === "true") return;
    input.dataset.bound = "true";
    input.addEventListener("input", () => {
        clearTimeout(recipientSearchTimer);
        recipientSearchTimer = setTimeout(() => searchMessageRecipientStudents(input.value), 250);
    });
}

/* =====================================================
   MESSAGES
===================================================== */

async function loadConversations() {

    const container =
        $("conversationList");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="loading">
            Loading conversations...
        </div>
    `;


    try {

        const response =
            await api(
                "/messages/conversations"
            );


        conversations =
            response.conversations ||
            response.data ||
            [];


        renderConversations();

        updateMessageBadge();


    } catch (error) {

        console.error(
            "Conversations error:",
            error
        );


        container.innerHTML = `
            <div class="empty">
                Unable to load conversations.
            </div>
        `;

    }

}


function renderConversations() {

    const container =
        $("conversationList");


    if (!container) {

        return;

    }


    const search =
        (
            $("conversationSearch")?.value ||
            ""
        )
            .toLowerCase()
            .trim();


    const filtered =
        conversations.filter(
            conversation => {

                const name =
                    conversation.name ||
                    conversation.other_user_name ||
                    conversation.participant_name ||
                    conversation.title ||
                    "";


                return String(
                    name
                )
                    .toLowerCase()
                    .includes(
                        search
                    );

            }
        );


    if (!filtered.length) {

        container.innerHTML = `
            <div class="empty">
                No conversations yet.
            </div>
        `;

        return;

    }


    container.innerHTML =
        filtered
            .map(
                conversation => {

                    const name =
                        conversation.name ||
                        conversation.other_user_name ||
                        conversation.participant_name ||
                        conversation.title ||
                        "User";


                    const preview =
                        conversation.last_message ||
                        conversation.message ||
                        "No messages yet.";


                    const unread =
                        Number(
                            conversation.unread_count ||
                            0
                        );


                    const id =
                        Number(
                            conversation.id ||
                            conversation.conversation_id
                        );


                    return `

                        <div
                            class="conversation-item ${
                                id ===
                                Number(
                                    currentConversationId
                                )
                                    ? "active"
                                    : ""
                            }"
                            onclick="openConversation(${id})"
                        >

                            <div
                                class="conversation-avatar"
                            >
                                ${escapeHtml(
                                    initials(
                                        name
                                    )
                                )}
                            </div>


                            <div
                                class="conversation-details"
                            >

                                <div
                                    class="conversation-name"
                                >
                                    ${escapeHtml(
                                        name
                                    )}
                                </div>


                                <div
                                    class="conversation-preview"
                                >

                                    ${escapeHtml(
                                        truncateText(
                                            preview,
                                            80
                                        )
                                    )}


                                    ${
                                        unread > 0
                                            ? `
                                                <strong>
                                                    (${unread})
                                                </strong>
                                            `
                                            : ""
                                    }

                                </div>

                            </div>

                        </div>

                    `;

                }
            )
            .join("");

}


function filterConversations() {

    renderConversations();

}


/* =====================================================
   OPEN CONVERSATION
===================================================== */

async function openConversation(
    conversationId
) {

    currentConversationId =
        Number(
            conversationId
        );


    const conversation =
        conversations.find(
            item =>
                Number(
                    item.id ||
                    item.conversation_id
                ) ===
                Number(
                    conversationId
                )
        );


    const name =
        conversation?.name ||
        conversation?.other_user_name ||
        conversation?.participant_name ||
        conversation?.title ||
        "User";


    const empty =
        $("chatEmpty");


    const windowElement =
        $("chatWindow");


    if (empty) {

        empty.classList.add(
            "hidden"
        );

    }


    if (windowElement) {

        windowElement.classList.remove(
            "hidden"
        );

    }


    setText(
        "chatName",
        name
    );


    setText(
        "chatRole",
        conversation?.role ||
        "Faculty / Staff"
    );


    setText(
        "chatAvatar",
        initials(
            name
        )
    );


    renderConversations();


    await loadMessages(
        conversationId
    );

}


async function loadMessages(
    conversationId
) {

    const container =
        $("messageList");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="loading">
            Loading messages...
        </div>
    `;


    try {

        const response =
            await api(
                `/messages/conversations/${encodeURIComponent(
                    conversationId
                )}`
            );


        const messages =
            response.messages ||
            response.data ||
            [];


        renderMessages(
            messages
        );


        await markConversationRead(
            conversationId
        );


        await loadConversations();


    } catch (error) {

        console.error(
            "Messages error:",
            error
        );


        container.innerHTML = `
            <div class="empty">
                Unable to load messages.
            </div>
        `;

    }

}


function renderMessages(
    messages
) {

    const container =
        $("messageList");


    if (!container) {

        return;

    }


    if (
        !messages.length
    ) {

        container.innerHTML = `
            <div class="empty">
                No messages yet.
            </div>
        `;

        return;

    }


    container.innerHTML =
        messages
            .map(
                message => {

                    const mine =
                        Number(
                            message.sender_id
                        ) ===
                        Number(
                            currentUser?.id
                        );


                    const senderName =
                        [

                            message.first_name,

                            message.last_name

                        ]
                            .filter(Boolean)
                            .join(" ")
                            .trim() ||

                        message.username ||

                        "User";


                    return `

                        <div
                            class="message-row ${
                                mine
                                    ? "mine"
                                    : "theirs"
                            }"
                        >

                            <div
                                class="message-bubble ${
                                    mine
                                        ? "mine"
                                        : "theirs"
                                }"
                            >

                                ${
                                    !mine
                                        ? `
                                            <div
                                                class="message-sender"
                                            >
                                                ${escapeHtml(
                                                    senderName
                                                )}
                                            </div>
                                        `
                                        : ""
                                }


                                ${
                                    message.message_type ===
                                        "image" &&
                                    message.file_url

                                        ?

                                        `
                                            <img
                                                src="${escapeHtml(
                                                    message.file_url
                                                )}"
                                                alt="Image"
                                                class="message-image"
                                            >
                                        `

                                        :

                                        `
                                            <div>
                                                ${escapeHtml(
                                                    message.message ||
                                                    message.content ||
                                                    ""
                                                )}
                                            </div>
                                        `
                                }


                                <div
                                    class="message-time"
                                >
                                    ${escapeHtml(
                                        formatDate(
                                            message.created_at
                                        )
                                    )}
                                </div>

                            </div>

                        </div>

                    `;

                }
            )
            .join("");


    container.scrollTop =
        container.scrollHeight;

}


/* =====================================================
   SEND MESSAGE
===================================================== */

async function sendMessage() {

    if (
        !currentConversationId
    ) {

        showToast(
            "Select a conversation first."
        );

        return;

    }


    const input =
        $("messageInput");


    if (!input) {

        return;

    }


    const message =
        input.value.trim();


    if (!message) {

        return;

    }


    input.disabled =
        true;


    try {

        await api(
            `/messages/conversations/${encodeURIComponent(
                currentConversationId
            )}/messages`,
            {

                method:
                    "POST",

                body:
                    JSON.stringify({

                        message,

                        message_type:
                            "text"

                    })

            }
        );


        input.value =
            "";


        await loadMessages(
            currentConversationId
        );


        showToast(
            "Message sent."
        );


    } catch (error) {

        console.error(
            "Send message error:",
            error
        );


        showToast(
            error.message ||
            "Unable to send message."
        );


    } finally {

        input.disabled =
            false;


        input.focus();

    }

}


function handleMessageKey(
    event
) {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

}


/* =====================================================
   MARK READ
===================================================== */

async function markConversationRead(
    conversationId
) {

    try {

        await api(
            `/messages/conversations/${encodeURIComponent(
                conversationId
            )}/read`,
            {

                method:
                    "PUT"

            }
        );

    } catch (error) {

        console.warn(
            "Mark read failed:",
            error.message
        );

    }

}


/* =====================================================
   MESSAGE BADGE
===================================================== */

function updateMessageBadge() {

    const count =
        conversations.reduce(
            (
                total,
                conversation
            ) => {

                return (

                    total +

                    Number(
                        conversation.unread_count ||
                        0
                    )

                );

            },
            0
        );


    const badge =
        $("messageBadge");


    if (badge) {

        if (
            count > 0
        ) {

            badge.textContent =
                count;

            badge.classList.remove(
                "hidden"
            );

        } else {

            badge.textContent =
                "";

            badge.classList.add(
                "hidden"
            );

        }

    }


    setText(
        "statMessages",
        count
    );

}


/* =====================================================
   NEW CONVERSATION
===================================================== */

function openNewConversation() {

    const modal =
        $("conversationModal");


    if (!modal) {

        showToast(
            "New conversation window is unavailable."
        );

        return;

    }


    modal.classList.remove(
        "hidden"
    );

    setupMessageRecipientSearch();
    if ($("studentRecipientSearch")) $("studentRecipientSearch").value = "";
    messageRecipientStudents = [];
    populateFacultySelect([]);
    if ($("studentRecipientSearchStatus")) $("studentRecipientSearchStatus").textContent = "Enter a name or student ID to find a recipient.";
}


function closeNewConversation() {

    const modal =
        $("conversationModal");


    if (modal) {

        modal.classList.add(
            "hidden"
        );

    }


    if (
        $("newConversationMessage")
    ) {

        $("newConversationMessage")
            .value = "";

    }


    if ($("facultySelect")) {
        $("facultySelect").value = "";
    }
    if ($("studentRecipientSearch")) $("studentRecipientSearch").value = "";
    messageRecipientStudents = [];
    populateFacultySelect([]);
    if ($("studentRecipientSearchStatus")) $("studentRecipientSearchStatus").textContent = "Enter a name or student ID to find a recipient.";
}


async function createConversation() {

    const facultySelect =
        $("facultySelect");


    const messageInput =
        $("newConversationMessage");


    if (
        !facultySelect ||
        !messageInput
    ) {

        showToast(
            "Conversation form is unavailable."
        );

        return;

    }


    const facultyId =
        Number(
            facultySelect.value
        );


    const message =
        messageInput.value
            .trim();


    if (
        !facultyId
    ) {

        showToast(
            "Select a student recipient."
        );

        return;

    }


    if (
        !message
    ) {

        showToast(
            "Enter a message."
        );

        return;

    }


    try {

        const response =
            await api(
                "/messages/conversations",
                {

                    method:
                        "POST",

                    body:
                        JSON.stringify({

                            recipient_id:
                                facultyId,

                            message

                        })

                }
            );


        closeNewConversation();


        await loadConversations();


        const conversationId =
            response.conversation?.id ||
            response.conversation_id ||
            response.id;


        if (
            conversationId
        ) {

            await openConversation(
                conversationId
            );

        }


        showToast(
            "Message sent."
        );


    } catch (error) {

        console.error(
            "Create conversation error:",
            error
        );


        showToast(
            error.message ||
            "Unable to create conversation."
        );

    }

}


/* =====================================================
   START CONVERSATION WITH FACULTY
===================================================== */

async function startConversationWith(
    facultyId
) {

    showSection(
        "messages"
    );


    if (
        !facultyMembers.length
    ) {

        await loadFaculty();

    }


    openNewConversation();


    if (
        $("facultySelect")
    ) {

        $("facultySelect")
            .value =
                String(
                    facultyId
                );

    }

}


/* =====================================================
   PROFILE
===================================================== */

async function loadProfile() {

    if (!currentUser) {

        return;

    }


    if (
        $("profileUsername")
    ) {

        $("profileUsername")
            .value =
                currentUser.username ||
                "";

    }


    if (
        $("profileEmailInput")
    ) {

        $("profileEmailInput")
            .value =
                currentUser.email ||
                "";

    }


    if (
        $("profileFirstName")
    ) {

        $("profileFirstName")
            .value =
                currentUser.first_name ||
                "";

    }


    if (
        $("profileLastName")
    ) {

        $("profileLastName")
            .value =
                currentUser.last_name ||
                "";

    }


    if (
        $("profileStudentId")
    ) {

        $("profileStudentId")
            .value =
                currentUser.student_id ||
                "";

    }


    if (
        $("profileCourse")
    ) {

        $("profileCourse")
            .value =
                currentUser.course ||
                "";

    }


    if (
        $("profileYear")
    ) {

        $("profileYear")
            .value =
                currentUser.year_level ||
                "";

    }


    if (
        $("profileSection")
    ) {

        $("profileSection")
            .value =
                currentUser.section ||
                "";

    }


    if (
        $("profileEmail")
    ) {

        $("profileEmail")
            .textContent =
                currentUser.email ||
                "";

    }

}


/* =====================================================
   UPDATE PROFILE
===================================================== */


function profileImageUrl(value) {
    if (!value || typeof value !== "string") return "";
    const apiOrigin = (typeof API_BASE === "string" ? API_BASE : "").split("/api")[0].replace(/\/$/, "");
    let imageUrl = "";
    if (/^https?:\/\//i.test(value)) {
        imageUrl = value;
    } else if (value.startsWith("/assets/")) {
        // Profile images and the placeholder are served by the API's public/assets directory.
        imageUrl = `${apiOrigin}${value}`;
    } else {
        return "";
    }
    return `${imageUrl}${imageUrl.includes("?") ? "&" : "?"}v=${Date.now()}`;
}

function setAvatarElement(id, fallbackText, avatarPath) {
    const element = $(id);
    if (!element) return;
    const url = profileImageUrl(avatarPath);
    if (id === "profilePhotoPreview") {
        const fallbackUrl = profileImageUrl("/assets/profile-placeholder.svg");
        element.onerror = () => {
            element.onerror = null;
            element.src = fallbackUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='104' height='104' viewBox='0 0 104 104'%3E%3Crect width='104' height='104' rx='52' fill='%23e9eef5'/%3E%3Ctext x='52' y='61' text-anchor='middle' font-size='38' font-family='Arial' font-weight='700' fill='%231f5b9b'%3E%3F%3C/text%3E%3C/svg%3E";
        };
        element.src = url || fallbackUrl;
        return;
    }
    if (!url) {
        element.classList.remove("has-profile-photo");
        element.textContent = fallbackText || "";
        return;
    }
    element.classList.add("has-profile-photo");
    element.replaceChildren();
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Profile photo";
    img.onerror = () => { element.classList.remove("has-profile-photo"); element.textContent = fallbackText || ""; };
    element.appendChild(img);
}

async function uploadProfilePhoto() {
    const input = $("profilePhotoInput");
    const status = $("profilePhotoStatus");
    const file = input?.files?.[0];
    if (!file) { if (status) status.textContent = "Choose an image first."; return; }
    if (!file.type.startsWith("image/")) { if (status) status.textContent = "Please choose an image file."; return; }
    if (file.size > 12 * 1024 * 1024) { if (status) status.textContent = "Choose an image smaller than 12 MB."; return; }
    const button = $("uploadProfilePhoto");
    if (button) { button.disabled = true; button.textContent = "Uploading…"; }
    if (status) status.textContent = "Preparing photo…";
    try {
        const image = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = URL.createObjectURL(file);
        });
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(image.src);
        const response = await api("/student/profile/avatar", { method: "POST", body: JSON.stringify({ image: canvas.toDataURL("image/jpeg", 0.86) }) });
        currentUser = response.user || { ...currentUser, avatar: response.avatar };
        currentUser.avatar = response.avatar || currentUser.avatar;
        setAvatarElement("profileAvatar", initials(currentUser), currentUser.avatar);
        setAvatarElement("sideAvatar", initials(currentUser), currentUser.avatar);
        setAvatarElement("profilePhotoPreview", initials(currentUser), currentUser.avatar);
        if (status) status.textContent = "Profile photo updated.";
        showToast("Profile photo updated successfully.", "success");
        input.value = "";
    } catch (error) {
        if (status) status.textContent = error.message || "Unable to upload profile photo.";
        showToast(error.message || "Unable to upload profile photo.", "error");
    } finally {
        if (button) { button.disabled = false; button.textContent = "Upload photo"; }
    }
}

async function updateProfile(
    event
) {

    if (event) {

        event.preventDefault();

    }


    try {

        const firstName =
            $("profileFirstName")
                ?.value
                .trim() ||
            "";


        const lastName =
            $("profileLastName")
                ?.value
                .trim() ||
            "";


        if (
            !firstName ||
            !lastName
        ) {

            showToast(
                "First name and last name are required."
            );

            return;

        }


        const response =
            await api(
                "/student/profile",
                {

                    method:
                        "PUT",

                    body:
                        JSON.stringify({

                            first_name:
                                firstName,

                            last_name:
                                lastName

                        })

                }
            );


        currentUser =
            response.user ||
            response.data ||
            currentUser;


        localStorage.setItem(
            "capsuUser",
            JSON.stringify(
                currentUser
            )
        );


        localStorage.setItem(
            "user",
            JSON.stringify(
                currentUser
            )
        );


        updateUserDisplay();


        showToast(
            "Profile updated successfully."
        );


    } catch (error) {

        console.error(
            "Profile update error:",
            error
        );


        showToast(
            error.message ||
            "Unable to update profile."
        );

    }

}


/* =====================================================
   CLOSE CHAT
===================================================== */

function closeConversation() {

    currentConversationId =
        null;


    if (
        $("chatWindow")
    ) {

        $("chatWindow")
            .classList
            .add(
                "hidden"
            );

    }


    if (
        $("chatEmpty")
    ) {

        $("chatEmpty")
            .classList
            .remove(
                "hidden"
            );

    }


    renderConversations();

}


/* =====================================================
   REFRESH CURRENT CHAT
===================================================== */

async function refreshCurrentConversation() {

    if (
        !currentConversationId
    ) {

        return;

    }


    await loadMessages(
        currentConversationId
    );

}


/* =====================================================
   INITIALIZE STUDENT
===================================================== */

async function initializeStudent() {

    console.log(
        "======================================"
    );


    console.log(
        "CAPSU CONNECT STUDENT"
    );


    console.log(
        "Initializing..."
    );


    console.log(
        "======================================"
    );


    const token =
        getToken();


    if (!token) {

        console.warn(
            "No authentication token."
        );


        window.location.replace(
            "/login.html"
        );


        return;

    }


    /*
    -----------------------------------------------------
    Authenticate
    -----------------------------------------------------
    */

    const authenticated =
        await loadCurrentUser();


    if (!authenticated) {

        return;

    }


    updateUserDisplay();


    /*
    -----------------------------------------------------
    Show dashboard
    -----------------------------------------------------
    */

    showSection(
        "dashboard"
    );


    /*
    -----------------------------------------------------
    Preload faculty
    -----------------------------------------------------
    */

    loadFaculty()
        .catch(
            error => {

                console.warn(
                    "Faculty preload failed:",
                    error
                );

            }
        );


    /*
    -----------------------------------------------------
    Preload conversations
    -----------------------------------------------------
    */

    loadConversations()
        .catch(
            error => {

                console.warn(
                    "Conversation preload failed:",
                    error
                );

            }
        );


    console.log(
        "Student environment ready."
    );

}


/* =====================================================
   GLOBAL FUNCTIONS
===================================================== */

window.showSection =
    showSection;

window.toggleUserMenu =
    toggleUserMenu;

window.logout =
    logout;

window.filterFaculty =
    filterFaculty;

window.filterConversations =
    filterConversations;

window.openConversation =
    openConversation;

window.sendMessage =
    sendMessage;

window.handleMessageKey =
    handleMessageKey;

window.openNewConversation =
    openNewConversation;

window.closeNewConversation =
    closeNewConversation;

window.createConversation =
    createConversation;

window.startConversationWith =
    startConversationWith;

window.joinMeeting =
    joinMeeting;

window.joinStudentMeeting =
    joinStudentMeeting;

window.loadMeetings =
    loadMeetings;

window.loadDashboardMeetings =
    loadDashboardMeetings;

window.loadDashboardAnnouncements =
    loadDashboardAnnouncements;

window.loadAnnouncements =
    loadAnnouncements;

window.loadFaculty =
    loadFaculty;

window.loadConversations =
    loadConversations;

window.loadProfile =
    loadProfile;

window.updateProfile =
    updateProfile;

window.closeConversation =
    closeConversation;

window.refreshCurrentConversation =
    refreshCurrentConversation;

window.updateAnnouncementBadge =
    updateAnnouncementBadge;


/* =====================================================
   DOM READY
===================================================== */

document.addEventListener(
    "DOMContentLoaded",
    initializeStudent
);
document.getElementById("uploadProfilePhoto")?.addEventListener("click", uploadProfilePhoto);