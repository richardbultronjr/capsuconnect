"use strict";

/*

FEATURES

Faculty Authentication

Dashboard

Announcements

Read

Create

Edit own

Delete own

Meetings

Create

View

Start

Join

End

Students

Messages

Profile

Logout

Mobile Sidebar

=========================================================
*/

const API_BASE = "https://capsuconnect-api.onrender.com/api";

/*

GLOBAL STATE

*/

let currentUser = null;

let announcementsCache = [];

let meetingsCache = [];
let selectedMeetingCourse = "";

let studentsCache = [];

let conversationsCache = [];

let currentConversation = null;

let editingAnnouncementId = null;

/*

AUTHENTICATION

*/

function getToken() {

return (
    localStorage.getItem("capsuToken") ||
    localStorage.getItem("token") ||
    ""
);

}

function getStoredUser() {

try {

    const value =
        localStorage.getItem("capsuUser") ||
        localStorage.getItem("user");

    if (!value) {

loadMeetingCourses()
return null;

    }

    return JSON.parse(value);

} catch (error) {

    console.error(
        "Stored user error:",
        error
    );

    return null;

}

}

/*

API HELPER

*/

async function api(
endpoint,
options = {}
) {

const token =
    getToken();

const headers = {
    ...(options.headers || {})
};


if (
    options.body &&
    !(options.body instanceof FormData)
) {

    headers["Content-Type"] =
        "application/json";

}


if (token) {

    headers["Authorization"] =
        `Bearer ${token}`;

}


console.log(
    "CAPSU FACULTY API:",
    options.method || "GET",
    endpoint
);


let apiPath = String(endpoint || "").trim();
if (!apiPath.startsWith("/")) apiPath = "/" + apiPath;
if (apiPath === "/api") apiPath = "/";
else if (apiPath.startsWith("/api/")) apiPath = apiPath.substring(4);

const response =
    await fetch(
        `${API_BASE}${apiPath}`,
        {
            ...options,
            headers
        }
    );


const text =
    await response.text();


let data = {};


try {

    data =
        text
            ? JSON.parse(text)
            : {};

} catch (error) {

    console.error(
        "Invalid API response:",
        text
    );

    throw new Error(
        "Server returned an invalid response."
    );

}


if (!response.ok) {

    console.error(
        "Faculty API ERROR:",
        response.status,
        endpoint,
        data
    );


    throw new Error(
        data.message ||
        `API request failed: ${response.status}`
    );

}


return data;

}

/*

HTML ESCAPE

*/

function escapeHTML(value) {

const div =
    document.createElement("div");

div.textContent =
    String(value ?? "");

return div.innerHTML;

}

window.escapeHTML =
escapeHTML;

/*

TEXT HELPERS

*/

function truncateText(
value,
max = 150
) {

const text =
    String(value ?? "");


if (
    text.length <= max
) {

    return text;

}


return (
    text.substring(0, max) +
    "..."
);

}

window.truncateText =
truncateText;

/*

DATE HELPERS

*/

function formatDate(value) {

if (!value) {

    return "—";

}


const date =
    new Date(value);


if (
    Number.isNaN(
        date.getTime()
    )
) {

    return String(value);

}


return date.toLocaleDateString(
    "en-US",
    {
        year: "numeric",
        month: "short",
        day: "numeric"
    }
);

}

function formatDateTime(value) {

if (!value) {

    return "—";

}


const date =
    new Date(value);


if (
    Number.isNaN(
        date.getTime()
    )
) {

    return String(value);

}


return date.toLocaleString(
    "en-US",
    {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    }
);

}

/*

NAME

*/

function fullName(user) {

if (!user) {

    return "Faculty";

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
    user.email ||
    "Faculty"
);

}

function initials(user) {

const name =
    fullName(user);


const parts =
    name
        .split(/\s+/)
        .filter(Boolean);


if (!parts.length) {

    return "F";

}


return parts
    .slice(0, 2)
    .map(
        part =>
            part
                .charAt(0)
                .toUpperCase()
    )
    .join("");

}

/*

DOM HELPERS

*/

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

function setValue(
id,
value
) {

const element =
    document.getElementById(id);


if (element) {

    element.value =
        value ?? "";

}

}

function getValue(id) {

return (
    document.getElementById(id)
        ?.value ||
    ""
)
    .trim();

}

function getRawValue(id) {

return (
    document.getElementById(id)
        ?.value ||
    ""
);

}

/*

TOAST

*/

function showToast(message, type = "success") {
    const safeMessage = String(message || "Something went wrong.");
    const normalizedType = ["error", "warning", "success", "info"].includes(type)
        ? type
        : "info";

    // Centered notification modal styled to match the provided reference.
    let overlay = document.getElementById("capsu-notification-overlay");

    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "capsu-notification-overlay";
        overlay.className = "capsu-notification-overlay";
        overlay.innerHTML = `
            <section class="capsu-notification-modal" role="alertdialog"
                     aria-modal="true" aria-labelledby="capsu-notification-title"
                     aria-describedby="capsu-notification-message">
                <button type="button" class="capsu-notification-close"
                        aria-label="Close notification">&times;</button>
                <div class="capsu-notification-icon" aria-hidden="true">
                    <svg viewBox="0 0 48 48" focusable="false">
                        <path d="M19.8 5.8c1.9-3.3 6.5-3.3 8.4 0l16.2 28.1c1.9 3.3-.5 7.4-4.2 7.4H7.8c-3.8 0-6.1-4.1-4.2-7.4L19.8 5.8Z" fill="currentColor"/>
                        <path d="M24 15v11" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
                        <circle cx="24" cy="33" r="2.3" fill="#fff"/>
                    </svg>
                </div>
                <h2 id="capsu-notification-title">Warning</h2>
                <p id="capsu-notification-message"></p>
            </section>`;
        document.body.appendChild(overlay);

        const close = () => {
            overlay.classList.remove("is-visible");
            document.removeEventListener("keydown", overlay._capsuOnKeyDown);
        };
        overlay.querySelector(".capsu-notification-close").addEventListener("click", close);
        overlay.addEventListener("click", (event) => {
            if (event.target === overlay) close();
        });
        overlay._capsuClose = close;
        overlay._capsuOnKeyDown = (event) => {
            if (event.key === "Escape") close();
        };
    }

    const title = overlay.querySelector("#capsu-notification-title");
    const messageElement = overlay.querySelector("#capsu-notification-message");
    const modal = overlay.querySelector(".capsu-notification-modal");
    const icon = overlay.querySelector(".capsu-notification-icon");
    const labels = { error: "Error", warning: "Warning", success: "Success", info: "Notice" };

    title.textContent = labels[normalizedType];
    messageElement.textContent = safeMessage;
    modal.className = `capsu-notification-modal type-${normalizedType}`;
    icon.className = `capsu-notification-icon type-${normalizedType}`;

    overlay.classList.add("is-visible");
    document.removeEventListener("keydown", overlay._capsuOnKeyDown);
    document.addEventListener("keydown", overlay._capsuOnKeyDown);
    overlay.querySelector(".capsu-notification-close").focus();

    // Errors and warnings remain until dismissed; success/info auto-close.
    if (normalizedType === "success" || normalizedType === "info") {
        window.setTimeout(() => {
            if (overlay.classList.contains("is-visible")) overlay._capsuClose();
        }, 4000);
    }
}
window.showToast =
showToast;

/*

MODALS

*/

function openModal(id) {

const modal =
    document.getElementById(id);


if (!modal) {

    console.error(
        "Modal not found:",
        id
    );

    return;

}


modal.classList.add(
    "active"
);

}

function closeModal(id) {

const modal =
    document.getElementById(id);


if (!modal) {

    return;

}


modal.classList.remove(
    "active"
);

}

window.openModal =
openModal;

window.closeModal =
closeModal;

/*

CURRENT USER

*/

async function loadCurrentUser() {

const token =
    getToken();


if (!token) {

    redirectToLogin();

    return false;

}


try {

    const response =
        await api(
            "/faculty/me"
        );


    currentUser =
        response.user ||
        response.data ||
        response;


    if (!currentUser) {

        throw new Error(
            "Faculty account was not returned."
        );

    }


    localStorage.setItem(
        "capsuUser",
        JSON.stringify(
            currentUser
        )
    );


    updateUserDisplay();


    return true;

} catch (error) {

    console.error(
        "Faculty authentication failed:",
        error
    );


    const stored =
        getStoredUser();


    if (
        stored &&
        String(
            stored.role || ""
        )
            .trim()
            .toLowerCase() ===
        "faculty"
    ) {

        currentUser =
            stored;


        updateUserDisplay();


        return true;

    }


    logout();

    return false;

}

}

function redirectToLogin() {

window.location.href =
    "/staff-login.html";

}


function setAvatarElement(id, fallbackText, avatarPath) {
    CapsuAvatar.render(document.getElementById(id), fallbackText, avatarPath);
}

async function uploadProfilePhoto() {
    const input = document.getElementById("profilePhotoInput");
    const status = document.getElementById("profilePhotoStatus");
    const button = document.getElementById("uploadProfilePhoto");
    if (!input?.files?.[0]) { if (status) status.textContent = "Choose an image first."; return; }
    if (button) { button.disabled = true; button.textContent = "Uploading…"; }
    if (status) status.textContent = "Uploading…";
    try {
        const result = await CapsuAvatar.upload(input.files[0]);
        currentUser = { ...currentUser, ...(result.user || {}), avatar: result.avatar };
        updateUserDisplay();                       // refreshes sidebar/header/profile avatars
        if (status) status.textContent = "Profile photo updated.";
        showToast("Profile photo updated successfully.", "success");
        input.value = "";
    } catch (error) {
        if (status) status.textContent = error.message;
        showToast(error.message || "Unable to upload profile photo.", "error");
    } finally {
        if (button) { button.disabled = false; button.textContent = "Upload photo"; }
    }
}

async function uploadProfilePhoto() {
    const input = document.getElementById("profilePhotoInput");
    const status = document.getElementById("profilePhotoStatus");
    const file = input?.files?.[0];
    if (!file) {
        if (status) status.textContent = "Choose an image first.";
        return;
    }
    if (!file.type.startsWith("image/")) {
        if (status) status.textContent = "Please choose an image file.";
        return;
    }
    if (file.size > 12 * 1024 * 1024) {
        if (status) status.textContent = "Choose an image smaller than 12 MB.";
        return;
    }
    const button = document.getElementById("uploadProfilePhoto");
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
        const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
        const response = await api("/faculty/profile/avatar", {
            method: "POST",
            body: JSON.stringify({ image: dataUrl })
        });
        currentUser = response.user || { ...currentUser, avatar: response.avatar };
        currentUser.avatar = response.avatar || currentUser.avatar;
        updateUserDisplay();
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

/*

USER DISPLAY

*/

function updateUserDisplay() {

if (!currentUser) {

    return;

}


const name =
    fullName(
        currentUser
    );


const avatar =
    initials(
        currentUser
    );


const department =
    currentUser.department ||
    "Faculty Member";


setText(
    "headerName",
    name
);


setText(
    "welcomeName",
    name
);


setText(
    "sideName",
    name
);


setText(
    "sideDepartment",
    department
);


setAvatarElement("headerAvatar", avatar, currentUser.avatar);
setAvatarElement("sideAvatar", avatar, currentUser.avatar);
setAvatarElement("profilePhotoPreview", avatar, currentUser.avatar);



setValue(
    "profileFirstName",
    currentUser.first_name
);


setValue(
    "profileLastName",
    currentUser.last_name
);


setValue(
    "profileEmail",
    currentUser.email
);


setValue(
    "profileUsername",
    currentUser.username
);


setValue(
    "profileCampus",
    currentUser.campus
);


setValue(
    "profileDepartment",
    currentUser.department
);


setValue(
    "profileCourse",
    currentUser.course
);


setValue(
    "profileYearLevel",
    currentUser.year_level
);


setValue(
    "profileSection",
    currentUser.section
);


setValue(
    "profileStatus",
    currentUser.account_status
);

}

/*

SECTION NAVIGATION

*/

function showSection(section) {

document
    .querySelectorAll(".section")
    .forEach(
        element => {

            element.classList.remove(
                "active"
            );

        }
    );


const target =
    document.getElementById(
        `${section}Section`
    );


if (!target) {

    console.warn(
        "Section not found:",
        section
    );

    return;

}


target.classList.add(
    "active"
);


document
    .querySelectorAll(".nav-item")
    .forEach(
        button => {

            button.classList.toggle(
                "active",
                button.dataset.section ===
                section
            );

        }
    );


switch (section) {

    case "dashboard":

        loadDashboard();

        break;


    case "announcements":

        loadAnnouncements();

        break;


    case "meetings":

        loadMeetings();

        break;


    case "students":

        loadStudents();

        break;


    case "messages":

        loadConversations();

        break;


    case "profile":

        loadProfile();

        break;

}


closeSidebar();

}

window.showSection =
showSection;

/*

DASHBOARD

*/

async function loadDashboard() {

await Promise.allSettled([

    loadDashboardAnnouncements(),

    loadDashboardMeetings(),

    loadDashboardStatistics()

]);

}

/*

DASHBOARD STATISTICS

*/

async function loadDashboardStatistics() {

try {

    const response =
        await api(
            "/faculty/statistics"
        );


    const statistics =
        response.statistics ||
        {};


    setText(
        "statAnnouncements",
        statistics.announcements || 0
    );


    setText(
        "statMeetings",
        statistics.meetings || 0
    );


    setText(
        "statStudents",
        statistics.students || 0
    );


    setText(
        "statMessages",
        statistics.messages || 0
    );

} catch (error) {

    console.warn(
        "Statistics unavailable:",
        error.message
    );

}

}

/*

DASHBOARD ANNOUNCEMENTS

*/

async function loadDashboardAnnouncements() {

const container =
    document.getElementById(
        "dashboardAnnouncements"
    );


if (!container) {

    return;

}


try {

    const response =
        await api(
            "/announcements"
        );


    announcementsCache =
        response.announcements ||
        response.data ||
        [];


    const announcements =
        announcementsCache.slice(
            0,
            5
        );


    if (!announcements.length) {

        container.innerHTML = `
            <div class="empty">
                No announcements available.
            </div>
        `;

        return;

    }


    container.innerHTML =
        announcements
            .map(
                announcement => {

                    return `
                        <div class="list-item" data-announcement-id="${Number(announcement.id) || 0}" role="button" tabindex="0" aria-label="Read announcement">

                            <strong>
                                ${escapeHTML(
                                    announcement.title ||
                                    "Announcement"
                                )}
                            </strong>

                            <p>
                                ${escapeHTML(
                                    truncateText(
                                        announcement.content ||
                                        "",
                                        140
                                    )
                                )}
                            </p>

                            <small>
                                ${escapeHTML(
                                    announcement.author ||
                                    "CAPSU"
                                )}

                                ·

                                ${escapeHTML(
                                    formatDate(
                                        announcement.created_at
                                    )
                                )}
                            </small>

                        </div>
                    `;

                }
            )
            .join("");

} catch (error) {

    console.error(
        "Dashboard announcements:",
        error
    );


    container.innerHTML = `
        <div class="empty">
            Unable to load announcements.
        </div>
    `;

}

}

/*

DASHBOARD MEETINGS

*/

async function loadDashboardMeetings() {

const container =
    document.getElementById(
        "dashboardMeetings"
    );


if (!container) {

    return;

}


try {

    const response =
        await api(
            "/meetings"
        );


    meetingsCache =
        response.meetings ||
        response.data ||
        [];


    const meetings = meetingsCache.filter(meeting => {
        const status = String(meeting.status || '').toLowerCase();
        const end = new Date(meeting.end_time || meeting.endTime);
        return !['completed', 'cancelled', 'canceled', 'ended', 'rejected'].includes(status) &&
            Number.isFinite(end.getTime()) && end.getTime() > Date.now();
    }).sort((a, b) => new Date(a.start_time || a.startTime) - new Date(b.start_time || b.startTime)).slice(0, 5);


    if (!meetings.length) {

        container.innerHTML = `
            <div class="empty">
                No upcoming meetings.
            </div>
        `;

        return;

    }


    container.innerHTML =
        meetings
            .map(
                renderMeeting
            )
            .join("");

} catch (error) {

    console.error(
        "Dashboard meetings:",
        error
    );


    container.innerHTML = `
        <div class="empty">
            Unable to load meetings.
        </div>
    `;

}

}

/*

ANNOUNCEMENTS

*/

async function loadAnnouncements() {

const container =
    document.getElementById(
        "announcementsList"
    );


if (!container) {

    return;

}


container.innerHTML = `
    <div class="empty">
        Loading announcements...
    </div>
`;


try {

    /*
    -------------------------------------------------
    COMMON ANNOUNCEMENT API
    -------------------------------------------------

    Faculty must be allowed by the backend to:

    GET
    POST
    PUT
    DELETE

    -------------------------------------------------
    */

    const response =
        await api(
            "/announcements"
        );


    announcementsCache =
        response.announcements ||
        response.data ||
        [];


    renderAnnouncements();

} catch (error) {

    console.error(
        "Announcements error:",
        error
    );


    container.innerHTML = `
        <div class="empty">

            Unable to load announcements.

            <br>

            <small>
                ${escapeHTML(
                    error.message
                )}
            </small>

        </div>
    `;

}

}

/*

RENDER ANNOUNCEMENTS

*/

function renderAnnouncements() {

const container =
    document.getElementById(
        "announcementsList"
    );


if (!container) {

    return;

}


const search =
    (
        document.getElementById(
            "announcementSearch"
        )?.value ||
        ""
    )
        .trim()
        .toLowerCase();


const filtered =
    announcementsCache.filter(
        announcement => {

            const text =
                [
                    announcement.title,
                    announcement.content,
                    announcement.author,
                    announcement.priority
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();


            return (
                !search ||
                text.includes(
                    search
                )
            );

        }
    );


if (!filtered.length) {

    container.innerHTML = `
        <div class="empty">
            No announcements found.
        </div>
    `;

    return;

}


const role =
    String(
        currentUser?.role || ""
    )
        .trim()
        .toLowerCase();


const currentUserId =
    Number(
        currentUser?.id
    );


container.innerHTML =
    filtered
        .map(
            announcement => {

                const authorId =
                    Number(
                        announcement.author_id
                    );


                const isOwner =
                    authorId ===
                    currentUserId;


                const isAdmin =
                    role ===
                    "admin";


                const canManage =
                    isOwner ||
                    isAdmin;


                const priority =
                    String(
                        announcement.priority ||
                        "normal"
                    )
                        .toLowerCase();


                return `
                    <article
                        class="announcement-card"
                        data-id="${Number(
                            announcement.id
                        )}"
                        data-announcement-id="${Number(announcement.id) || 0}"
                    >

                        <div
                            class="announcement-card-main"
                        >

                            <div
                                class="announcement-card-top"
                            >

                                <div>

                                    <h3>
                                        ${escapeHTML(
                                            announcement.title ||
                                            "Announcement"
                                        )}
                                    </h3>

                                    <span
                                        class="announcement-priority priority-${escapeHTML(
                                            priority
                                        )}"
                                    >
                                        ${escapeHTML(
                                            priority
                                        )}
                                    </span>

                                </div>

                            </div>


                            <div class="capsu-announcement-rich">
                                ${window.CAPSUAnnouncementFormat.render(announcement.content || "")}
                            </div>


                            <div class="meta">

                                Posted by

                                <strong>
                                    ${escapeHTML(
                                        announcement.author ||
                                        "CAPSU"
                                    )}
                                </strong>

                                ·

                                ${escapeHTML(
                                    formatDateTime(
                                        announcement.created_at
                                    )
                                )}

                            </div>

                        </div>


                        ${
                            canManage
                                ? `
                                    <div
                                        class="announcement-actions"
                                    >

                                        <button
                                            type="button"
                                            class="button"
                                            onclick="
                                                editAnnouncement(
                                                    ${Number(
                                                        announcement.id
                                                    )}
                                                )
                                            "
                                        >
                                            Edit
                                        </button>


                                        <button type="button" class="button" onclick="viewAnnouncementEmailStatus(${Number(announcement.id)})">Email status</button>

                                        <button
                                            type="button"
                                            class="button danger"
                                            onclick="
                                                deleteAnnouncement(
                                                    ${Number(
                                                        announcement.id
                                                    )}
                                                )
                                            "
                                        >
                                            Delete
                                        </button>

                                    </div>
                                  `
                                : ""
                        }

                    </article>
                `;

            }
        )
        .join("");
window.CAPSUListFilters?.register("announcements", filtered);

}

/*

OPEN ANNOUNCEMENT MODAL

*/


let announcementRecipientsCache = [];
let announcementCoursesCache = [];
let announcementSelectedParticipantIds = new Set();

function announcementParticipantName(user) {
    const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
    return fullName || user.full_name || user.name || user.username || user.email || `User ${user.id}`;
}

function updateAnnouncementAudienceVisibility() {
    const audience = getValue("announcementAudience") || "all";
    const courseGroup = document.getElementById("announcementCourseGroup");
    const participantsGroup = document.getElementById("announcementParticipantsGroup");
    if (courseGroup) courseGroup.hidden = audience !== "students";
    if (participantsGroup) participantsGroup.hidden = audience !== "selected";
    if (audience === "selected" && !announcementRecipientsCache.length) {
        loadAnnouncementRecipients();
    }
}

async function loadAnnouncementCourses(selectedCourse = "__ALL_COURSES__") {
    const select = document.getElementById("announcementTargetCourse");
    if (!select) return;
    try {
        const response = await api("/faculty/courses");
        announcementCoursesCache = Array.isArray(response?.courses) ? response.courses : [];
        select.replaceChildren();
        const all = document.createElement("option");
        all.value = "__ALL_COURSES__";
        all.textContent = "All Courses";
        select.appendChild(all);
        announcementCoursesCache.forEach(course => {
            const code = String(typeof course === "string" ? course : (course?.code || "")).trim();
            if (!code || (typeof course === "object" && course?.active === false)) return;
            const name = typeof course === "string" ? "" : String(course?.name || "").trim();
            const option = document.createElement("option");
            option.value = code;
            option.textContent = name ? `${code} — ${name}` : code;
            select.appendChild(option);
        });
        select.value = selectedCourse || "__ALL_COURSES__";
        if (!select.value) select.value = "__ALL_COURSES__";
    } catch (error) {
        console.error("ANNOUNCEMENT COURSES ERROR:", error);
        select.innerHTML = '<option value="__ALL_COURSES__">All Courses</option>';
        showToast(error.message || "Unable to load course list.", "error");
    }
}

let announcementSectionGeneration = 0;
async function loadAnnouncementSections(selected = "__ALL_SECTIONS__") {
    const section = document.getElementById("announcementTargetSection");
    if (!section) return;
    const year = getValue("announcementTargetYear") || "__ALL_YEARS__";
    const course = getValue("announcementTargetCourse") || "__ALL_COURSES__";
    const generation = ++announcementSectionGeneration;
    section.replaceChildren(new Option("All sections", "__ALL_SECTIONS__"));
    section.disabled = year === "__ALL_YEARS__";
    if (section.disabled) return;
    try {
        const result = await api(`/announcements/student-groups?course=${encodeURIComponent(course)}&year=${encodeURIComponent(year)}`);
        if (generation !== announcementSectionGeneration) return;
        for (const name of result.sections || []) section.add(new Option(name, name));
        section.value = selected;
        if (!section.value) section.value = "__ALL_SECTIONS__";
    } catch (error) { console.warn("Unable to load announcement sections:", error.message); }
}

async function loadAnnouncementRecipients(search = "") {
    const list = document.getElementById("announcementParticipantList");
    if (list) list.innerHTML = "<small>Loading participants...</small>";
    try {
        const query = search.trim();
        const response = await api(`/announcements/recipients${query ? `?search=${encodeURIComponent(query)}` : ""}`);
        announcementRecipientsCache = Array.isArray(response?.users) ? response.users : [];
        renderAnnouncementRecipients();
    } catch (error) {
        console.error("ANNOUNCEMENT RECIPIENTS ERROR:", error);
        if (list) list.innerHTML = "<small>Unable to load participants. Please try again.</small>";
        showToast(error.message || "Unable to load participants.", "error");
    }
}

function renderAnnouncementRecipients() {
    const list = document.getElementById("announcementParticipantList");
    if (!list) return;
    list.replaceChildren();
    if (!announcementRecipientsCache.length) {
        list.innerHTML = "<small>No active participants found.</small>";
        updateAnnouncementParticipantCount();
        return;
    }
    announcementRecipientsCache.forEach(user => {
        const id = Number(user.id);
        const label = document.createElement("label");
        label.className = "announcement-participant-option";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = String(id);
        checkbox.checked = announcementSelectedParticipantIds.has(id);
        checkbox.addEventListener("change", () => {
            if (checkbox.checked) announcementSelectedParticipantIds.add(id);
            else announcementSelectedParticipantIds.delete(id);
            updateAnnouncementParticipantCount();
        });
        const details = document.createElement("span");
        details.className = "announcement-participant-details";
        const name = document.createElement("strong");
        name.textContent = announcementParticipantName(user);
        const metadata = document.createElement("small");
        metadata.textContent = [user.role, user.course || user.department, user.email].filter(Boolean).join(" · ");
        details.append(name, metadata);
        label.append(checkbox, details);
        list.appendChild(label);
    });
    updateAnnouncementParticipantCount();
}

function updateAnnouncementParticipantCount() {
    const count = document.getElementById("announcementParticipantCount");
    if (count) count.textContent = `${announcementSelectedParticipantIds.size} participant${announcementSelectedParticipantIds.size === 1 ? "" : "s"} selected`;
}

function setupAnnouncementAudience() {
    const audience = document.getElementById("announcementAudience");
    if (!audience || audience.dataset.bound === "true") return;
    audience.dataset.bound = "true";
    audience.addEventListener("change", updateAnnouncementAudienceVisibility);
    const search = document.getElementById("announcementParticipantSearch");
    let searchTimeout;
    search?.addEventListener("input", () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => loadAnnouncementRecipients(search.value), 250);
    });
    loadAnnouncementCourses();
    document.getElementById("announcementTargetCourse")?.addEventListener("change", () => void loadAnnouncementSections());
    document.getElementById("announcementTargetYear")?.addEventListener("change", () => void loadAnnouncementSections());
    window.CAPSUAnnouncementFormat?.attach("announcementContent");
    updateAnnouncementAudienceVisibility();
}

function openAnnouncementModal() {

editingAnnouncementId =
    null;


const form =
    document.getElementById(
        "announcementForm"
    );


if (form) {
    form.reset();
}

announcementSelectedParticipantIds = new Set();
const audienceSelect = document.getElementById("announcementAudience");
if (audienceSelect) audienceSelect.value = "all";
const participantSearch = document.getElementById("announcementParticipantSearch");
if (participantSearch) participantSearch.value = "";
updateAnnouncementAudienceVisibility();
loadAnnouncementCourses("__ALL_COURSES__");
const yearInput = document.getElementById("announcementTargetYear");
if (yearInput) yearInput.value = "__ALL_YEARS__";
void loadAnnouncementSections();

setValue(
    "announcementId",
    ""
);


const published =
    document.getElementById(
        "announcementPublished"
    );


if (published) {

    published.checked =
        true;

}


setText(
    "announcementModalTitle",
    "Create Announcement"
);


const submitButton =
    document.getElementById(
        "announcementSubmitButton"
    );


if (submitButton) {

    submitButton.textContent =
        "Post Announcement";

}


openModal(
    "announcementModal"
);

}

window.openAnnouncementModal =
openAnnouncementModal;

/*

EDIT ANNOUNCEMENT

*/

async function editAnnouncement(id) {

const announcement =
    announcementsCache.find(
        item =>
            Number(item.id) ===
            Number(id)
    );


if (!announcement) {

    showToast(
        "Announcement not found.",
        "error"
    );

    return;

}


const role =
    String(
        currentUser?.role || ""
    )
        .trim()
        .toLowerCase();


const isAdmin =
    role === "admin";


const isOwner =
    Number(
        announcement.author_id
    ) === Number(
        currentUser?.id
    );


if (
    !isAdmin &&
    !isOwner
) {

    showToast(
        "You can only edit your own announcements.",
        "error"
    );

    return;

}


editingAnnouncementId =
    Number(id);


setValue(
    "announcementId",
    id
);


setValue(
    "announcementTitle",
    announcement.title
);


setValue(
    "announcementContent",
    announcement.content
);


setValue(
    "announcementPriority",
    announcement.priority ||
    "normal"
);

const audienceSelect = document.getElementById("announcementAudience");
if (audienceSelect) audienceSelect.value = announcement.audience || "all";
announcementSelectedParticipantIds = new Set((announcement.participant_ids || []).map(Number));
updateAnnouncementAudienceVisibility();
await loadAnnouncementCourses(announcement.target_course || "__ALL_COURSES__");
const yearInput = document.getElementById("announcementTargetYear");
if (yearInput) yearInput.value = announcement.target_year || "__ALL_YEARS__";
await loadAnnouncementSections(announcement.target_section || "__ALL_SECTIONS__");
if ((announcement.audience || "all") === "selected") {
    await loadAnnouncementRecipients(document.getElementById("announcementParticipantSearch")?.value || "");
}

const published =
    document.getElementById(
        "announcementPublished"
    );


if (published) {

    published.checked =
        Number(
            announcement.is_published
        ) === 1;

}


setText(
    "announcementModalTitle",
    "Edit Announcement"
);


const submitButton =
    document.getElementById(
        "announcementSubmitButton"
    );


if (submitButton) {

    submitButton.textContent =
        "Save Changes";

}


openModal(
    "announcementModal"
);

}

window.editAnnouncement =
editAnnouncement;

/*

SAVE ANNOUNCEMENT

*/

async function saveAnnouncement(event) {

event.preventDefault();


const id =
    getValue(
        "announcementId"
    );


const title =
    getValue(
        "announcementTitle"
    );


const content =
    getValue(
        "announcementContent"
    );


const priority =
    getValue(
        "announcementPriority"
    ) ||
    "normal";


const published =
    document.getElementById(
        "announcementPublished"
    )?.checked
        ? 1
        : 0;


if (!title) {

    showToast(
        "Announcement title is required.",
        "error"
    );

    return;

}


if (!content) {

    showToast(
        "Announcement content is required.",
        "error"
    );

    return;

}


const audience = getValue("announcementAudience") || "all";
const targetCourse = getValue("announcementTargetCourse") || "__ALL_COURSES__";
const participantIds = Array.from(announcementSelectedParticipantIds);

if (audience === "selected" && participantIds.length === 0) {
    showToast("Select at least one participant.", "error");
    return;
}

const payload = {
    title,
    content,
    priority,
    is_published: published,
    audience,
    target_course: audience === "students" ? targetCourse : null,
    target_year: audience === "students" ? getValue("announcementTargetYear") || "__ALL_YEARS__" : null,
    target_section: audience === "students" ? getValue("announcementTargetSection") || "__ALL_SECTIONS__" : null,
    participant_ids: audience === "selected" ? participantIds : []
};


const submitButton =
    document.getElementById(
        "announcementSubmitButton"
    );


if (submitButton) {

    submitButton.disabled =
        true;

}


try {

    let response;


    if (id) {

        response =
            await api(
                `/announcements/${encodeURIComponent(
                    id
                )}`,
                {

                    method:
                        "PUT",

                    body:
                        JSON.stringify(
                            payload
                        )

                }
            );

    } else {

        response =
            await api(
                "/announcements",
                {

                    method:
                        "POST",

                    body:
                        JSON.stringify(
                            payload
                        )

                }
            );

    }


    const emailDelivery = response?.delivery;
    const queuedNote = emailDelivery ? ` · ${Number(emailDelivery.emailQueued || 0)} email(s) queued for ${Number(emailDelivery.recipients || 0)} recipient(s)` : "";
    showToast((response.message || "Announcement saved successfully.") + queuedNote);


    closeModal(
        "announcementModal"
    );


    editingAnnouncementId =
        null;


    await loadAnnouncements();


    await loadDashboardAnnouncements();


    await loadDashboardStatistics();

} catch (error) {

    console.error(
        "SAVE ANNOUNCEMENT ERROR:",
        error
    );


    showToast(
        error.message ||
        "Unable to save announcement.",
        "error"
    );

} finally {

    if (submitButton) {

        submitButton.disabled =
            false;

    }

}

}

window.saveAnnouncement =
saveAnnouncement;

/*

DELETE ANNOUNCEMENT

*/

async function deleteAnnouncement(id) {

const announcement =
    announcementsCache.find(
        item =>
            Number(item.id) ===
            Number(id)
    );


if (!announcement) {

    showToast(
        "Announcement not found.",
        "error"
    );

    return;

}


const role =
    String(
        currentUser?.role || ""
    )
        .trim()
        .toLowerCase();


const isAdmin =
    role ===
    "admin";


const isOwner =
    Number(
        announcement.author_id
    ) === Number(
        currentUser?.id
    );


if (
    !isAdmin &&
    !isOwner
) {

    showToast(
        "You can only delete your own announcements.",
        "error"
    );

    return;

}


const confirmed =
    window.confirm(
        `Are you sure you want to delete "${announcement.title}"?`
    );


if (!confirmed) {

    return;

}


try {

    const response =
        await api(
            `/announcements/${encodeURIComponent(
                id
            )}`,
            {

                method:
                    "DELETE"

            }
        );


    showToast(
        response.message ||
        "Announcement deleted successfully."
    );


    await loadAnnouncements();


    await loadDashboardAnnouncements();


    await loadDashboardStatistics();

} catch (error) {

    console.error(
        "DELETE ANNOUNCEMENT ERROR:",
        error
    );


    showToast(
        error.message ||
        "Unable to delete announcement.",
        "error"
    );

}

}

window.deleteAnnouncement =
deleteAnnouncement;

/*

MEETINGS

*/


/* =========================================================
   MEETING INVITATION DATA
========================================================= */

let meetingCoursesCache = [];

let meetingFacultyCache = [];

let meetingUsersCache = [];


/*
=========================================================
LOAD MEETING COURSES
=========================================================
*/

async function loadMeetingCourses() {

    const select =
        document.getElementById(
            "meetingClass"
        );


    if (!select) {

        return;

    }


    select.innerHTML = `
        <option value="">
            Loading courses...
        </option>
    `;


    try {

        const response =
            await api(
                "/faculty/courses"
            );


        meetingCoursesCache = response.courses || [];

        select.innerHTML = `
            <option value="">Select course...</option>
            <option value="__ALL_COURSES__">All Courses — invite every active student</option>
        `;

        meetingCoursesCache.forEach(course => {
            const value = String(typeof course === "string" ? course : (course?.code || "")).trim();
            if (!value || course?.active === false) return;

            const option = document.createElement("option");
            option.value = value;
            const courseName = typeof course === "string" ? "" : String(course?.name || "").trim();
            option.textContent = courseName ? `${value} — ${courseName}` : value;
            select.appendChild(option);
        });


        console.log(
            "Meeting courses:",
            meetingCoursesCache
        );

    } catch (error) {

        console.error(
            "Meeting courses error:",
            error
        );


        select.innerHTML = `
            <option value="">
                Unable to load courses
            </option>
        `;

    }

}


/*
=========================================================
LOAD FACULTY USERS
=========================================================
*/

async function loadMeetingFaculty() {

    const select =
        document.getElementById(
            "meetingFaculty"
        );


    if (!select) {

        return;

    }


    select.innerHTML = "";


    try {

        const response =
            await api(
                "/users?role=faculty&status=active"
            );


        meetingFacultyCache =
            response.users ||
            response.data ||
            [];


        meetingFacultyCache.forEach(
            user => {

                const option =
                    document.createElement(
                        "option"
                    );


                option.value =
                    user.id;


                option.textContent =
                    getUserDisplayName(
                        user
                    );


                select.appendChild(
                    option
                );

            }
        );


    } catch (error) {

        console.error(
            "Meeting faculty error:",
            error
        );

    }

}


/*
=========================================================
LOAD ALL USERS
=========================================================
*/

async function loadMeetingUsers() {

    const select =
        document.getElementById(
            "meetingOtherUsers"
        );


    const interviewSelect =
        document.getElementById(
            "meetingInterviewUser"
        );


    if (
        !select &&
        !interviewSelect
    ) {

        return;

    }


    try {

        const response =
            await api(
                "/users?status=active"
            );


        meetingUsersCache =
            response.users ||
            response.data ||
            [];


        /*
        -------------------------------------------------
        Other = MULTIPLE
        -------------------------------------------------
        */

        if (select) {

            select.innerHTML = "";


            meetingUsersCache.forEach(
                user => {

                    const option =
                        document.createElement(
                            "option"
                        );


                    option.value =
                        user.id;


                    option.textContent =
                        getUserDisplayName(
                            user
                        );


                    select.appendChild(
                        option
                    );

                }
            );

        }


        /*
        -------------------------------------------------
        Interview = SINGLE
        -------------------------------------------------
        */

        if (interviewSelect) {

            interviewSelect.innerHTML = `
                <option value="">
                    Select user...
                </option>
            `;


            meetingUsersCache.forEach(
                user => {

                    const option =
                        document.createElement(
                            "option"
                        );


                    option.value =
                        user.id;


                    option.textContent =
                        getUserDisplayName(
                            user
                        );


                    interviewSelect.appendChild(
                        option
                    );

                }
            );

        }

    } catch (error) {

        console.error(
            "Meeting users error:",
            error
        );

    }

}


/*
=========================================================
USER DISPLAY NAME
=========================================================
*/

function getUserDisplayName(
    user
) {

    const first =
        String(
            user?.first_name ||
            ""
        ).trim();


    const last =
        String(
            user?.last_name ||
            ""
        ).trim();


    const name =
        `${first} ${last}`.trim();


    return (
        name ||
        user?.username ||
        user?.email ||
        `User ${user?.id || ""}`
    );

}


/*
=========================================================
MEETING TYPE UI
=========================================================
*/

function updateMeetingTypeUI() {

    const type =
        String(
            document.getElementById(
                "meetingType"
            )?.value ||
            "class"
        ).toLowerCase();


    const groups = {

        class:
            document.getElementById(
                "classInviteGroup"
            ),

        faculty:
            document.getElementById(
                "facultyInviteGroup"
            ),

        interview:
            document.getElementById(
                "interviewInviteGroup"
            ),

        other:
            document.getElementById(
                "otherInviteGroup"
            )

    };


    Object.values(
        groups
    ).forEach(
        element => {

            element?.classList.add(
                "hidden"
            );

        }
    );


    groups[type]?.classList.remove(
        "hidden"
    );

}


window.updateMeetingTypeUI =
    updateMeetingTypeUI;


/*
=========================================================
LOAD ALL MEETING SELECTION DATA
=========================================================
*/

async function loadMeetingInviteData() {

    await Promise.allSettled([

        loadMeetingCourses(),

        loadMeetingFaculty(),

        loadMeetingUsers()

    ]);

}


window.loadMeetingInviteData =
    loadMeetingInviteData;

/*
IMPORTANT:

Your faculty.html contains:

onclick="openMeetingModal()"

Therefore this function MUST exist globally.

=========================================================
*/

function openMeetingModal() {

    console.log(
        "Opening faculty meeting modal..."
    );


    const form =
        document.getElementById(
            "meetingForm"
        );


    if (!form) {

        console.error(
            "meetingForm not found."
        );

        return;

    }


    form.reset();
    const meetingType =
    document.getElementById(
        "meetingType"
    );


if (meetingType) {

    meetingType.value =
        "class";

}


updateMeetingTypeUI();

loadMeetingInviteData();
const meetingTypeSelect =
    document.getElementById(
        "meetingType"
    );


if (
    meetingTypeSelect &&
    !meetingTypeSelect.dataset.bound
) {

    meetingTypeSelect.addEventListener(
        "change",
        updateMeetingTypeUI
    );


    meetingTypeSelect.dataset.bound =
        "true";

}


    const result =
        document.getElementById(
            "meetingCreatedResult"
        );


    if (result) {

        result.innerHTML = "";

    }


    /*
    IMPORTANT:
    Load courses every time
    the modal opens.
    */

    loadMeetingCourses();


    openModal(
        "meetingModal"
    );

}


window.openMeetingModal =
    openMeetingModal;


/*

BUILD DATETIME

*/

function buildMeetingDateTime(
date,
time
) {

if (!date || !time) {

    return null;

}


/*
The backend accepts a JavaScript
Date-compatible ISO datetime.

We create local datetime here.

*/

const localDate =
    new Date(
        `${date}T${time}:00`
    );


if (
    Number.isNaN(
        localDate.getTime()
    )
) {

    return null;

}


return localDate.toISOString();

}

/*

SAVE / CREATE MEETING

*/

async function saveMeeting(event) {

    event.preventDefault();


    /*
    =========================================================
    BASIC FORM VALUES
    =========================================================
    */

    const title =
        getValue(
            "meetingTitle"
        );


    const date =
        getRawValue(
            "meetingDate"
        );


    const time =
        getRawValue(
            "meetingTime"
        );


    const description =
        getValue(
            "meetingDescription"
        );


    const duration =
        Number(
            getRawValue(
                "meetingDuration"
            ) ||
            60
        );


    /*
    =========================================================
    VALIDATION
    =========================================================
    */

    if (!title) {

        showToast(
            "Meeting title is required.",
            "error"
        );

        return;

    }


    if (!date) {

        showToast(
            "Meeting date is required.",
            "error"
        );

        return;

    }


    if (!time) {

        showToast(
            "Meeting time is required.",
            "error"
        );

        return;

    }


    if (
        !Number.isFinite(
            duration
        ) ||
        duration <= 0
    ) {

        showToast(
            "Invalid meeting duration.",
            "error"
        );

        return;

    }


    /*
    =========================================================
    MEETING TYPE
    =========================================================
    */

    const meetingType =
        String(
            getRawValue(
                "meetingType"
            ) ||
            "class"
        )
            .trim()
            .toLowerCase();


    const allowedTypes = [

        "class",

        "faculty",

        "interview",

        "other"

    ];


    if (
        !allowedTypes.includes(
            meetingType
        )
    ) {

        showToast(
            "Invalid meeting type.",
            "error"
        );

        return;

    }


    /*
    =========================================================
    DATE / TIME
    =========================================================
    */

    const startDate =
        new Date(
            `${date}T${time}:00`
        );


    if (
        Number.isNaN(
            startDate.getTime()
        )
    ) {

        showToast(
            "Invalid meeting date or time.",
            "error"
        );

        return;

    }


    const endDate =
        new Date(
            startDate.getTime() +
            duration * 60 * 1000
        );


    /*
    =========================================================
    MYSQL DATETIME

    IMPORTANT:
    Do NOT use toISOString() here.
    This keeps the local date/time and avoids:
        Incorrect datetime value
    =========================================================
    */

    function formatMySQLDateTime(
        date
    ) {

        const year =
            date.getFullYear();


        const month =
            String(
                date.getMonth() + 1
            )
                .padStart(
                    2,
                    "0"
                );


        const day =
            String(
                date.getDate()
            )
                .padStart(
                    2,
                    "0"
                );


        const hours =
            String(
                date.getHours()
            )
                .padStart(
                    2,
                    "0"
                );


        const minutes =
            String(
                date.getMinutes()
            )
                .padStart(
                    2,
                    "0"
                );


        const seconds =
            String(
                date.getSeconds()
            )
                .padStart(
                    2,
                    "0"
                );


        return (
            `${year}-${month}-${day} ` +
            `${hours}:${minutes}:${seconds}`
        );

    }


    // Explicit timezone prevents Render (UTC) from shifting Philippine meeting times.
    const startTime = startDate.toISOString();
    const endTime = endDate.toISOString();


    /*
    =========================================================
    INVITATION VALUES
    =========================================================
    */

    let className = null;

    let inviteeIds = [];


    /*
    =========================================================
    CLASS
    ---------------------------------------------------------
    Uses:
        meetings.class_name

    Example:
        BSCS
    =========================================================
    */

    if (
        meetingType ===
        "class"
    ) {

        className =
            String(
                getRawValue(
                    "meetingClass"
                ) ||
                ""
            )
                .trim();

        if (className === "__ALL_COURSES__") {
            className = "__ALL_COURSES__";
        }


        if (!className) {

            showToast(
                "Please select a course.",
                "error"
            );

            return;

        }

    }


    /*
    =========================================================
    FACULTY
    ---------------------------------------------------------
    Multiple faculty members.
    =========================================================
    */

    if (
        meetingType ===
        "faculty"
    ) {

        const facultySelect =
            document.getElementById(
                "meetingFaculty"
            );


        if (!facultySelect) {

            showToast(
                "Faculty selection field was not found.",
                "error"
            );

            return;

        }


        inviteeIds =
            Array.from(
                facultySelect.selectedOptions
            )
            .map(
                option =>
                    Number(
                        option.value
                    )
            )
            .filter(
                id =>
                    Number.isInteger(
                        id
                    ) &&
                    id > 0
            );


        if (
            !inviteeIds.length
        ) {

            showToast(
                "Please select at least one faculty member.",
                "error"
            );

            return;

        }

    }


    /*
    =========================================================
    INTERVIEW
    ---------------------------------------------------------
    Exactly ONE user.
    =========================================================
    */

    if (
        meetingType ===
        "interview"
    ) {

        const selectedUser =
            Number(
                getRawValue(
                    "meetingInterviewUser"
                )
            );


        if (
            !Number.isInteger(
                selectedUser
            ) ||
            selectedUser <= 0
        ) {

            showToast(
                "Please select one user for the interview.",
                "error"
            );

            return;

        }


        inviteeIds = [

            selectedUser

        ];

    }


    /*
    =========================================================
    OTHER
    ---------------------------------------------------------
    Multiple users.
    =========================================================
    */

    if (
        meetingType ===
        "other"
    ) {

        const otherUsersSelect =
            document.getElementById(
                "meetingOtherUsers"
            );


        if (!otherUsersSelect) {

            showToast(
                "User selection field was not found.",
                "error"
            );

            return;

        }


        inviteeIds =
            Array.from(
                otherUsersSelect.selectedOptions
            )
            .map(
                option =>
                    Number(
                        option.value
                    )
            )
            .filter(
                id =>
                    Number.isInteger(
                        id
                    ) &&
                    id > 0
            );


        if (
            !inviteeIds.length
        ) {

            showToast(
                "Please select at least one user.",
                "error"
            );

            return;

        }

    }


    /*
    =========================================================
    REMOVE DUPLICATE USER IDS
    =========================================================
    */

    inviteeIds =
        Array.from(
            new Set(
                inviteeIds
            )
        );


    /*
    =========================================================
    FINAL PAYLOAD
    =========================================================

    CLASS:
        class_name = selected course
        invitee_ids = []

    FACULTY:
        class_name = null
        invitee_ids = selected faculty IDs

    INTERVIEW:
        class_name = null
        invitee_ids = one user ID

    OTHER:
        class_name = null
        invitee_ids = selected user IDs
    =========================================================
    */

    const payload = {

        title,

        description:
            description || null,

        meeting_type:
            meetingType,

        class_name:
            className,

        target_year: meetingType === "class" ? (document.getElementById("meetingTargetYear")?.value || "__ALL_YEARS__") : null,
        target_section: meetingType === "class" ? (document.getElementById("meetingTargetSection")?.value || "__ALL_SECTIONS__") : null,

        invitee_ids:
            inviteeIds,

        start_time:
            startTime,

        end_time:
            endTime

    };


    console.log(
        "=========================================="
    );

    console.log(
        "CREATING MEETING"
    );

    console.log(
        "MEETING TYPE:",
        meetingType
    );

    console.log(
        "COURSE:",
        className
    );

    console.log(
        "INVITEE IDS:",
        inviteeIds
    );

    console.log(
        "START:",
        startTime
    );

    console.log(
        "END:",
        endTime
    );

    console.log(
        "PAYLOAD:",
        payload
    );

    console.log(
        "=========================================="
    );


    /*
    =========================================================
    FORM / BUTTON
    =========================================================
    */

    const form =
        document.getElementById(
            "meetingForm"
        );


    const submitButton =
        form?.querySelector(
            'button[type="submit"]'
        );


    if (submitButton) {

        submitButton.disabled =
            true;

        submitButton.textContent =
            "Creating...";

    }


    /*
    =========================================================
    CREATE MEETING
    =========================================================
    */

    try {

        const response =
            await api(
                "/meetings",
                {

                    method:
                        "POST",

                    body:
                        JSON.stringify(
                            payload
                        )

                }
            );


        console.log(
            "Meeting created:",
            response
        );


        const meeting =
            response.meeting ||
            response.data ||
            null;


        /*
        -----------------------------------------------------
        SUCCESS RESULT
        -----------------------------------------------------
        */

        const result =
            document.getElementById(
                "meetingCreatedResult"
            );


        if (result) {

            const roomId =
                meeting?.room_id ||
                meeting?.code ||
                "";


            const meetingCourse =
                meeting?.class_name ||
                className ||
                "";


            result.innerHTML = `

                <div class="success">

                    <strong>
                        Meeting created successfully.
                    </strong>

                    ${
                        meetingType
                            ? `
                                <br>
                                Type:
                                <strong>
                                    ${escapeHTML(
                                        meetingType
                                    )}
                                </strong>
                              `
                            : ""
                    }

                    ${
                        meetingCourse
                            ? `
                                <br>
                                Course:
                                <strong>
                                    ${escapeHTML(
                                        meetingCourse
                                    )}
                                </strong>
                              `
                            : ""
                    }

                    ${
                        inviteeIds.length
                            ? `
                                <br>
                                Invited Users:
                                <strong>
                                    ${inviteeIds.length}
                                </strong>
                              `
                            : ""
                    }

                    ${
                        roomId
                            ? `
                                <br>
                                Room:
                                <strong>
                                    ${escapeHTML(
                                        roomId
                                    )}
                                </strong>
                              `
                            : ""
                    }

                </div>

            `;

        }


        /*
        -----------------------------------------------------
        TOAST
        -----------------------------------------------------
        */

        showToast(
            response.message ||
            "Meeting created successfully."
        );


        /*
        -----------------------------------------------------
        REFRESH DATA
        -----------------------------------------------------
        */

        await loadMeetings();


        await loadDashboardMeetings();


        await loadDashboardStatistics();


        /*
        -----------------------------------------------------
        RESET FORM
        -----------------------------------------------------
        */

        if (form) {

            form.reset();

        }


        /*
        -----------------------------------------------------
        RESET MEETING TYPE UI
        -----------------------------------------------------
        */

        if (
            typeof updateMeetingTypeUI ===
            "function"
        ) {

            updateMeetingTypeUI();

        }


        /*
        -----------------------------------------------------
        CLOSE MODAL
        -----------------------------------------------------
        */

        closeModal(
            "meetingModal"
        );


    } catch (error) {

        console.error(
            "CREATE MEETING ERROR:",
            error
        );


        showToast(
            error.message ||
            "Unable to create meeting.",
            "error"
        );


    } finally {

        if (submitButton) {

            submitButton.disabled =
                false;

            submitButton.textContent =
                "Create Meeting";

        }

    }

}


window.saveMeeting =
    saveMeeting;


/*

RENDER MEETING

*/

function renderMeeting(
meeting
) {

const meetingId =
    meeting.id;


const roomId =
    meeting.room_id ||
    meeting.code ||
    "";


const title =
    meeting.title ||
    "CAPSU Meeting";


const description =
    meeting.description ||
    "No description available.";


const host =
    meeting.host ||
    meeting.host_name ||
    meeting.host_username ||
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
        "pending"
    )
        .toLowerCase();


const currentUserId =
    Number(
        currentUser?.id
    );


const hostId =
    Number(
        meeting.host_id
    );


const isHost =
    currentUserId &&
    hostId &&
    currentUserId ===
    hostId;


const joinableStatuses = [

    "pending",

    "approved",

    "scheduled",

    "ongoing",

    "active",

    "started"

];


const canJoin = !!roomId && meeting.can_join === true;


const isOngoing =
    [
        "ongoing",
        "active",
        "started"
    ]
        .includes(
            status
        );


const isCompleted =
    [
        "completed",
        "ended"
    ]
        .includes(
            status
        );


const isCancelled =
    [
        "cancelled",
        "canceled"
    ]
        .includes(
            status
        );


let statusClass =
    "meeting-status";


if (isOngoing) {

    statusClass +=
        " ongoing";

} else if (isCompleted) {

    statusClass +=
        " completed";

} else if (isCancelled) {

    statusClass +=
        " cancelled";

}


return `
    <article
        class="meeting-card"
        data-room-id="${escapeHTML(
            roomId
        )}"
        data-meeting-id="${Number(
            meetingId || 0
        )}"
    >

        <div class="meeting-card-header">

            <div>

                <h3>
                    ${escapeHTML(
                        title
                    )}
                </h3>

                <span
                    class="${statusClass}"
                >
                    ${escapeHTML(
                        status
                    )}
                </span>

            </div>

        </div>


        <div class="meeting-card-body">

            <p>
                ${escapeHTML(
                    truncateText(
                        description,
                        180
                    )
                )}
            </p>


            <div class="meeting-details">

                <div>

                    <strong>
                        Host
                    </strong>

                    <span>
                        ${escapeHTML(
                            host
                        )}
                    </span>

                </div>


                <div>

                    <strong>
                        Start
                    </strong>

                    <span>
                        ${escapeHTML(
                            formatDateTime(
                                start
                            )
                        )}
                    </span>

                </div>


                ${
                    end
                        ? `
                            <div>

                                <strong>
                                    End
                                </strong>

                                <span>
                                    ${escapeHTML(
                                        formatDateTime(
                                            end
                                        )
                                    )}
                                </span>

                            </div>
                          `
                        : ""
                }


                ${
                    roomId
                        ? `
                            <div>

                                <strong>
                                    Room
                                </strong>

                                <code>
                                    ${escapeHTML(
                                        roomId
                                    )}
                                </code>

                            </div>
                          `
                        : ""
                }

            </div>

        </div>


        <div
            class="meeting-card-actions"
        >

            ${
                canJoin
                    ? `
                        <button
                            type="button"
                            class="button primary"
                            data-meeting-join-id="${Number(meetingId) || 0}"
                            onclick="
                                joinMeeting(
                                    '${escapeHTML(
                                        roomId
                                    )}'
                                )
                            "
                        >
                            🎥 Join Meeting
                        </button>
                      `
                    : `
                        <button
                            type="button"
                            class="button"
                            disabled
                        >
                            ${isCompleted || isCancelled ? "Meeting Ended" : "Meeting Unavailable"}
                        </button>
                      `
            }


           


            ${
                isHost &&
                isOngoing &&
                meetingId
                    ? `
                        <button
                            type="button"
                            class="button danger"
                            onclick="
                                completeMeeting(
                                    ${Number(
                                        meetingId
                                    )}
                                )
                            "
                        >
                            End Meeting
                        </button>
                      `
                    : ""
            }

        </div>

    </article>
`;

}

/*

LOAD MEETINGS

*/

async function loadMeetings() {

const container =
    document.getElementById(
        "meetingsList"
    );


if (!container) {

    return;

}


container.innerHTML = `
    <div class="empty">
        Loading meetings...
    </div>
`;


try {

    const response =
        await api(
            "/meetings"
        );


    meetingsCache =
        response.meetings ||
        response.data ||
        [];


    renderMeetings();

} catch (error) {

    console.error(
        "Faculty meetings:",
        error
    );


    container.innerHTML = `
        <div class="empty">

            Unable to load meetings.

            <br>

            <small>
                ${escapeHTML(
                    error.message ||
                    ""
                )}
            </small>

        </div>
    `;

}

}
async function loadMeetingCourses() {
    const select = document.getElementById("meetingClass");
    console.log("loadMeetingCourses() called", select);
    if (!select) {
        console.error("ERROR: #meetingClass was not found.");
        return;
    }

    select.innerHTML = '<option value="">Loading courses...</option>';

    try {
        const response = await api("/faculty/courses");
        const courses = Array.isArray(response?.courses) ? response.courses : [];
        meetingCoursesCache = courses;

        select.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select course...";
        select.appendChild(defaultOption);

        const allOption = document.createElement("option");
        allOption.value = "__ALL_COURSES__";
        allOption.textContent = "All Courses — invite every active student";
        select.appendChild(allOption);

        let added = 0;
        courses.forEach(course => {
            // The course catalog API returns objects such as { code, name, active }.
            // Support legacy string responses too, so objects never render as "[object Object]".
            const code = String(typeof course === "string" ? course : (course?.code || "")).trim();
            const name = String(typeof course === "string" ? "" : (course?.name || "")).trim();
            if (!code || (typeof course === "object" && course?.active === false)) return;

            const option = document.createElement("option");
            option.value = code;
            option.textContent = name ? `${code} — ${name}` : code;
            select.appendChild(option);
            added++;
        });

        if (!added) {
            const emptyOption = document.createElement("option");
            emptyOption.value = "";
            emptyOption.textContent = "No courses found — add courses in Admin Settings";
            emptyOption.disabled = true;
            select.appendChild(emptyOption);
        }

        console.log("Course dropdown populated successfully.", { count: added, courses });
    } catch (error) {
        console.error("LOAD MEETING COURSES ERROR:", error);
        select.innerHTML = '<option value="">Unable to load courses</option>';
        showToast(error.message || "Unable to load courses.", "error");
    }
}

window.loadMeetingCourses =
    loadMeetingCourses;

/*

RENDER MEETINGS

*/
/*
=========================================================
MEETING COURSE FILTER
=========================================================
*/

function populateMeetingCourseFilter() {

    const filter =
        document.getElementById(
            "meetingClassFilter"
        );

    if (!filter) {
        return;
    }

    /*
    Preserve the currently selected course.
    */
    const currentValue =
        filter.value || selectedMeetingCourse || "";

    /*
    Get courses from meetings.
    */

    const courses = [
        ...new Set(
            meetingsCache
                .map(meeting => {

                    return (
                        meeting.course ||
                        meeting.class ||
                        meeting.class_name ||
                        meeting.course_name ||
                        meeting.meeting_class ||
                        meeting.target_course ||
                        ""
                    )
                        .toString()
                        .trim();

                })
                .filter(Boolean)
        )
    ];

    /*
    Sort alphabetically.
    */

    courses.sort(
        (a, b) =>
            a.localeCompare(
                b,
                undefined,
                {
                    sensitivity: "base"
                }
            )
    );

    /*
    Rebuild dropdown.
    */

    filter.innerHTML = "";

    /*
    ALL COURSES
    */

    const allOption =
        document.createElement("option");

    allOption.value = "";

    allOption.textContent =
        "All Courses";

    filter.appendChild(
        allOption
    );

    /*
    COURSES
    */

    courses.forEach(
        course => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                course;

            option.textContent =
                course;

            filter.appendChild(
                option
            );

        }
    );

    /*
    Restore previous selection
    if it still exists.
    */

    const exists =
        courses.some(
            course =>
                String(course)
                    .toLowerCase() ===
                String(currentValue)
                    .toLowerCase()
        );

    if (exists) {

        filter.value =
            currentValue;

        selectedMeetingCourse =
            currentValue;

    } else {

        filter.value = "";

        selectedMeetingCourse = "";

    }
}


/*
=========================================================
MEETING COURSE FILTER CHANGE
=========================================================
*/

function handleMeetingCourseFilter() {

    const filter =
        document.getElementById(
            "meetingClassFilter"
        );

    if (!filter) {
        return;
    }

    selectedMeetingCourse =
        filter.value || "";

    /*
    Automatically re-render meetings.
    */

    renderMeetings();
}


window.populateMeetingCourseFilter =
    populateMeetingCourseFilter;

window.handleMeetingCourseFilter =
    handleMeetingCourseFilter;


/*
=========================================================
RENDER MEETINGS
=========================================================
*/

function renderMeetings() {

    const container =
        document.getElementById(
            "meetingsList"
        );

    if (!container) {
        return;
    }


    /*
    -----------------------------------------------------
    SEARCH
    -----------------------------------------------------
    */

    const search =
        (
            document.getElementById(
                "meetingSearch"
            )?.value ||
            ""
        )
            .trim()
            .toLowerCase();


    /*
    -----------------------------------------------------
    SELECTED COURSE
    -----------------------------------------------------
    */

    const selectedCourse =
        (
            document.getElementById(
                "meetingClassFilter"
            )?.value ||
            selectedMeetingCourse ||
            ""
        )
            .trim()
            .toLowerCase();


    /*
    -----------------------------------------------------
    FILTER MEETINGS
    -----------------------------------------------------
    */

    const filtered =
        meetingsCache.filter(
            meeting => {

                /*
                Build searchable text.
                */

                const text =
                    [

                        meeting.title,

                        meeting.description,

                        meeting.host,

                        meeting.host_name,

                        meeting.meeting_type,

                        meeting.status,

                        meeting.room_id,

                        meeting.course,

                        meeting.class,

                        meeting.class_name,

                        meeting.course_name,

                        meeting.meeting_class,

                        meeting.target_course

                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();


                /*
                Search filter.
                */

                const matchesSearch =
                    !search ||
                    text.includes(
                        search
                    );


                /*
                Get meeting course.
                */

                const meetingCourse =
                    String(
                        meeting.course ||
                        meeting.class ||
                        meeting.class_name ||
                        meeting.course_name ||
                        meeting.meeting_class ||
                        meeting.target_course ||
                        ""
                    )
                        .trim()
                        .toLowerCase();


                /*
                Course filter.

                Empty selected course =
                show everything.
                */

                const matchesCourse =
                    !selectedCourse ||
                    meetingCourse ===
                    selectedCourse;


                return (
                    matchesSearch &&
                    matchesCourse
                );

            }
        );


    /*
    -----------------------------------------------------
    NO RESULTS
    -----------------------------------------------------
    */

    if (!filtered.length) {

        const message =
            selectedCourse
                ? `
                    No meetings found for
                    <strong>
                        ${escapeHTML(
                            document.getElementById(
                                "meetingClassFilter"
                            )?.value ||
                            selectedMeetingCourse
                        )}
                    </strong>.
                  `
                : `
                    No meetings found.
                  `;


        container.innerHTML = `
            <div class="empty">

                ${message}

            </div>
        `;

        return;
    }


    /*
    -----------------------------------------------------
    RENDER
    -----------------------------------------------------
    */

    container.innerHTML =
        filtered
            .map(
                renderMeeting
            )
            .join("");
    window.CAPSUListFilters?.register("meetings", filtered);
}

/*

START MEETING

*/

async function startMeeting(
meetingId
) {

if (!meetingId) {

    showToast(
        "Invalid meeting.",
        "error"
    );

    return;

}


const confirmed =
    window.confirm(
        "Start this meeting now?"
    );


if (!confirmed) {

    return;

}


try {

    /*
    Common meeting start endpoint.
    */

    const response =
        await api(
            `/meetings/${encodeURIComponent(
                meetingId
            )}/start`,
            {

                method:
                    "POST"

            }
        );


    showToast(
        response.message ||
        "Meeting started successfully."
    );


    await loadMeetings();


    await loadDashboardMeetings();


    await loadDashboardStatistics();

} catch (error) {

    console.error(
        "Start meeting error:",
        error
    );


    showToast(
        error.message ||
        "Unable to start meeting.",
        "error"
    );

}

}

window.startMeeting =
startMeeting;

/*

JOIN MEETING

*/

function joinMeeting(
roomId
) {

if (!roomId) {

    showToast(
        "Meeting room is unavailable.",
        "error"
    );

    return;

}


window.location.href =
    `/meeting/${encodeURIComponent(
        roomId
    )}`;

}

window.joinMeeting =
joinMeeting;

/*

COMPLETE / END MEETING

*/

async function completeMeeting(
meetingId
) {

if (!meetingId) {

    showToast(
        "Invalid meeting.",
        "error"
    );

    return;

}


const confirmed =
    window.confirm(
        "Are you sure you want to end this meeting?"
    );


if (!confirmed) {

    return;

}


try {

    const response =
        await api(
            `/meetings/${encodeURIComponent(
                meetingId
            )}/end`,
            {

                method:
                    "POST"

            }
        );


    showToast(
        response.message ||
        "Meeting ended successfully."
    );


    await loadMeetings();


    await loadDashboardMeetings();


    await loadDashboardStatistics();

} catch (error) {

    console.error(
        "Complete meeting error:",
        error
    );


    showToast(
        error.message ||
        "Unable to end meeting.",
        "error"
    );

}

}

window.completeMeeting =
completeMeeting;

/*

STUDENTS

*/

async function loadStudents() {

const table =
    document.getElementById(
        "studentsTable"
    );


if (!table) {

    return;

}


table.innerHTML = `
    <tr>
        <td
            colspan="6"
            class="empty"
        >
            Loading students...
        </td>
    </tr>
`;


try {

    const search =
        getValue(
            "studentSearch"
        );


    const query =
        search
            ? `?search=${encodeURIComponent(
                search
            )}`
            : "";


    const response =
        await api(
            `/faculty/students${query}`
        );


    studentsCache =
        response.students ||
        response.data ||
        [];


    renderStudents();

} catch (error) {

    console.error(
        "Students error:",
        error
    );


    table.innerHTML = `
        <tr>
            <td
                colspan="6"
                class="empty"
            >
                Unable to load students.
                <br>
                <small>
                    ${escapeHTML(
                        error.message ||
                        ""
                    )}
                </small>
            </td>
        </tr>
    `;

}

}

/*

RENDER STUDENTS

*/

function renderStudents() {

const table =
    document.getElementById(
        "studentsTable"
    );


if (!table) {

    return;

}


if (!studentsCache.length) {

    table.innerHTML = `
        <tr>
            <td
                colspan="6"
                class="empty"
            >
                No students found.
            </td>
        </tr>
    `;

    return;

}


table.innerHTML =
    studentsCache
        .map(
            student => {

                return `
                    <tr>

                        <td>
                            <strong>
                                ${escapeHTML(
                                    fullName(
                                        student
                                    )
                                )}
                            </strong>
                        </td>


                        <td>
                            ${escapeHTML(
                                student.email ||
                                "—"
                            )}
                        </td>


                        <td>
                            ${escapeHTML(
                                student.student_id ||
                                "—"
                            )}
                        </td>


                        <td>
                            ${escapeHTML(
                                student.course ||
                                "—"
                            )}
                        </td>


                        <td>
                            ${escapeHTML(
                                student.year_level ||
                                "—"
                            )}
                        </td>


                        <td>
                            ${escapeHTML(
                                student.account_status ||
                                "active"
                            )}
                        </td>

                    </tr>
                `;

            }
        )
        .join("");

}

/*

PROFILE

*/

async function loadProfile() {

try {

    const response =
        await api(
            "/faculty/profile"
        );


    currentUser =
        response.user ||
        currentUser;


    updateUserDisplay();

} catch (error) {

    console.error(
        "Profile load error:",
        error
    );

}

}

/*

UPDATE PROFILE

*/

async function updateProfile(
event
) {

event.preventDefault();


const firstName =
    getValue(
        "profileFirstName"
    );


const lastName =
    getValue(
        "profileLastName"
    );


if (!firstName) {

    showToast(
        "First name is required.",
        "error"
    );

    return;

}


if (!lastName) {

    showToast(
        "Last name is required.",
        "error"
    );

    return;

}


const payload = {

    first_name:
        firstName,

    last_name:
        lastName,

    campus:
        getValue(
            "profileCampus"
        ),

    department:
        getValue(
            "profileDepartment"
        ),

    course:
        getValue(
            "profileCourse"
        ),

    year_level:
        getValue(
            "profileYearLevel"
        ),

    section:
        getValue(
            "profileSection"
        )

};


try {

    const response =
        await api(
            "/faculty/profile",
            {

                method:
                    "PUT",

                body:
                    JSON.stringify(
                        payload
                    )

            }
        );


    currentUser =
        response.user ||
        {
            ...currentUser,
            ...payload
        };


    localStorage.setItem(
        "capsuUser",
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
        "Unable to update profile.",
        "error"
    );

}

}

/*

MESSAGES

*/

function getConversationId(
conversation
) {

return (
    conversation?.id ||
    conversation?.conversation_id ||
    conversation?.conversationId ||
    null
);

}

function getConversationName(
conversation
) {

return (
    conversation?.title ||
    conversation?.name ||
    conversation?.other_user_name ||
    conversation?.recipient_name ||
    conversation?.participant_name ||
    "Conversation"
);

}

function getConversationRole(
conversation
) {

return (
    conversation?.other_user_role ||
    conversation?.participant_role ||
    conversation?.role ||
    "CAPSU User"
);

}

/*

LOAD CONVERSATIONS

*/

async function loadConversations() {

const container =
    document.getElementById(
        "conversationList"
    );


if (!container) {

    return;

}


container.innerHTML = `
    <div class="empty">
        Loading conversations...
    </div>
`;


try {

    const response =
        await api(
            "/messages/conversations"
        );


    conversationsCache =
        response.conversations ||
        response.items ||
        response.data ||
        [];


    renderConversations();


    updateConversationCount();

} catch (error) {

    console.error(
        "Conversations error:",
        error
    );


    container.innerHTML = `
        <div class="empty">
            Unable to load conversations.
            <br>
            <small>
                ${escapeHTML(
                    error.message ||
                    ""
                )}
            </small>
        </div>
    `;

}

}

/*

CONVERSATION COUNT

*/

function updateConversationCount() {

setText(
    "conversationCount",
    conversationsCache.length
);

}

/*

FILTER CONVERSATIONS

*/

function filterConversations() {

const search =
    getValue(
        "conversationSearch"
    )
        .toLowerCase();


document
    .querySelectorAll(
        "#conversationList .conversation"
    )
    .forEach(
        item => {

            const text =
                item.textContent
                    .toLowerCase();


            // The mobile inbox has display:flex!important in its shared theme.
            // Use an important inline value so searching still hides rows.
            if (!search || text.includes(search)) {
                item.style.removeProperty("display");
            } else {
                item.style.setProperty("display", "none", "important");
            }

        }
    );

}

window.filterConversations =
filterConversations;

/*

RENDER CONVERSATIONS

*/

function renderConversations() {

const container =
    document.getElementById(
        "conversationList"
    );


if (!container) {

    return;

}


if (!conversationsCache.length) {

    container.innerHTML = `
        <div class="empty">
            No conversations.
        </div>
    `;

    updateConversationCount();

    return;

}


container.innerHTML =
    conversationsCache
        .map(
            conversation => {

                const id =
                    getConversationId(
                        conversation
                    );


                const name =
                    getConversationName(
                        conversation
                    );


                const role =
                    getConversationRole(
                        conversation
                    );


                const lastMessage =
                    conversation.last_message ||
                    conversation.lastMessage ||
                    conversation.message ||
                    "No messages";


                const unread =
                    Number(
                        conversation.unread_count ||
                        conversation.unread ||
                        0
                    );


                const time =
                    conversation.last_message_at ||
                    conversation.updated_at ||
                    conversation.created_at;


                const active =
                    currentConversation &&
                    String(
                        getConversationId(
                            currentConversation
                        )
                    ) ===
                    String(id);


                return `
                    <button
                        type="button"
                        class="conversation ${
                            active
                                ? "active"
                                : ""
                        }"
                        data-id="${escapeHTML(
                            id
                        )}"
                        data-capsu-unread="${unread}"
                        data-capsu-kind="${['group','community'].includes(String(conversation.conversation_type || conversation.type || (conversation.is_group ? 'group' : '')).toLowerCase()) ? 'group' : 'direct'}"
                    >

                        <div
                            class="conversation-avatar"
                        >
                            ${escapeHTML(
                                initialsFromName(
                                    name
                                )
                            )}
                        </div>


                        <div
                            class="conversation-content"
                        >

                            <div
                                class="conversation-top"
                            >

                                <strong
                                    class="conversation-name"
                                >
                                    ${escapeHTML(
                                        name
                                    )}
                                </strong>


                                ${
                                    time
                                        ? `
                                            <span
                                                class="conversation-time"
                                            >
                                                ${escapeHTML(
                                                    formatDate(
                                                        time
                                                    )
                                                )}
                                            </span>
                                          `
                                        : ""
                                }

                            </div>


                            <div
                                class="conversation-preview"
                            >
                                ${escapeHTML(
                                    truncateText(
                                        lastMessage,
                                        65
                                    )
                                )}
                            </div>


                            <span
                                class="conversation-role"
                            >
                                ${escapeHTML(
                                    role
                                )}
                            </span>

                        </div>


                        ${
                            unread > 0
                                ? `
                                    <span
                                        class="conversation-unread"
                                        title="${unread} unread"
                                    >
                                        ${unread}
                                    </span>
                                  `
                                : ""
                        }

                    </button>
                `;

            }
        )
        .join("");


container
    .querySelectorAll(
        ".conversation"
    )
    .forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    openConversation(
                        button.dataset.id
                    );

                }
            );

        }
    );


updateConversationCount();

}

/*

INITIALS FROM NAME

*/

function initialsFromName(
name
) {

const parts =
    String(
        name ||
        "User"
    )
        .trim()
        .split(/\s+/)
        .filter(Boolean);


if (!parts.length) {

    return "U";

}


return parts
    .slice(0, 2)
    .map(
        part =>
            part
                .charAt(0)
                .toUpperCase()
    )
    .join("");

}

/*

OPEN CONVERSATION

*/

async function openConversation(
id
) {

if (!id) {

    return;

}

window.CAPSUMobileMessages?.openChat();


currentConversation =
    conversationsCache.find(
        conversation =>
            String(
                getConversationId(
                    conversation
                )
            ) ===
            String(id)
    )
    || {
        id
    };


const name =
    getConversationName(
        currentConversation
    );


const role =
    getConversationRole(
        currentConversation
    );


setText(
    "chatTitle",
    name
);


setText(
    "chatSubtitle",
    role
);


setText(
    "chatAvatar",
    initialsFromName(
        name
    )
);


renderConversations();


await loadConversationMessages(
    id
);


// Match Student mobile messaging: don't pop up the keyboard until the
// faculty member taps the composer. Desktop retains the old focus behavior.
if (!window.matchMedia("(max-width: 800px)").matches) {
    document.getElementById("messageInput")?.focus();
}

}

/*

LOAD CONVERSATION MESSAGES

*/

async function loadConversationMessages(
id
) {

const container =
    document.getElementById(
        "chatMessages"
    );


if (!container) {

    return;

}


container.innerHTML = `
    <div class="empty">
        Loading messages...
    </div>
`;


try {

    /*
    Current messages backend:

    GET
    /api/messages/conversations/:id

    */

    const response =
        await api(
            `/messages/conversations/${encodeURIComponent(
                id
            )}`
        );


    const messages =
        response.messages ||
        response.items ||
        response.data ||
        [];


    renderConversationMessages(
        messages
    );


    markConversationRead(
        id,
        messages.length ? messages[messages.length - 1].id : 0
    )
        .catch(
            () => {}
        );

} catch (error) {

    console.error(
        "Messages error:",
        error
    );


    container.innerHTML = `
        <div class="empty">
            Unable to load messages.
            <br>
            <small>
                ${escapeHTML(
                    error.message ||
                    ""
                )}
            </small>
        </div>
    `;

}

}

/*

RENDER CHAT MESSAGES

*/

function renderConversationMessages(
messages
) {

const container =
    document.getElementById(
        "chatMessages"
    );


if (!container) {

    return;

}


if (!messages.length) {

    container.innerHTML = `
        <div class="empty">
            No messages yet.
        </div>
    `;

    return;

}


const currentUserId =
    Number(
        currentUser?.id
    );


container.innerHTML =
    messages
        .map(
            message => {

                const senderId =
                    Number(
                        message.sender_id ||
                        message.senderId ||
                        message.user_id
                    );


                const mine =
                    senderId ===
                    currentUserId;


                const senderName =
                    message.sender_name ||
                    message.sender_username ||
                    message.username ||
                    "User";


                const messageText =
                    message.message ||
                    message.content ||
                    "";


                const createdAt =
                    message.created_at ||
                    message.sent_at ||
                    message.createdAt;


                return `
                    <div
                        class="message-row ${
                            mine
                                ? "mine"
                                : ""
                        }"
                    >

                        <div
                            class="message-bubble"
                        >

                            ${
                                !mine
                                    ? `
                                        <span
                                            class="message-sender"
                                        >
                                            ${escapeHTML(
                                                senderName
                                            )}
                                        </span>
                                      `
                                    : ""
                            }


                            <span
                                class="message-text"
                            >
                                ${escapeHTML(
                                    messageText
                                )}
                            </span>


                            ${
                                createdAt
                                    ? `
                                        <span
                                            class="message-time"
                                        >
                                            ${escapeHTML(
                                                formatMessageTime(
                                                    createdAt
                                                )
                                            )}
                                        </span>
                                      `
                                    : ""
                            }

                        </div>

                    </div>
                `;

            }
        )
        .join("");


container.scrollTop =
    container.scrollHeight;

}

/*

MESSAGE TIME

*/

function formatMessageTime(
value
) {

if (!value) {

    return "";

}


const date =
    new Date(value);


if (
    Number.isNaN(
        date.getTime()
    )
) {

    return "";

}


return date.toLocaleTimeString(
    "en-US",
    {
        hour: "numeric",
        minute: "2-digit"
    }
);

}

/*

MARK CONVERSATION READ

*/

async function markConversationRead(
conversationId,
upToMessageId
) {

try {

    await api(
        `/messages/conversations/${encodeURIComponent(
            conversationId
        )}/read`,
        {

            method:
                "PUT",
            body: JSON.stringify({ up_to_message_id: upToMessageId })

        }
    );
    window.CAPSURefreshUnreadCounts?.();

} catch (error) {

    console.warn(
        "Mark conversation read failed:",
        error.message
    );

}

}

/*

NEW MESSAGE MODAL

*/

async function openMessageModal() {
  openModal("messageModal");
  const form = document.getElementById("messageFormNew");
  form?.reset();
  messageGroupSelected.clear();
  setNewMessageMode("direct");
  await loadMessageRecipients();
  await loadGroupMessageFilters();
}
window.openMessageModal = openMessageModal;

let messageRecipientCache = [];
const messageGroupSelected = new Set();
let messageGroupAvailable = [];

async function loadMessageRecipients() {
  const select = document.getElementById("messageRecipient");
  if (!select) return;
  select.innerHTML = `<option value="">Loading recipients...</option>`;
  try {
    const response = await api("/faculty/students");
    messageRecipientCache = response.students || response.data || [];
    renderDirectRecipients();
  } catch (error) {
    select.innerHTML = `<option value="">Unable to load recipients</option>`;
    console.error("Recipients error:", error);
  }
}
function renderDirectRecipients() {
  const select = document.getElementById("messageRecipient");
  if (!select) return;
  const q = (document.getElementById("messageRecipientSearch")?.value || "").trim().toLowerCase();
  const previous = select.value;
  const rows = messageRecipientCache.filter(u => `${fullName(u)} ${u.student_id || ""} ${u.username || ""}`.toLowerCase().includes(q));
  select.innerHTML = `<option value="">Select recipient...</option>`;
  rows.forEach(user => {
    const option = document.createElement("option");
    option.value = user.id;
    option.textContent = `${fullName(user)}${user.student_id ? ` (${user.student_id})` : ""}`;
    select.appendChild(option);
  });
  if ([...select.options].some(o => o.value === previous)) select.value = previous;
}
function setNewMessageMode(mode) {
  const group = mode === "group";
  document.getElementById("directMessageFields").hidden = group;
  document.getElementById("groupMessageFields").hidden = !group;
  document.getElementById("messageRecipient").required = !group;
  document.getElementById("groupMessageTitle").required = group;
  document.getElementById("messageRecipientSearch").hidden = group;
  if (group) loadGroupMessageFilters();
}
async function loadGroupMessageFilters() {
  const type = document.querySelector('input[name="groupRecipientType"]:checked')?.value || "student";
  const target = type === "faculty" ? "groupMessageDepartment" : null;
  try {
    if (type === "faculty") {
      const response = await api("/messages/group-filters?recipient_type=faculty");
      fillMultiSelect("groupMessageDepartment", response.departments || []);
    } else {
      const response = await api("/messages/group-filters");
      fillMultiSelect("groupMessageCourse", response.courses || []);
      fillMultiSelect("groupMessageYear", response.years || []);
      fillMultiSelect("groupMessageSection", response.sections || []);
    }
    await loadGroupMessageRecipients();
  } catch (error) {
    const list = document.getElementById("groupMessageRecipients");
    if (list) list.innerHTML = `<p>${escapeHtmlMessage(error.message)}</p>`;
  }
}
function fillMultiSelect(id, values) {
  const select = document.getElementById(id);
  if (!select) return;
  const old = new Set([...select.selectedOptions].map(o => o.value));
  select.innerHTML = values.map(value => `<option value="${escapeHtmlMessage(value)}" ${old.has(value) ? "selected" : ""}>${escapeHtmlMessage(value)}</option>`).join("");
}
function selectedMulti(id) {
  return [...(document.getElementById(id)?.selectedOptions || [])].map(o => o.value);
}
async function loadGroupMessageRecipients() {
  const type = document.querySelector('input[name="groupRecipientType"]:checked')?.value || "student";
  const params = new URLSearchParams();
  params.set("recipient_type", type);
  if (type === "student") {
    params.set("courses", selectedMulti("groupMessageCourse").join(","));
    params.set("years", selectedMulti("groupMessageYear").join(","));
    params.set("sections", selectedMulti("groupMessageSection").join(","));
  } else {
    params.set("departments", selectedMulti("groupMessageDepartment").join(","));
  }
  const list = document.getElementById("groupMessageRecipients");
  list.innerHTML = `<p>Loading available recipients...</p>`;
  try {
    const response = await api(`/messages/group-students?${params.toString()}`);
    messageGroupAvailable = response.students || response.users || [];
    renderGroupMessageRecipients();
  } catch (error) {
    list.innerHTML = `<p>${escapeHtmlMessage(error.message)}</p>`;
  }
}
function escapeHtmlMessage(value) {
  const node = document.createElement("span");
  node.textContent = value == null ? "" : String(value);
  return node.innerHTML;
}
function renderGroupMessageRecipients() {
  const list = document.getElementById("groupMessageRecipients");
  const q = (document.getElementById("groupMessageSearch")?.value || "").trim().toLowerCase();
  const rows = messageGroupAvailable.filter(u => `${fullName(u)} ${u.student_id || ""} ${u.username || ""} ${u.department || ""}`.toLowerCase().includes(q));
  document.getElementById("groupSelectedCount").textContent = `${messageGroupSelected.size} selected`;
  list.innerHTML = rows.map(u => {
    const id = Number(u.id);
    const meta = [u.student_id, u.course, u.year_level, u.section, u.department].filter(Boolean).join(" · ");
    return `<label class="group-recipient-row"><input type="checkbox" data-group-recipient="${id}" ${messageGroupSelected.has(id) ? "checked" : ""}><span><strong>${escapeHtmlMessage(fullName(u))}</strong><small>${escapeHtmlMessage(meta || u.username || "")}</small></span></label>`;
  }).join("") || `<p>No matching recipients. Select filters or search another name.</p>`;
  list.querySelectorAll("[data-group-recipient]").forEach(input => input.addEventListener("change", () => {
    const id = Number(input.dataset.groupRecipient);
    if (input.checked) messageGroupSelected.add(id); else messageGroupSelected.delete(id);
    document.getElementById("groupSelectedCount").textContent = `${messageGroupSelected.size} selected`;
  }));
}
async function sendNewMessage(event) {
  event.preventDefault();
  const message = getValue("newMessageText");
  const mode = document.querySelector('input[name="newMessageMode"]:checked')?.value || "direct";
  if (!message) return showToast("Message is required.", "error");
  try {
    let response;
    if (mode === "group") {
      const title = getValue("groupMessageTitle");
      const type = document.querySelector('input[name="groupRecipientType"]:checked')?.value || "student";
      if (!title) return showToast("Enter a group name.", "error");
      if (!messageGroupSelected.size) return showToast("Select at least one recipient.", "error");
      response = await api("/messages/groups", {
        method: "POST",
        body: JSON.stringify({
          title, recipient_type: type, student_ids: [...messageGroupSelected],
          courses: selectedMulti("groupMessageCourse"), years: selectedMulti("groupMessageYear"),
          sections: selectedMulti("groupMessageSection"), departments: selectedMulti("groupMessageDepartment")
        })
      });
      const groupConversationId = response.conversation_id || response.conversation?.id;
      if (groupConversationId) await api(`/messages/conversations/${encodeURIComponent(groupConversationId)}/messages`, {
        method: "POST", body: JSON.stringify({ message, message_type: "text" })
      });
    } else {
      const recipientId = getValue("messageRecipient");
      if (!recipientId) return showToast("Select a recipient.", "error");
      response = await api("/messages", { method: "POST", body: JSON.stringify({ recipient_id: Number(recipientId), message, message_type: "text" }) });
    }
    document.getElementById("messageFormNew")?.reset();
    messageGroupSelected.clear();
    closeModal("messageModal");
    showToast(response.message || "Message sent successfully.");
    await loadConversations();
    const conversationId = response.conversation?.id || response.conversation_id || response.id;
    if (conversationId) await openConversation(conversationId);
  } catch (error) {
    console.error("Send new message error:", error);
    showToast(error.message || "Unable to send message.", "error");
  }
}

/*

SEND EXISTING CONVERSATION MESSAGE

*/

async function sendConversationMessage(
event
) {

event.preventDefault();


if (!currentConversation) {

    showToast(
        "Select a conversation first.",
        "error"
    );

    return;

}


const input =
    document.getElementById(
        "messageInput"
    );


const button =
    document.getElementById(
        "sendMessageButton"
    );


const message =
    input?.value.trim();


if (!message) {

    return;

}


const conversationId =
    getConversationId(
        currentConversation
    );


if (!conversationId) {

    showToast(
        "Invalid conversation.",
        "error"
    );

    return;

}


if (input) {

    input.disabled =
        true;

}


if (button) {

    button.disabled =
        true;

}


try {

    /*
    Current backend:

    POST
    /api/messages/conversations/:id/messages

    */

    await api(
        `/messages/conversations/${encodeURIComponent(
            conversationId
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


    input.style.height =
        "42px";


    await loadConversationMessages(
        conversationId
    );


    await loadConversations();

} catch (error) {

    console.error(
        "Send message error:",
        error
    );


    showToast(
        error.message ||
        "Unable to send message.",
        "error"
    );

} finally {

    if (input) {

        input.disabled =
            false;

    }


    if (button) {

        button.disabled =
            false;

    }


    input?.focus();

}

}

/*

LOGOUT

*/

async function logout() {

const token =
    getToken();


try {

    if (
        token &&
        currentUser?.id
    ) {

        await fetch(
            "https://capsuconnect-api.onrender.com/api/auth/logout",
            {

                method:
                    "POST",

                headers: {

                    "Content-Type":
                        "application/json",

                    "Authorization":
                        `Bearer ${token}`

                },

                body:
                    JSON.stringify({

                        user_id:
                            currentUser.id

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


const authKeys = [
    "capsuToken", "capsu_token", "token", "authToken",
    "accessToken", "jwt", "jwtToken", "capsuUser",
    "capsu_user", "user", "currentUser", "capsuRole", "role"
];

for (const storage of [localStorage, sessionStorage]) {
    for (const key of authKeys) storage.removeItem(key);
}

window.location.replace("/login.html");

}

window.logout =
logout;

/*

MOBILE SIDEBAR

*/

function closeSidebar() {

const sidebar =
    document.getElementById(
        "sidebar"
    );


if (sidebar) {

    sidebar.classList.remove(
        "open"
    );

}

}

function setupMobileMenu() {

const menu =
    document.getElementById(
        "mobileMenu"
    );


const close =
    document.getElementById(
        "closeSidebar"
    );


const sidebar =
    document.getElementById(
        "sidebar"
    );


if (
    menu &&
    sidebar
) {

    menu.addEventListener(
        "click",
        () => {

            sidebar.classList.add(
                "open"
            );

        }
    );

}


if (
    close &&
    sidebar
) {

    close.addEventListener(
        "click",
        closeSidebar
    );

}

}

/*

MEETING FORM

*/

function setupMeetingForm() {

const form =
    document.getElementById(
        "meetingForm"
    );


if (!form) {

    return;

}


form.addEventListener(
    "submit",
    saveMeeting
);

}

/*

ANNOUNCEMENT FORM

*/

async function viewAnnouncementEmailStatus(id) {
    try {
        const response = await api(`/announcements/${encodeURIComponent(id)}/email-delivery`);
        const d = response.delivery || {};
        const summary = `${Number(d.sent || 0)} accepted, ${Number(d.pending || 0) + Number(d.processing || 0) + Number(d.retry || 0)} waiting, ${Number(d.failed || 0)} failed, ${Number(d.cancelled || 0)} cancelled`;
        alert(`Announcement email status: ${summary}${!d.configured ? "\nBrevo email is not configured on Render." : ""}`);
    } catch (error) { showToast(error.message || "Unable to load email delivery status.", "error"); }
}
window.viewAnnouncementEmailStatus = viewAnnouncementEmailStatus;

function setupAnnouncementForm() {

setupAnnouncementAudience();

const form =
    document.getElementById(
        "announcementForm"
    );


if (!form) {

    return;

}


form.addEventListener(
    "submit",
    saveAnnouncement
);

}

/*

MESSAGE TEXTAREA

*/

function setupMessageTextarea() {

const input =
    document.getElementById(
        "messageInput"
    );


if (!input) {

    return;

}


input.addEventListener(
    "input",
    () => {

        input.style.height =
            "42px";


        input.style.height =
            `${Math.min(
                input.scrollHeight,
                140
            )}px`;

    }
);


input.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();


            document
                .getElementById(
                    "messageForm"
                )
                ?.requestSubmit();

        }

    }
);

}

/*

EVENTS

*/

function setupEvents() {

/*
-----------------------------------------------------
NAVIGATION
-----------------------------------------------------
*/

document
    .querySelectorAll(
        ".nav-item"
    )
    .forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    showSection(
                        button.dataset.section
                    );

                }
            );

        }
    );


/*
-----------------------------------------------------
DASHBOARD
-----------------------------------------------------
*/

document
    .getElementById(
        "dashboardRefresh"
    )
    ?.addEventListener(
        "click",
        loadDashboard
    );


/*
-----------------------------------------------------
ANNOUNCEMENTS
-----------------------------------------------------
*/

document
    .getElementById(
        "announcementRefresh"
    )
    ?.addEventListener(
        "click",
        loadAnnouncements
    );


document
    .getElementById(
        "announcementSearch"
    )
    ?.addEventListener(
        "input",
        renderAnnouncements
    );


setupAnnouncementForm();


/*
-----------------------------------------------------
MEETINGS
-----------------------------------------------------
*/

document
    .getElementById(
        "meetingRefresh"
    )
    ?.addEventListener(
        "click",
        loadMeetings
    );


document
    .getElementById(
        "meetingSearch"
    )
    ?.addEventListener(
        "input",
        renderMeetings
    );


setupMeetingForm();


/*
-----------------------------------------------------
STUDENTS
-----------------------------------------------------
*/

document
    .getElementById(
        "studentRefresh"
    )
    ?.addEventListener(
        "click",
        loadStudents
    );


document
    .getElementById(
        "studentSearch"
    )
    ?.addEventListener(
        "input",
        () => {

            loadStudents();

        }
    );


/*
-----------------------------------------------------
PROFILE
-----------------------------------------------------
*/

document
    .getElementById(
        "profileForm"
    )
    ?.addEventListener(
        "submit",
        updateProfile
    );

document.getElementById("uploadProfilePhoto")
    ?.addEventListener("click", uploadProfilePhoto);


/*
-----------------------------------------------------
MESSAGES
-----------------------------------------------------
*/

document
    .getElementById(
        "conversationSearch"
    )
    ?.addEventListener(
        "input",
        filterConversations
    );


document
    .getElementById(
        "messageFormNew"
    )
    ?.addEventListener(
        "submit",
        sendNewMessage
    );
document.querySelectorAll('input[name="newMessageMode"]').forEach(input => input.addEventListener("change", () => setNewMessageMode(input.value)));
document.querySelectorAll('input[name="groupRecipientType"]').forEach(input => input.addEventListener("change", () => {
  document.getElementById("groupStudentFilters").hidden = input.value !== "student";
  document.getElementById("groupFacultyFilters").hidden = input.value !== "faculty";
  messageGroupSelected.clear();
  loadGroupMessageFilters();
}));
document.getElementById("messageRecipientSearch")?.addEventListener("input", renderDirectRecipients);
document.getElementById("groupMessageSearch")?.addEventListener("input", renderGroupMessageRecipients);
["groupMessageCourse","groupMessageYear","groupMessageSection","groupMessageDepartment"].forEach(id => document.getElementById(id)?.addEventListener("change", () => { messageGroupSelected.clear(); loadGroupMessageRecipients(); }));
document.getElementById("groupSelectAll")?.addEventListener("click", () => { messageGroupAvailable.forEach(u => messageGroupSelected.add(Number(u.id))); renderGroupMessageRecipients(); });
document.getElementById("groupClearSelection")?.addEventListener("click", () => { messageGroupSelected.clear(); renderGroupMessageRecipients(); });



document
    .getElementById(
        "messageForm"
    )
    ?.addEventListener(
        "submit",
        sendConversationMessage
    );


document
    .getElementById(
        "refreshChatButton"
    )
    ?.addEventListener(
        "click",
        () => {

            if (
                currentConversation
            ) {

                loadConversationMessages(
                    getConversationId(
                        currentConversation
                    )
                );

            }

        }
    );


setupMessageTextarea();


/*
-----------------------------------------------------
LOGOUT
-----------------------------------------------------
*/

document
    .getElementById(
        "logoutButton"
    )
    ?.addEventListener(
        "click",
        logout
    );


/*
-----------------------------------------------------
MOBILE
-----------------------------------------------------
*/

setupMobileMenu();


/*
-----------------------------------------------------
NOTIFICATIONS
-----------------------------------------------------
*/

// Meeting notification inbox is handled by /js/unread-notifications.js.
// Do not display the old hardcoded "No new notifications" toast.

}

/*

INITIALIZE FACULTY

*/

async function initializeFaculty() {

console.log(
    "======================================"
);


console.log(
    "CAPSU CONNECT FACULTY"
);


console.log(
    "Initializing..."
);


console.log(
    "======================================"
);


const authenticated =
    await loadCurrentUser();


if (!authenticated) {

    return;

}


/*
-----------------------------------------------------
ROLE CHECK
-----------------------------------------------------
*/

const role =
    String(
        currentUser?.role ||
        ""
    )
        .trim()
        .toLowerCase();


if (
    role !== "faculty"
) {

    console.error(
        "Invalid faculty role:",
        role
    );


    alert(
        "Faculty access required."
    );


    window.location.href =
        "/staff-login.html";


    return;

}


setupEvents();


/*
-----------------------------------------------------
INITIAL DASHBOARD
-----------------------------------------------------
*/

await loadDashboard();


console.log(
    "Faculty authentication successful."
);


console.log(
    "Faculty environment ready."
);

}

/*

START

*/

document.addEventListener(
"DOMContentLoaded",
initializeFaculty
);