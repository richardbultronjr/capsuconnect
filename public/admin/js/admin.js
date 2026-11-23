"use strict";

/*
=========================================================
CAPSU CONNECT
ADMIN JAVASCRIPT
=========================================================
*/

const API_BASE = "https://capsuconnect-api.onrender.com/api";

let currentUser = null;
let adminMeetings = [];
let pendingApprovalUsers = [];
let accountManagementUsers = [];


/*
=========================================================
AUTH
=========================================================
*/

/*
    Supports all token names currently used by CAPSU.
*/
function getToken() {

    const keys = [
        "capsuToken",
        "token",
        "authToken",
        "accessToken",
        "jwt",
        "jwtToken"
    ];


    /*
    -----------------------------------------------------
    LOCAL STORAGE
    -----------------------------------------------------
    */

    for (const key of keys) {

        try {

            const value =
                localStorage.getItem(key);

            if (
                value &&
                String(value).trim()
            ) {

                return String(
                    value
                ).trim();

            }

        } catch (error) {

            console.warn(
                "Unable to read localStorage:",
                error
            );

        }

    }


    /*
    -----------------------------------------------------
    SESSION STORAGE
    -----------------------------------------------------
    */

    for (const key of keys) {

        try {

            const value =
                sessionStorage.getItem(key);

            if (
                value &&
                String(value).trim()
            ) {

                return String(
                    value
                ).trim();

            }

        } catch (error) {

            console.warn(
                "Unable to read sessionStorage:",
                error
            );

        }

    }


    return "";

}


/*
=========================================================
CURRENT USER
=========================================================
*/

function getCurrentUser() {

    const keys = [
        "capsuUser",
        "user",
        "currentUser"
    ];


    const storages = [
        localStorage,
        sessionStorage
    ];


    for (const storage of storages) {

        for (const key of keys) {

            try {

                const raw =
                    storage.getItem(key);


                if (!raw) {
                    continue;
                }


                const user =
                    JSON.parse(raw);


                if (user) {

                    return user;

                }

            } catch (error) {

                console.warn(
                    `Unable to parse ${key}:`,
                    error
                );

            }

        }

    }


    return null;

}


currentUser =
    getCurrentUser();


/*
=========================================================
USER NAME HELPERS
=========================================================
*/

function getFullName(user) {

    if (!user) {

        return "Unknown User";

    }


    const firstName =
        String(
            user.first_name ||
            user.firstName ||
            ""
        ).trim();


    const lastName =
        String(
            user.last_name ||
            user.lastName ||
            ""
        ).trim();


    const full =
        `${firstName} ${lastName}`
            .trim();


    if (full) {

        return full;

    }


    return (
        user.name ||
        user.full_name ||
        user.fullName ||
        user.username ||
        user.email ||
        "Unknown User"
    );

}


function getInitials(user) {

    const name =
        getFullName(user);


    const parts =
        name
            .split(/\s+/)
            .filter(Boolean);


    if (!parts.length) {

        return "U";

    }


    if (parts.length === 1) {

        return parts[0]
            .substring(0, 2)
            .toUpperCase();

    }


    return (
        parts[0].charAt(0) +
        parts[parts.length - 1].charAt(0)
    ).toUpperCase();

}


window.getFullName =
    getFullName;

window.getInitials =
    getInitials;


/*
=========================================================
COMMON DOM HELPERS
=========================================================
*/

function normalizeApiUrl(endpoint) {

    let url =
        String(
            endpoint || ""
        );


    if (url === "/api") return API_BASE;
    if (url.startsWith("/api/")) return `${API_BASE}${url.substring(4)}`;
    if (url.startsWith("/")) return `${API_BASE}${url}`;
    return `${API_BASE}/${url}`;

}


function $(id) {

    return document.getElementById(id);

}


function setText(
    id,
    value
) {

    const element =
        $(id);


    if (!element) {

        return;

    }


    element.textContent =
        value === null ||
        value === undefined
            ? ""
            : String(value);

}


function getValue(id) {

    const element =
        $(id);


    if (!element) {

        return "";

    }


    return String(
        element.value ?? ""
    ).trim();

}


function setValue(
    id,
    value
) {

    const element =
        $(id);


    if (!element) {

        return;

    }


    element.value =
        value === null ||
        value === undefined
            ? ""
            : String(value);

}


function escapeHtml(value) {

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


const escapeHTML =
    escapeHtml;


window.escapeHtml =
    escapeHtml;

window.escapeHTML =
    escapeHTML;


/*
=========================================================
EMPTY ROW
=========================================================
*/

function emptyRow(
    colspan,
    message
) {

    return `
        <tr>

            <td
                colspan="${Number(colspan) || 1}"
                style="
                    text-align:center;
                    padding:30px;
                    color:#718096;
                "
            >

                ${escapeHtml(
                    message ||
                    "No records found."
                )}

            </td>

        </tr>
    `;

}


window.emptyRow =
    emptyRow;


/*
=========================================================
TEXT HELPERS
=========================================================
*/

function truncateText(
    value,
    max = 100
) {

    const text =
        String(
            value ?? ""
        );


    if (
        text.length <= max
    ) {

        return text;

    }


    return (
        text
            .substring(
                0,
                max
            )
            .trim() +
        "..."
    );

}


window.truncateText =
    truncateText;


/*
=========================================================
DATE
=========================================================
*/

function formatDate(value) {

    if (!value) {

        return "-";

    }


    const date =
        new Date(value);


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
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        }
    );

}


window.formatDate =
    formatDate;


/*
=========================================================
STATUS
=========================================================
*/

function statusBadge(status) {

    const value =
        String(
            status ||
            "pending"
        )
            .toLowerCase();


    return `
        <span
            class="status ${escapeHtml(value)}"
        >
            ${escapeHtml(value)}
        </span>
    `;

}


window.statusBadge =
    statusBadge;


/*
=========================================================
INLINE ERROR
=========================================================
*/

function showInlineError(
    id,
    error
) {

    const element =
        $(id);


    const message =
        error?.message ||
        error ||
        "Unable to load data.";


    if (!element) {

        console.error(
            "Inline error:",
            message
        );

        return;

    }


    element.innerHTML = `
        <div
            style="
                padding:12px 15px;
                margin:10px 0;
                border-radius:8px;
                background:#fff1f2;
                border:1px solid #f2c8cc;
                color:#a43f49;
            "
        >
            ${escapeHtml(message)}
        </div>
    `;

}


window.showInlineError =
    showInlineError;


/*
=========================================================
TOAST
=========================================================
*/

function showToast(
    message,
    type = "success"
) {

    let toast =
        document.getElementById(
            "adminToast"
        );


    if (!toast) {

        toast =
            document.createElement(
                "div"
            );


        toast.id =
            "adminToast";


        toast.style.position =
            "fixed";

        toast.style.right =
            "24px";

        toast.style.bottom =
            "24px";

        toast.style.zIndex =
            "99999";

        toast.style.padding =
            "12px 18px";

        toast.style.borderRadius =
            "9px";

        toast.style.fontWeight =
            "600";

        toast.style.boxShadow =
            "0 8px 30px rgba(0,0,0,.15)";

        document.body.appendChild(
            toast
        );

    }


    toast.textContent =
        message;


    if (
        type === "error"
    ) {

        toast.style.background =
            "#fff1f2";

        toast.style.color =
            "#a43f49";

        toast.style.border =
            "1px solid #f2c8cc";

    } else {

        toast.style.background =
            "#edf9f2";

        toast.style.color =
            "#28734c";

        toast.style.border =
            "1px solid #ccebd9";

    }


    toast.style.display =
        "block";


    clearTimeout(
        toast._timer
    );


    toast._timer =
        setTimeout(
            () => {

                toast.style.display =
                    "none";

            },
            3500
        );

}


window.showToast =
    showToast;


/*
=========================================================
API
=========================================================
*/

async function api(
    endpoint,
    options = {}
) {

    const token =
        getToken();


    /*
    -----------------------------------------------------
    AUTHENTICATION CHECK
    -----------------------------------------------------
    */

    if (!token) {

        console.error(
            "=========================================="
        );

        console.error(
            "CAPSU ADMIN AUTHENTICATION ERROR"
        );

        console.error(
            "Authentication token is missing."
        );

        try {

            console.error(
                "localStorage keys:",
                Object.keys(
                    localStorage
                )
            );

            console.error(
                "sessionStorage keys:",
                Object.keys(
                    sessionStorage
                )
            );

        } catch {

            // Ignore storage inspection error.

        }


        throw new Error(
            "Authentication token missing."
        );

    }


    /*
    -----------------------------------------------------
    NORMALIZE URL
    -----------------------------------------------------
    */

    let url =
        String(
            endpoint || ""
        );


    if (
        !url.startsWith("/")
    ) {

        url =
            "/" + url;

    }


    if (url === "/api") {
        url = "/";
    } else if (url.startsWith("/api/")) {
        url = url.substring(4);
    }

    url = `${API_BASE}${url}`;


    /*
    -----------------------------------------------------
    HEADERS
    -----------------------------------------------------
    */

    const headers = {
        ...(options.headers || {})
    };


    if (
        options.body &&
        !(options.body instanceof FormData)
    ) {

        headers[
            "Content-Type"
        ] =
            "application/json";

    }


    headers[
        "Authorization"
    ] =
        `Bearer ${token}`;


    /*
    -----------------------------------------------------
    REQUEST LOG
    -----------------------------------------------------
    */

    console.log(
        "CAPSU ADMIN API:",
        options.method || "GET",
        url
    );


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
            "CAPSU ADMIN NETWORK ERROR:",
            error
        );


        throw new Error(
            "Cannot connect to CAPSU Connect server."
        );

    }


    /*
    -----------------------------------------------------
    RESPONSE
    -----------------------------------------------------
    */

    const text =
        await response.text();


    let data = {};


    if (text) {

        try {

            data =
                JSON.parse(text);

        } catch (error) {

            console.error(
                "CAPSU ADMIN INVALID API RESPONSE:",
                text
            );


            throw new Error(
                `Server returned HTTP ${response.status}.`
            );

        }

    }


    /*
    -----------------------------------------------------
    UNAUTHORIZED
    -----------------------------------------------------
    */

    if (
        response.status === 401
    ) {

        console.warn(
            "CAPSU ADMIN: Authentication failed."
        );


        /*
        Remove all known token names.
        */

        const tokenKeys = [
            "capsuToken",
            "token",
            "authToken",
            "accessToken",
            "jwt",
            "jwtToken"
        ];


        for (
            const key of tokenKeys
        ) {

            try {

                localStorage.removeItem(
                    key
                );

                sessionStorage.removeItem(
                    key
                );

            } catch {

                // Ignore.

            }

        }


        /*
        Keep the user object for now.
        */


        throw new Error(
            data.message ||
            "Your session has expired. Please log in again."
        );

    }


    /*
    -----------------------------------------------------
    OTHER API ERROR
    -----------------------------------------------------
    */

    if (
        !response.ok
    ) {

        console.error(
            "CAPSU ADMIN API ERROR:",
            url,
            response.status,
            data
        );


        const error =
            new Error(
                data.message ||
                data.error ||
                `API request failed: ${response.status}`
            );


        error.status =
            response.status;


        error.code =
            data.code;


        error.sqlMessage =
            data.sqlMessage;


        error.sql =
            data.sql;


        error.response =
            data;


        throw error;

    }


    return data;

}


window.api =
    api;


/*
=========================================================
MEETING API
=========================================================
*/

async function meetingApi(
    endpoint,
    options = {}
) {

    return api(
        endpoint,
        options
    );

}


window.meetingApi =
    meetingApi;


/*
=========================================================
LOAD MEETINGS
=========================================================
*/

async function loadMeetings() {

    const table =
        $("meetingsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            8,
            "Loading meetings..."
        );


    try {

        const params =
            new URLSearchParams();


        const search =
            getValue(
                "meetingSearch"
            );


        const status =
            getValue(
                "meetingStatus"
            );


        const type =
            getValue(
                "meetingType"
            );


        if (search) {

            params.set(
                "search",
                search
            );

        }


        if (status) {

            params.set(
                "status",
                status
            );

        }


        if (type) {

            params.set(
                "meeting_type",
                type
            );

        }


        const query =
            params.toString();


        const response =
            await meetingApi(
                `/meetings${
                    query
                        ? "?" + query
                        : ""
                }`
            );


        adminMeetings =
            response.meetings ||
            response.data ||
            [];


        renderMeetings(
            adminMeetings
        );


        return adminMeetings;

    } catch (error) {

        console.error(
            "Meetings error:",
            error
        );


        table.innerHTML =
            emptyRow(
                8,
                error.message
            );


        showInlineError(
            "meetingsError",
            error
        );


        return [];

    }

}


window.loadMeetings =
    loadMeetings;


/*
=========================================================
RENDER MEETINGS
=========================================================
*/

function renderMeetings(
    meetings
) {

    const table =
        $("meetingsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        "";


    if (
        !Array.isArray(
            meetings
        ) ||
        !meetings.length
    ) {

        table.innerHTML =
            emptyRow(
                8,
                "No meetings found."
            );

        return;

    }


    meetings.forEach(
        meeting => {

            const id =
                Number(
                    meeting.id
                );


            const status =
                String(
                    meeting.status ||
                    "pending"
                )
                    .toLowerCase();


            const start =
                meeting.start_time ||
                meeting.scheduled_at ||
                meeting.start;


            const end =
                meeting.end_time ||
                meeting.ended_at ||
                meeting.end;


            const room =
                meeting.room_id ||
                meeting.room_code ||
                meeting.code ||
                "";


            const host =
                meeting.host ||
                meeting.host_name ||
                meeting.host_username ||
                "-";


            const type =
                meeting.meeting_type ||
                meeting.type ||
                "other";


            const row =
                document.createElement(
                    "tr"
                );


            row.dataset.meetingId = String(id);

            let actions =
                "";


            /*
            VIEW
            */

            actions += `
                <button
                    type="button"
                    class="btn light"
                    onclick="viewMeeting(${id})"
                >
                    View
                </button>
            `;


            /*
            JOIN
            */

            if (room && meeting.can_join === true) {

                actions += `
                    <button
                        type="button"
                        class="btn primary"
                        data-meeting-join-id="${id}"
                        onclick="joinMeeting('${escapeHtml(room)}')"
                    >
                        Join
                    </button>
                `;

            }


            /*
            EDIT
            */

            if (
                status !== "completed" &&
                status !== "cancelled"
            ) {

                actions += `
                    <button
                        type="button"
                        class="btn light"
                        onclick="editMeeting(${id})"
                    >
                        Edit
                    </button>
                `;

            }


            /*
            START
            */

            if (
                status === "approved" ||
                status === "scheduled" ||
                status === "pending"
            ) {

                actions += `
                    <button
                        type="button"
                        class="btn success"
                        onclick="markMeetingOngoing(${id})"
                    >
                        Start
                    </button>
                `;

            }


            /*
            END
            */

            if (
                status === "ongoing"
            ) {

                actions += `
                    <button
                        type="button"
                        class="btn danger"
                        onclick="completeMeeting(${id})"
                    >
                        End
                    </button>
                `;

            }


            /*
            CANCEL
            */

            if (
                status !== "completed" &&
                status !== "cancelled" &&
                status !== "ongoing"
            ) {

                actions += `
                    <button
                        type="button"
                        class="btn danger"
                        onclick="cancelMeeting(${id})"
                    >
                        Cancel
                    </button>
                `;

            }


            row.innerHTML = `

                <td>
                    ${escapeHtml(
                        meeting.id
                    )}
                </td>

                <td>

                    <strong>
                        ${escapeHtml(
                            meeting.title ||
                            "Untitled Meeting"
                        )}
                    </strong>

                    ${
                        meeting.description
                            ? `
                                <div class="muted">
                                    ${escapeHtml(
                                        truncateText(
                                            meeting.description,
                                            100
                                        )
                                    )}
                                </div>
                              `
                            : ""
                    }

                </td>

                <td>
                    ${escapeHtml(host)}
                </td>

                <td>
                    ${escapeHtml(type)}
                </td>

                <td>

                    ${escapeHtml(
                        formatDate(start)
                    )}

                    ${
                        end
                            ? `
                                <br>
                                <small>
                                    to
                                    ${escapeHtml(
                                        formatDate(end)
                                    )}
                                </small>
                              `
                            : ""
                    }

                </td>

                <td>

                    ${
                        room
                            ? `
                                <code>
                                    ${escapeHtml(room)}
                                </code>
                              `
                            : "-"
                    }

                </td>

                <td>
                    ${statusBadge(status)}
                </td>

                <td>

                    <div
                        style="
                            display:flex;
                            gap:5px;
                            flex-wrap:wrap;
                        "
                    >
                        ${actions}
                    </div>

                </td>

            `;


            table.appendChild(
                row
            );

        }
    );
    window.CAPSUListFilters?.register("meetings", meetings);

}


window.renderMeetings =
    renderMeetings;


/*
=========================================================
VIEW MEETING
=========================================================
*/

function viewMeeting(
    meetingId
) {

    const meeting =
        adminMeetings.find(
            item =>
                Number(item.id) ===
                Number(meetingId)
        );


    if (!meeting) {

        showToast(
            "Meeting information is unavailable.",
            "error"
        );

        return;

    }


    setText(
        "viewMeetingTitle",
        meeting.title ||
        "Meeting"
    );


    setText(
        "viewMeetingDescription",
        meeting.description ||
        "-"
    );


    setText(
        "viewMeetingHost",
        meeting.host ||
        meeting.host_name ||
        meeting.host_username ||
        "-"
    );


    setText(
        "viewMeetingType",
        meeting.meeting_type ||
        meeting.type ||
        "-"
    );


    setText(
        "viewMeetingStatus",
        meeting.status ||
        "-"
    );


    setText(
        "viewMeetingRoom",
        meeting.room_id ||
        meeting.room_code ||
        meeting.code ||
        "-"
    );


    setText(
        "viewMeetingStart",
        formatDate(
            meeting.start_time ||
            meeting.scheduled_at
        )
    );


    setText(
        "viewMeetingEnd",
        formatDate(
            meeting.end_time
        )
    );


    const modal =
        $("viewMeetingModal");


    if (modal) {

        modal.classList.add(
            "active"
        );

    }

}


window.viewMeeting =
    viewMeeting;


function closeViewMeetingModal() {

    const modal =
        $("viewMeetingModal");


    if (modal) {

        modal.classList.remove(
            "active"
        );

    }

}


window.closeViewMeetingModal =
    closeViewMeetingModal;


/*
=========================================================
JOIN MEETING
=========================================================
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
        `/meeting/${encodeURIComponent(roomId)}`;

}


window.joinMeeting =
    joinMeeting;


/*
=========================================================
START MEETING
=========================================================
*/

async function markMeetingOngoing(
    meetingId
) {

    if (!meetingId) {

        showToast(
            "Invalid meeting ID.",
            "error"
        );

        return;

    }


    if (
        !window.confirm(
            "Start this meeting now?"
        )
    ) {

        return;

    }


    try {

        const response =
            await meetingApi(
                `/meetings/${meetingId}/status`,
                {
                    method:
                        "PUT",

                    body:
                        JSON.stringify({
                            status:
                                "ongoing"
                        })
                }
            );


        console.log(
            "Meeting started:",
            response
        );


        showToast(
            response.message ||
            "Meeting started successfully."
        );


        await refreshMeetingData();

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


window.markMeetingOngoing =
    markMeetingOngoing;


/*
=========================================================
END MEETING
=========================================================
*/

async function completeMeeting(
    meetingId
) {

    if (!meetingId) {

        showToast(
            "Invalid meeting ID.",
            "error"
        );

        return;

    }


    if (
        !window.confirm(
            "Are you sure you want to end this meeting?\n\nAll participants should leave the meeting."
        )
    ) {

        return;

    }


    try {

        console.log(
            "Ending meeting:",
            meetingId
        );


        let response;


        /*
        PRIMARY
        */

        try {

            response =
                await meetingApi(
                    `/meetings/${meetingId}/status`,
                    {
                        method:
                            "PUT",

                        body:
                            JSON.stringify({
                                status:
                                    "completed"
                            })
                    }
                );

        } catch (statusError) {

            console.warn(
                "Status endpoint failed. Trying /end:",
                statusError
            );


            /*
            FALLBACK
            */

            response =
                await meetingApi(
                    `/meetings/${meetingId}/end`,
                    {
                        method:
                            "POST"
                    }
                );

        }


        console.log(
            "Meeting ended:",
            response
        );


        showToast(
            response.message ||
            "Meeting ended successfully."
        );


        await refreshMeetingData();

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
=========================================================
CANCEL MEETING
=========================================================
*/

async function cancelMeeting(
    meetingId
) {

    if (
        !meetingId
    ) {

        showToast(
            "Invalid meeting ID.",
            "error"
        );

        return;

    }


    if (
        !window.confirm(
            "Cancel this meeting?"
        )
    ) {

        return;

    }


    try {

        const response =
            await meetingApi(
                `/meetings/${meetingId}/cancel`,
                {
                    method:
                        "PUT"
                }
            );


        showToast(
            response.message ||
            "Meeting cancelled successfully."
        );


        await refreshMeetingData();

    } catch (error) {

        console.error(
            "Cancel meeting error:",
            error
        );


        showToast(
            error.message ||
            "Unable to cancel meeting.",
            "error"
        );

    }

}


window.cancelMeeting =
    cancelMeeting;


/*
=========================================================
EDIT MEETING
=========================================================
*/

function editMeeting(
    meetingId
) {

    const meeting =
        adminMeetings.find(
            item =>
                Number(item.id) ===
                Number(meetingId)
        );


    if (!meeting) {

        showToast(
            "Meeting not found.",
            "error"
        );

        return;

    }


    setValue(
        "editMeetingId",
        meeting.id
    );


    setValue(
        "editMeetingTitle",
        meeting.title ||
        ""
    );


    setValue(
        "editMeetingDescription",
        meeting.description ||
        ""
    );


    setValue(
        "editMeetingType",
        meeting.meeting_type ||
        meeting.type ||
        "other"
    );


    setValue(
        "editMeetingStatus",
        meeting.status ||
        "pending"
    );


    setValue(
        "editMeetingRoom",
        meeting.room_id ||
        meeting.room_code ||
        meeting.code ||
        ""
    );


    setDateTimeInput(
        "editMeetingStart",
        meeting.start_time ||
        meeting.scheduled_at
    );


    setDateTimeInput(
        "editMeetingEnd",
        meeting.end_time
    );


    const modal =
        $("editMeetingModal");


    if (modal) {

        modal.classList.add(
            "active"
        );

    }

}


window.editMeeting =
    editMeeting;


/*
=========================================================
DATETIME INPUT
=========================================================
*/

function setDateTimeInput(
    id,
    value
) {

    const element =
        $(id);


    if (
        !element ||
        !value
    ) {

        return;

    }


    const date =
        new Date(value);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return;

    }


    const local =
        new Date(
            date.getTime() -
            date.getTimezoneOffset() *
            60000
        )
            .toISOString()
            .slice(
                0,
                16
            );


    element.value =
        local;

}


window.setDateTimeInput =
    setDateTimeInput;


/*
=========================================================
CLOSE EDIT
=========================================================
*/

function closeEditMeetingModal() {

    const modal =
        $("editMeetingModal");


    if (modal) {

        modal.classList.remove(
            "active"
        );

    }

}


window.closeEditMeetingModal =
    closeEditMeetingModal;


/*
=========================================================
SAVE MEETING EDIT
=========================================================
*/

async function saveMeetingEdit() {

    const id =
        getValue(
            "editMeetingId"
        );


    if (!id) {

        showToast(
            "Meeting ID is missing.",
            "error"
        );

        return;

    }


    const payload = {

        title:
            getValue(
                "editMeetingTitle"
            ),

        description:
            getValue(
                "editMeetingDescription"
            ),

        meeting_type:
            getValue(
                "editMeetingType"
            ),

        status:
            getValue(
                "editMeetingStatus"
            ),

        room_id:
            getValue(
                "editMeetingRoom"
            ),

        start_time:
            getValue(
                "editMeetingStart"
            ),

        end_time:
            getValue(
                "editMeetingEnd"
            )

    };


    try {

        const response =
            await meetingApi(
                `/meetings/${id}`,
                {
                    method:
                        "PUT",

                    body:
                        JSON.stringify(
                            payload
                        )
                }
            );


        showToast(
            response.message ||
            "Meeting updated successfully."
        );


        closeEditMeetingModal();


        await refreshMeetingData();

    } catch (error) {

        console.error(
            "Edit meeting error:",
            error
        );


        showToast(
            error.message ||
            "Unable to update meeting.",
            "error"
        );

    }

}


window.saveMeetingEdit =
    saveMeetingEdit;


/*
=========================================================
MEETING HISTORY
=========================================================
*/

async function loadMeetingHistory() {

    const table =
        $("meetingHistoryTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            6,
            "Loading meeting history..."
        );


    try {

        const response =
            await meetingApi(
                "/meetings?status=completed"
            );


        const meetings =
            response.meetings ||
            response.data ||
            [];


        const sortOrder = $("meetingHistorySort")?.value || "newest";
        meetings.sort((a, b) => {
            if (sortOrder === "title") return String(a.title || "").localeCompare(String(b.title || ""));
            const dateA = new Date(a.start_time || a.scheduled_at || a.created_at || 0).getTime();
            const dateB = new Date(b.start_time || b.scheduled_at || b.created_at || 0).getTime();
            return sortOrder === "oldest" ? dateA - dateB : dateB - dateA;
        });

        table.innerHTML =
            "";


        if (!meetings.length) {

            table.innerHTML =
                emptyRow(
                    6,
                    "No completed meetings."
                );

            return;

        }


        meetings.forEach(
            meeting => {

                const row =
                    document.createElement(
                        "tr"
                    );


                row.innerHTML = `

                    <td>
                        ${escapeHtml(
                            meeting.id
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            meeting.title ||
                            "-"
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            meeting.host ||
                            meeting.host_name ||
                            "-"
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            meeting.meeting_type ||
                            "-"
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            formatDate(
                                meeting.start_time ||
                                meeting.scheduled_at
                            )
                        )}
                    </td>

                    <td>
                        ${statusBadge(
                            meeting.status ||
                            "completed"
                        )}
                    </td>

                `;


                table.appendChild(
                    row
                );

            }
        );

    } catch (error) {

        console.error(
            "Meeting history error:",
            error
        );


        table.innerHTML =
            emptyRow(
                6,
                error.message
            );

    }

}


window.loadMeetingHistory =
    loadMeetingHistory;


/*
=========================================================
ONGOING MEETINGS
=========================================================
*/

async function loadOngoingMeetings() {

    const container =
        $("ongoingMeetings");


    if (!container) {

        return;

    }


    container.innerHTML = `
        <div class="panel">
            Loading ongoing meetings...
        </div>
    `;


    try {

        const response =
            await meetingApi(
                "/meetings?status=ongoing"
            );


        const meetings =
            response.meetings ||
            response.data ||
            [];


        if (!meetings.length) {

            container.innerHTML = `
                <div class="panel">

                    <strong>
                        No ongoing meetings
                    </strong>

                    <p class="muted">
                        There are currently no active meetings.
                    </p>

                </div>
            `;

            return;

        }


        container.innerHTML =
            meetings
                .map(
                    meeting => {

                        const room =
                            meeting.room_id ||
                            meeting.room_code ||
                            meeting.code ||
                            "";


                        return `
                            <div
                                class="panel meeting-monitor"
                            >

                                <div
                                    style="
                                        display:flex;
                                        justify-content:space-between;
                                        gap:20px;
                                        align-items:flex-start;
                                    "
                                >

                                    <div>

                                        <strong>
                                            ${escapeHtml(
                                                meeting.title ||
                                                "Meeting"
                                            )}
                                        </strong>

                                        <p>
                                            Host:
                                            ${escapeHtml(
                                                meeting.host ||
                                                meeting.host_name ||
                                                "-"
                                            )}
                                        </p>

                                        <p>
                                            Room:
                                            ${escapeHtml(
                                                room ||
                                                "-"
                                            )}
                                        </p>

                                        <p>
                                            Started:
                                            ${escapeHtml(
                                                formatDate(
                                                    meeting.start_time ||
                                                    meeting.scheduled_at
                                                )
                                            )}
                                        </p>

                                    </div>


                                    <div
                                        style="
                                            display:flex;
                                            gap:8px;
                                            align-items:center;
                                            flex-wrap:wrap;
                                        "
                                    >

                                        <span
                                            class="status ongoing"
                                        >
                                            ONGOING
                                        </span>


                                        ${
                                            room && meeting.can_join === true
                                                ? `
                                                    <button
                                                        type="button"
                                                        class="btn primary"
                                                        data-meeting-join-id="${Number(meeting.id) || 0}"
                                                        onclick="joinMeeting('${escapeHtml(room)}')"
                                                    >
                                                        Open
                                                    </button>
                                                  `
                                                : ""
                                        }


                                        <button
                                            type="button"
                                            class="btn danger"
                                            onclick="completeMeeting(${Number(meeting.id)})"
                                        >
                                            End Meeting
                                        </button>

                                    </div>

                                </div>

                            </div>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Ongoing meetings error:",
            error
        );


        container.innerHTML = `
            <div class="panel">

                <strong>
                    Unable to load ongoing meetings
                </strong>

                <p>
                    ${escapeHtml(
                        error.message
                    )}
                </p>

            </div>
        `;

    }

}


window.loadOngoingMeetings =
    loadOngoingMeetings;


/*
=========================================================
DASHBOARD MEETINGS
=========================================================
*/

async function loadDashboardMeetings() {

    const container =
        $("dashboardMeetings");


    if (!container) {

        return;

    }


    try {

        const response =
            await meetingApi(
                "/meetings"
            );


        const meetings =
            response.meetings ||
            response.data ||
            [];


        if (!meetings.length) {

            container.innerHTML = `
                <div class="panel">

                    <strong>
                        No meetings
                    </strong>

                    <p class="muted">
                        No meetings are currently available.
                    </p>

                </div>
            `;

            return;

        }


        container.innerHTML =
            meetings
                .slice(
                    0,
                    5
                )
                .map(
                    meeting => {

                        const room =
                            meeting.room_id ||
                            meeting.room_code ||
                            meeting.code ||
                            "";


                        return `
                            <div class="panel">

                                <strong>
                                    ${escapeHtml(
                                        meeting.title ||
                                        "Meeting"
                                    )}
                                </strong>

                                <p>
                                    ${escapeHtml(
                                        meeting.host ||
                                        meeting.host_name ||
                                        "-"
                                    )}
                                </p>

                                <p>
                                    ${escapeHtml(
                                        formatDate(
                                            meeting.start_time ||
                                            meeting.scheduled_at
                                        )
                                    )}
                                </p>

                                <div
                                    style="
                                        display:flex;
                                        gap:7px;
                                        flex-wrap:wrap;
                                    "
                                >

                                    ${statusBadge(
                                        meeting.status ||
                                        "pending"
                                    )}

                                    ${
                                        room && meeting.can_join === true
                                            ? `
                                                <button
                                                    type="button"
                                                    class="btn primary"
                                                    data-meeting-join-id="${Number(meeting.id) || 0}"
                                                    onclick="joinMeeting('${escapeHtml(room)}')"
                                                >
                                                    Join
                                                </button>
                                              `
                                            : ""
                                    }

                                </div>

                            </div>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Dashboard meetings error:",
            error
        );


        container.innerHTML = `
            <div class="panel">

                <strong>
                    Unable to load meetings.
                </strong>

                <p>
                    ${escapeHtml(
                        error.message
                    )}
                </p>

            </div>
        `;

    }

}


window.loadDashboardMeetings =
    loadDashboardMeetings;


/*
=========================================================
REFRESH MEETING DATA
=========================================================
*/

async function refreshMeetingData() {

    console.log(
        "Refreshing meeting data..."
    );


    const results =
        await Promise.allSettled([

            loadMeetings(),

            loadMeetingHistory(),

            loadOngoingMeetings(),

            loadDashboardMeetings()

        ]);


    const failed =
        results.filter(
            result =>
                result.status ===
                "rejected"
        );


    if (failed.length) {

        console.warn(
            "Some meeting requests failed:",
            failed
        );


        showToast(
            "Some meeting data could not be loaded.",
            "error"
        );

    }

}


window.refreshMeetingData =
    refreshMeetingData;


/*
=========================================================
MEETING EVENTS
=========================================================
*/

function setupMeetingEvents() {

    const search =
        $("meetingSearch");


    if (search) {

        let timer;


        search.addEventListener(
            "input",
            () => {

                clearTimeout(
                    timer
                );


                timer =
                    setTimeout(
                        () => {

                            loadMeetings();

                        },
                        300
                    );

            }
        );

    }


    const status =
        $("meetingStatus");


    if (status) {

        status.addEventListener(
            "change",
            () => {

                loadMeetings();

            }
        );

    }


    const type =
        $("meetingType");


    if (type) {

        type.addEventListener(
            "change",
            () => {

                loadMeetings();

            }
        );

    }

}


window.setupMeetingEvents =
    setupMeetingEvents;


/*
=========================================================
SETTINGS
=========================================================
*/

const DEFAULT_SETTINGS = {

    school_name:
        "Capiz State University",

    school_short_name:
        "CAPSU",

    campus:
        "Main Campus",

    registration_enabled:
        true,

    email_verification:
        true,

    meeting_approval:
        true,

    video_limit:
        2,

    admin_security:
        true

};


function getLocalSettings() {

    try {

        return {
            ...DEFAULT_SETTINGS,

            ...JSON.parse(
                localStorage.getItem(
                    "capsuAdminSettings"
                ) ||
                "{}"
            )
        };

    } catch {

        return {
            ...DEFAULT_SETTINGS
        };

    }

}


function saveLocalSettings(
    settings
) {

    localStorage.setItem(
        "capsuAdminSettings",
        JSON.stringify(
            settings
        )
    );

}


function setChecked(
    id,
    value
) {

    const element =
        $(id);


    if (!element) {

        return;

    }


    element.checked =
        Boolean(value);

}


function getChecked(
    id
) {

    const element =
        $(id);


    return Boolean(
        element?.checked
    );

}


window.getLocalSettings =
    getLocalSettings;



/* =====================================================
   COURSE CATALOG MANAGEMENT
===================================================== */
let adminCourses = [];

function resetCourseEditor() {
    $("courseOriginalCode").value = "";
    $("courseCode").value = "";
    $("courseName").value = "";
    $("saveCourseButton").textContent = "Add Course";
    $("cancelCourseEdit").hidden = true;
}

async function loadCourseCatalog() {
    const table = $("coursesTable");
    if (!table) return;
    table.innerHTML = '<tr><td colspan="4">Loading courses…</td></tr>';
    try {
        const response = await api("/courses");
        adminCourses = response.courses || [];
        if (!adminCourses.length) {
            table.innerHTML = '<tr><td colspan="4">No courses configured.</td></tr>';
            return;
        }
        table.replaceChildren();
        adminCourses.forEach(course => {
            const row = document.createElement("tr");
            const code = document.createElement("td"); code.textContent = course.code;
            const name = document.createElement("td"); name.textContent = course.name;
            const status = document.createElement("td"); status.textContent = course.active === false ? "Inactive" : "Active";
            const actions = document.createElement("td");
            const edit = document.createElement("button");
            edit.type = "button"; edit.className = "btn"; edit.textContent = "Edit";
            edit.addEventListener("click", () => {
                $("courseOriginalCode").value = course.code;
                $("courseCode").value = course.code;
                $("courseName").value = course.name;
                $("saveCourseButton").textContent = "Save Changes";
                $("cancelCourseEdit").hidden = false;
                $("courseCode").focus();
            });
            const remove = document.createElement("button");
            remove.type = "button"; remove.className = "btn"; remove.style.marginLeft = "6px";
            remove.textContent = course.active === false ? "Removed" : "Remove";
            remove.disabled = course.active === false;
            remove.addEventListener("click", async () => {
                if (!confirm(`Remove ${course.code} from new meeting options?`)) return;
                try {
                    const result = await api(`/courses/${encodeURIComponent(course.code)}`, { method: "DELETE" });
                    showAdminNotice(result.message || "Course removed.", "success");
                    await loadCourseCatalog();
                } catch (error) { showAdminNotice(error.message || "Unable to remove course.", "error"); }
            });
            actions.append(edit, remove);
            row.append(code, name, status, actions);
            table.appendChild(row);
        });
    } catch (error) {
        table.innerHTML = '<tr><td colspan="4">Unable to load courses. Check admin access and API deployment.</td></tr>';
        showAdminNotice(error.message || "Unable to load courses.", "error");
    }
}

function showAdminNotice(message, type = "info") {
    // Reuse the existing admin toast if present; otherwise use an accessible alert.
    if (typeof showToast === "function") return showToast(message, type);
    let notice = $("courseManagementNotice");
    if (!notice) {
        notice = document.createElement("div");
        notice.id = "courseManagementNotice";
        notice.setAttribute("role", "status");
        notice.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:99999;max-width:420px;padding:14px 18px;border-radius:10px;color:#fff;background:#245b8f;box-shadow:0 8px 28px #0005";
        document.body.appendChild(notice);
    }
    notice.style.background = type === "error" ? "#b42318" : type === "success" ? "#18794e" : "#245b8f";
    notice.textContent = message;
    notice.hidden = false;
    window.setTimeout(() => { if (notice) notice.hidden = true; }, 5000);
}

function setupCourseManagement() {
    $("courseEditorForm")?.addEventListener("submit", async event => {
        event.preventDefault();
        const originalCode = $("courseOriginalCode").value.trim();
        const code = $("courseCode").value.trim().toUpperCase();
        const name = $("courseName").value.trim();
        if (!code || !name) {
            showAdminNotice("Enter both a course code and full course name.", "error");
            return;
        }
        const button = $("saveCourseButton");
        button.disabled = true;
        try {
            const endpoint = originalCode ? `/courses/${encodeURIComponent(originalCode)}` : "/courses";
            const response = await api(endpoint, {
                method: originalCode ? "PUT" : "POST",
                body: JSON.stringify({ code, name })
            });
            showAdminNotice(response.message || "Course saved.", "success");
            resetCourseEditor();
            await loadCourseCatalog();
        } catch (error) {
            showAdminNotice(error.message || "Unable to save course.", "error");
        } finally {
            button.disabled = false;
        }
    });
    $("cancelCourseEdit")?.addEventListener("click", resetCourseEditor);
    $("reloadCoursesButton")?.addEventListener("click", loadCourseCatalog);
}

/*
=========================================================
STUDENTS
=========================================================
*/

async function loadStudents() {

    const table =
        $("studentsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            7,
            "Loading students..."
        );


    try {

        const params =
            new URLSearchParams();


        params.set(
            "role",
            "student"
        );


        const search =
            getValue(
                "studentSearch"
            );


        const status =
            getValue(
                "studentStatus"
            );


        if (search) {

            params.set(
                "search",
                search
            );

        }


        if (status) {

            params.set(
                "status",
                status
            );

        }


        const response =
            await api(
                `/users?${params.toString()}`
            );


        const users =
            response.users ||
            response.data ||
            [];


        if (!users.length) {

            table.innerHTML =
                emptyRow(
                    7,
                    "No students found."
                );

            return;

        }


        table.innerHTML =
            users
                .map(
                    user => {

                        const id =
                            Number(
                                user.id
                            );


                        return `
                            <tr>

                                <td>
                                    ${escapeHtml(
                                        user.student_id ||
                                        user.id ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    <strong>
                                        ${escapeHtml(
                                            getFullName(user)
                                        )}
                                    </strong>
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.course ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.year_level ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.section ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${statusBadge(
                                        user.account_status
                                    )}
                                </td>

                                <td>

                                    <button
                                        type="button"
                                        class="btn light"
                                        onclick="editUser(${id})"
                                    >
                                        Edit
                                    </button>

                                    ${
                                        String(
                                            user.account_status
                                        ).toLowerCase() ===
                                        "active"

                                            ? `
                                                <button
                                                    type="button"
                                                    class="btn danger"
                                                    onclick="suspendUser(${id})"
                                                >
                                                    Suspend
                                                </button>
                                              `

                                            : `
                                                <button
                                                    type="button"
                                                    class="btn success"
                                                    onclick="changeStatus(${id}, 'active')"
                                                >
                                                    Activate
                                                </button>
                                              `
                                    }

                                </td>

                            </tr>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Students error:",
            error
        );


        table.innerHTML =
            emptyRow(
                7,
                error.message
            );


        showInlineError(
            "studentsError",
            error
        );

    }

}


window.loadStudents =
    loadStudents;


/*
=========================================================
FACULTY
=========================================================
*/

async function loadFaculty() {

    const table =
        $("facultyTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            6,
            "Loading faculty..."
        );


    try {

        const params =
            new URLSearchParams();


        params.set(
            "role",
            "faculty"
        );


        const search =
            getValue(
                "facultySearch"
            );


        const status =
            getValue(
                "facultyStatus"
            );


        if (search) {

            params.set(
                "search",
                search
            );

        }


        if (status) {

            params.set(
                "status",
                status
            );

        }


        const response =
            await api(
                `/users?${params.toString()}`
            );


        const users =
            response.users ||
            response.data ||
            [];


        if (!users.length) {

            table.innerHTML =
                emptyRow(
                    6,
                    "No faculty found."
                );

            return;

        }


        table.innerHTML =
            users
                .map(
                    user => {

                        const id =
                            Number(
                                user.id
                            );


                        return `
                            <tr>

                                <td>
                                    ${escapeHtml(
                                        user.faculty_id ||
                                        user.employee_id ||
                                        user.id ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    <strong>
                                        ${escapeHtml(
                                            getFullName(user)
                                        )}
                                    </strong>
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.department ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.email ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${statusBadge(
                                        user.account_status
                                    )}
                                </td>

                                <td>

                                    <button
                                        type="button"
                                        class="btn light"
                                        onclick="editUser(${id})"
                                    >
                                        Edit
                                    </button>

                                    ${
                                        String(
                                            user.account_status
                                        ).toLowerCase() ===
                                        "active"

                                            ? `
                                                <button
                                                    type="button"
                                                    class="btn danger"
                                                    onclick="suspendUser(${id})"
                                                >
                                                    Suspend
                                                </button>
                                              `

                                            : `
                                                <button
                                                    type="button"
                                                    class="btn success"
                                                    onclick="changeStatus(${id}, 'active')"
                                                >
                                                    Activate
                                                </button>
                                              `
                                    }

                                </td>

                            </tr>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Faculty error:",
            error
        );


        table.innerHTML =
            emptyRow(
                6,
                error.message
            );


        showInlineError(
            "facultyError",
            error
        );

    }

}


window.loadFaculty =
    loadFaculty;


/*
=========================================================
CREATE USER
=========================================================
*/

function openCreateUser(
    role = "student"
) {

    const modal =
        $("userModal");


    if (!modal) {

        showToast(
            "User modal not found.",
            "error"
        );

        return;

    }


    setValue(
        "newUserId",
        ""
    );

    setValue(
        "newUsername",
        ""
    );

    setValue(
        "newEmail",
        ""
    );

    setValue(
        "newPassword",
        ""
    );

    setValue(
        "newFirstName",
        ""
    );

    setValue(
        "newLastName",
        ""
    );

    setValue(
        "newRole",
        role
    );

    setValue(
        "newCampus",
        "Main Campus"
    );

    setValue(
        "newDepartment",
        ""
    );

    setValue(
        "newCourse",
        ""
    );

    setValue(
        "newYear",
        ""
    );

    setValue(
        "newSection",
        ""
    );

    setValue(
        "newStudentId",
        ""
    );


    const title =
        $("userModalTitle");


    if (title) {

        title.textContent =
            role === "faculty"
                ? "Create Faculty Account"
                : "Create Student Account";

    }


    const button =
        $("createUserButton");


    if (button) {

        button.textContent =
            "Create Account";

    }


    modal.classList.add(
        "active"
    );

}


window.openCreateUser =
    openCreateUser;


/*
=========================================================
CREATE USER
=========================================================
*/

async function createUser() {

    const payload = {

        username:
            getValue(
                "newUsername"
            ),

        email:
            getValue(
                "newEmail"
            ),

        password:
            getValue(
                "newPassword"
            ),

        first_name:
            getValue(
                "newFirstName"
            ),

        last_name:
            getValue(
                "newLastName"
            ),

        role:
            getValue(
                "newRole"
            ),

        campus:
            getValue(
                "newCampus"
            ),

        department:
            getValue(
                "newDepartment"
            ),

        course:
            getValue(
                "newCourse"
            ),

        year_level:
            getValue(
                "newYear"
            ),

        section:
            getValue(
                "newSection"
            ),

        student_id:
            getValue(
                "newStudentId"
            )

    };


    if (!payload.username) {

        showToast(
            "Username is required.",
            "error"
        );

        return;

    }


    if (!payload.email) {

        showToast(
            "Email is required.",
            "error"
        );

        return;

    }


    if (!payload.first_name) {

        showToast(
            "First name is required.",
            "error"
        );

        return;

    }


    if (!payload.last_name) {

        showToast(
            "Last name is required.",
            "error"
        );

        return;

    }


    if (!payload.password) {

        showToast(
            "Password is required.",
            "error"
        );

        return;

    }


    try {

        const response =
            await api(
                "/users",
                {
                    method:
                        "POST",

                    body:
                        JSON.stringify(
                            payload
                        )
                }
            );


        showToast(
            response.message ||
            "Account created successfully."
        );


        closeUserModal();


        await refreshAllUserLists();

    } catch (error) {

        console.error(
            "Create user error:",
            error
        );


        showToast(
            error.message ||
            "Unable to create account.",
            "error"
        );

    }

}


window.createUser =
    createUser;


/*
=========================================================
CLOSE USER MODAL
=========================================================
*/

function closeUserModal() {

    const modal =
        $("userModal");


    if (modal) {

        modal.classList.remove(
            "active"
        );

    }

}


window.closeUserModal =
    closeUserModal;


/*
=========================================================
ANNOUNCEMENTS
=========================================================
*/

async function loadAnnouncements() {

    const table =
        $("announcementsTable");


    const container =
        $("announcementsList");


    try {

        const response =
            await api(
                "/announcements"
            );


        const announcements =
            response.announcements ||
            response.data ||
            [];


        if (table) {

            if (!announcements.length) {

                table.innerHTML =
                    emptyRow(
                        6,
                        "No announcements found."
                    );

            } else {

                table.innerHTML =
                    announcements
                        .map(
                            announcement => `
                                <tr data-announcement-id="${Number(announcement.id)}">

                                    <td>
                                        ${escapeHtml(
                                            announcement.id
                                        )}
                                    </td>

                                    <td>
                                        ${escapeHtml(
                                            announcement.title ||
                                            "-"
                                        )}
                                    </td>

                                    <td>
                                        ${escapeHtml(
                                            truncateText(
                                                announcement.content ||
                                                "",
                                                100
                                            )
                                        )}
                                    </td>

                                    <td>
                                        ${escapeHtml(
                                            announcement.author ||
                                            "CAPSU"
                                        )}
                                    </td>

                                    <td>
                                        ${escapeHtml(
                                            formatDate(
                                                announcement.created_at
                                            )
                                        )}
                                    </td>

                                    <td>

                                        <button
                                            type="button"
                                            class="btn light"
                                            onclick="viewAnnouncement(${Number(announcement.id)})"
                                        >
                                            View
                                        </button>
                                        <button type="button" class="btn light" onclick="editAdminAnnouncement(${Number(announcement.id)})">Edit</button>
                                        <button type="button" class="btn light" onclick="viewAdminAnnouncementEmailStatus(${Number(announcement.id)})">Email status</button>

                                    </td>

                                </tr>
                            `
                        )
                        .join("");

            }

        }


        if (container) {

            container.innerHTML =
                announcements
                    .map(
                        announcement => `
                            <article class="panel">

                                <h3>
                                    ${escapeHtml(
                                        announcement.title ||
                                        "Announcement"
                                    )}
                                </h3>

                                <div class="capsu-announcement-rich">
                                    ${window.CAPSUAnnouncementFormat.render(announcement.content || "")}
                                </div>

                                <small>
                                    ${escapeHtml(
                                        formatDate(
                                            announcement.created_at
                                        )
                                    )}
                                </small>

                            </article>
                        `
                    )
                    .join("");

        }

        window.CAPSUListFilters?.register("announcements", announcements);

    } catch (error) {

        console.error(
            "Announcements error:",
            error
        );


        if (table) {

            table.innerHTML =
                emptyRow(
                    6,
                    error.message
                );

        }


        showInlineError(
            "announcementsError",
            error
        );

    }

}


window.loadAnnouncements =
    loadAnnouncements;


/*
=========================================================
SETTINGS
=========================================================
*/

async function loadSettings() {

    const settings =
        getLocalSettings();


    setValue(
        "settingSchoolName",
        settings.school_name
    );


    setValue(
        "settingSchoolShortName",
        settings.school_short_name
    );


    setValue(
        "settingCampus",
        settings.campus
    );


    setChecked(
        "settingRegistration",
        settings.registration_enabled
    );


    setChecked(
        "settingEmailVerification",
        settings.email_verification
    );


    setChecked(
        "settingMeetingApproval",
        settings.meeting_approval
    );


    setValue(
        "settingVideoLimit",
        settings.video_limit
    );


    setChecked(
        "settingAdminSecurity",
        settings.admin_security
    );


    try {

        const response =
            await api(
                "/admin/settings"
            );


        const serverSettings =
            response.settings ||
            response.data;


        if (
            serverSettings
        ) {

            const merged = {

                ...settings,

                ...serverSettings

            };


            saveLocalSettings(
                merged
            );


            setValue(
                "settingSchoolName",
                merged.school_name
            );


            setValue(
                "settingSchoolShortName",
                merged.school_short_name
            );


            setValue(
                "settingCampus",
                merged.campus
            );


            setChecked(
                "settingRegistration",
                merged.registration_enabled
            );


            setChecked(
                "settingEmailVerification",
                merged.email_verification
            );


            setChecked(
                "settingMeetingApproval",
                merged.meeting_approval
            );


            setValue(
                "settingVideoLimit",
                merged.video_limit
            );


            setChecked(
                "settingAdminSecurity",
                merged.admin_security
            );

        }

    } catch (error) {

        console.warn(
            "Server settings unavailable; using local settings.",
            error.message
        );

    }

}


window.loadSettings =
    loadSettings;


/*
=========================================================
SAVE SCHOOL SETTINGS
=========================================================
*/

async function saveSchoolSettings() {

    const settings =
        getLocalSettings();


    settings.school_name =
        getValue(
            "settingSchoolName"
        );


    settings.school_short_name =
        getValue(
            "settingSchoolShortName"
        );


    settings.campus =
        getValue(
            "settingCampus"
        );


    saveLocalSettings(
        settings
    );


    try {

        await api(
            "/admin/settings/school",
            {
                method:
                    "PUT",

                body:
                    JSON.stringify({

                        school_name:
                            settings.school_name,

                        school_short_name:
                            settings.school_short_name,

                        campus:
                            settings.campus

                    })
            }
        );

    } catch (error) {

        console.warn(
            "School settings API unavailable; saved locally.",
            error.message
        );

    }


    showToast(
        "School settings saved."
    );

}


window.saveSchoolSettings =
    saveSchoolSettings;


/*
=========================================================
SAVE REGISTRATION SETTINGS
=========================================================
*/

async function saveRegistrationSettings() {

    const settings =
        getLocalSettings();


    settings.registration_enabled =
        getChecked(
            "settingRegistration"
        );


    settings.email_verification =
        getChecked(
            "settingEmailVerification"
        );


    saveLocalSettings(
        settings
    );


    try {

        await api(
            "/admin/settings/registration",
            {
                method:
                    "PUT",

                body:
                    JSON.stringify({

                        registration_enabled:
                            settings.registration_enabled,

                        email_verification:
                            settings.email_verification

                    })
            }
        );

    } catch (error) {

        console.warn(
            "Registration settings API unavailable; using local settings.",
            error.message
        );

    }


    showToast(
        "Registration settings saved."
    );

}


window.saveRegistrationSettings =
    saveRegistrationSettings;


/*
=========================================================
SAVE MEETING SETTINGS
=========================================================
*/

async function saveMeetingSettings() {

    const settings =
        getLocalSettings();


    settings.meeting_approval =
        getChecked(
            "settingMeetingApproval"
        );


    const limit =
        Number(
            getValue(
                "settingVideoLimit"
            )
        );


    settings.video_limit =
        Math.max(
            2,
            Number.isFinite(limit)
                ? limit
                : 2
        );


    saveLocalSettings(
        settings
    );


    try {

        await api(
            "/admin/settings/meetings",
            {
                method:
                    "PUT",

                body:
                    JSON.stringify({

                        meeting_approval:
                            settings.meeting_approval,

                        video_limit:
                            settings.video_limit

                    })
            }
        );

    } catch (error) {

        console.warn(
            "Meeting settings API unavailable; using local settings.",
            error.message
        );

    }


    showToast(
        "Meeting settings saved."
    );

}


window.saveMeetingSettings =
    saveMeetingSettings;


/*
=========================================================
SAVE SECURITY SETTINGS
=========================================================
*/

async function saveSecuritySettings() {

    const settings =
        getLocalSettings();


    settings.admin_security =
        getChecked(
            "settingAdminSecurity"
        );


    saveLocalSettings(
        settings
    );


    try {

        await api(
            "/admin/settings/security",
            {
                method:
                    "PUT",

                body:
                    JSON.stringify({

                        admin_security:
                            settings.admin_security

                    })
            }
        );

    } catch (error) {

        console.warn(
            "Security settings API unavailable; using local settings.",
            error.message
        );

    }


    showToast(
        "Security settings saved."
    );

}


window.saveSecuritySettings =
    saveSecuritySettings;


/*
=========================================================
APPROVALS
=========================================================
*/

async function loadApprovals() {

    const table =
        $("approvalsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            8,
            "Loading approvals..."
        );


    try {

        const response =
            await api(
                "/users?status=pending"
            );


        const users =
            response.users ||
            response.data ||
            [];

        pendingApprovalUsers = users;

        if (!users.length) {

            table.innerHTML =
                emptyRow(
                    7,
                    "No pending approvals."
                );

            return;

        }


        table.innerHTML =
            users
                .map(
                    user => {

                        const id =
                            Number(
                                user.id
                            );


                        return `
                            <tr>

                                <td>
                                    ${escapeHtml(id)}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        getFullName(user)
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.email ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.role ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.department ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${
                                        user.role === "student"
                                            ? `<button type="button" class="btn light id-review-button" onclick="viewStudentIdPhotos(${id})">View ID photos</button>`
                                            : `<button type="button" class="btn light id-review-button" onclick="viewStudentIdPhotos(${id})">View profile photo</button>`
                                    }
                                </td>

                                <td>
                                    ${escapeHtml(
                                        formatDate(
                                            user.created_at
                                        )
                                    )}
                                </td>

                                <td>

                                    <button
                                        type="button"
                                        class="btn success"
                                        onclick="changeStatus(${id}, 'active')"
                                    >
                                        Approve
                                    </button>

                                    <button
                                        type="button"
                                        class="btn danger"
                                        onclick="changeStatus(${id}, 'rejected')"
                                    >
                                        Reject
                                    </button>

                                </td>

                            </tr>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Approvals error:",
            error
        );


        table.innerHTML =
            emptyRow(
                7,
                error.message
            );


        showInlineError(
            "approvalsError",
            error
        );

    }

}



let registrationPhotoObjectUrls = [];
let registrationPhotoGeneration = 0;

async function loadAdminRegistrationImage(endpoint, imageId, missingId, openId, linkId, generation) {
    const image = $(imageId), missing = $(missingId), open = $(openId), link = $(linkId);
    if (!image || !missing || !open || !link) return;
    image.hidden = true; open.hidden = true; link.hidden = true;
    missing.hidden = false; missing.textContent = "Loading protected photo…";
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: { "Authorization": `Bearer ${getToken()}` }, cache: "no-store"
        });
        if (generation !== registrationPhotoGeneration) return;
        if (response.status === 404) throw new Error("Photo not uploaded or unavailable.");
        if (!response.ok) throw new Error("Photo could not be loaded. Please sign in as administrator.");
        const blob = await response.blob();
        if (generation !== registrationPhotoGeneration) return;
        if (!blob.type.startsWith("image/")) throw new Error("Invalid image response.");
        const url = URL.createObjectURL(blob);
        registrationPhotoObjectUrls.push(url);
        image.src = url; image.hidden = false; missing.hidden = true;
        open.href = url; open.hidden = false;
        link.href = url; link.hidden = false;
    } catch (error) {
        if (generation !== registrationPhotoGeneration) return;
        missing.hidden = false; missing.textContent = error.message || "Photo unavailable.";
        image.hidden = true; open.hidden = true; link.hidden = true;
    }
}

let activeAttachmentUserId = null;

function showMissingRegistrationImage(imageId, missingId, openId, linkId, message) {
    const image = $(imageId), missing = $(missingId), open = $(openId), link = $(linkId);
    if (image) image.hidden = true;
    if (open) open.hidden = true;
    if (link) link.hidden = true;
    if (missing) { missing.hidden = false; missing.textContent = message; }
}

async function viewStudentIdPhotos(userId) {
    const user = [...pendingApprovalUsers, ...accountManagementUsers].find(item => Number(item.id) === Number(userId));
    if (!user) { alert("Account details not found. Reload Account Management."); return; }
    const modal = $("studentIdReviewModal");
    if (!modal) return;
    closeStudentIdReview();
    activeAttachmentUserId = Number(user.id);
    const generation = ++registrationPhotoGeneration;
    const studentName = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || `User ${user.id}`;
    $("studentIdReviewStudent").textContent = `${studentName} · ${user.role === "student" ? `Student ID: ${user.student_id || "Not provided"} · ${user.course || ""}` : "Account attachments"}`;
    $("studentIdReviewTitle").textContent = "Registration attachments · MongoDB";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("attachmentReviewStatus").textContent = "Checking saved attachments in MongoDB…";
    for (const kind of ["portrait", "front", "back"]) {
        const control = $(`${kind}UploadControls`);
        if (control) control.hidden = user.role !== "student" && kind !== "portrait";
        const input = $(`${kind}UploadInput`);
        if (input) input.value = "";
    }
    const elements = {
        portrait: ["registrationPortraitImage", "registrationPortraitMissing", "registrationPortraitOpen", "registrationPortraitLink"],
        front: ["studentIdFrontImage", "studentIdFrontMissing", "studentIdFrontOpen", "studentIdFrontLink"],
        back: ["studentIdBackImage", "studentIdBackMissing", "studentIdBackOpen", "studentIdBackLink"]
    };
    try {
        const response = await fetch(`${API_BASE}/users/${user.id}/attachments`, {
            headers: { "Authorization": `Bearer ${getToken()}` }, cache: "no-store"
        });
        if (generation !== registrationPhotoGeneration) return;
        if (!response.ok) throw new Error(response.status === 404 ? "Account not found." : "Unable to check stored attachments. Confirm your admin session and backend deployment.");
        const payload = await response.json();
        if (!payload.success) throw new Error(payload.message || "Unable to check attachments.");
        for (const kind of ["portrait", "front", "back"]) {
            const ids = elements[kind];
            if (kind !== "portrait" && user.role !== "student") {
                showMissingRegistrationImage(...ids, "Not required for this account.");
                continue;
            }
            const attachment = payload.attachments?.[kind];
            if (attachment?.available && attachment.url) {
                loadAdminRegistrationImage(attachment.url.replace(/^\/api/, ""), ...ids, generation);
            } else {
                showMissingRegistrationImage(...ids, "No image saved. Ask the applicant for a copy, then upload it below.");
            }
        }
        $("attachmentReviewStatus").textContent = "Images are served through administrator-only API links. Missing images can be restored below.";
    } catch (error) {
        if (generation !== registrationPhotoGeneration) return;
        for (const ids of Object.values(elements)) showMissingRegistrationImage(...ids, "Attachment status unavailable.");
        $("attachmentReviewStatus").textContent = error.message || "Unable to load attachments.";
    }
}

async function uploadRegistrationAttachment(kind) {
    const userId = activeAttachmentUserId;
    const input = $(`${kind}UploadInput`);
    const button = $(`${kind}UploadButton`);
    const status = $("attachmentReviewStatus");
    if (!userId || !input || !button || !status) return;
    const file = input.files?.[0];
    if (!file) { status.textContent = "Choose an image before clicking Save image."; return; }
    const max = kind === "portrait" ? 5 * 1024 * 1024 : 15 * 1024 * 1024;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > max) {
        status.textContent = `Choose a JPEG, PNG, or WebP image under ${Math.floor(max / 1048576)} MB.`;
        return;
    }
    button.disabled = true;
    status.textContent = "Uploading image securely to MongoDB…";
    try {
        const image = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Unable to read selected file."));
            reader.readAsDataURL(file);
        });
        const response = await fetch(`${API_BASE}/users/${userId}/attachments/${kind}`, {
            method: "POST", headers: { "Authorization": `Bearer ${getToken()}`, "Content-Type": "application/json" },
            body: JSON.stringify({ image })
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.success) throw new Error(payload.message || `Upload failed (${response.status}).`);
        if (activeAttachmentUserId === userId) {
            await viewStudentIdPhotos(userId);
            $("attachmentReviewStatus").textContent = "Image saved in MongoDB. The protected preview is now available.";
        }
    } catch (error) {
        status.textContent = error.message || "Unable to upload image.";
    } finally {
        button.disabled = false;
    }
}
window.uploadRegistrationAttachment = uploadRegistrationAttachment;

function closeStudentIdReview() {
    registrationPhotoGeneration++;
    activeAttachmentUserId = null;
    const modal = $("studentIdReviewModal");
    if (modal) modal.hidden = true;
    document.body.style.overflow = "";
    for (const url of registrationPhotoObjectUrls) URL.revokeObjectURL(url);
    registrationPhotoObjectUrls = [];
    for (const id of ["registrationPortraitImage", "studentIdFrontImage", "studentIdBackImage"]) {
        const image = $(id); if (image) image.removeAttribute("src");
    }
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("studentIdReviewModal")?.hidden) closeStudentIdReview();
});

window.loadApprovals =
    loadApprovals;

async function resetAccountPassword(userId) {
    const id = Number(userId);
    if (!Number.isSafeInteger(id) || id <= 0) return;
    if (!window.confirm("Generate a unique temporary password? Existing login sessions will be invalidated.")) return;
    try {
        const result = await api(`/users/${id}/reset-password`, { method: "POST" });
        if (!result?.temporary_password) throw new Error("No temporary password was returned.");
        const dialog = document.createElement("dialog");
        dialog.className = "capsu-reset-dialog";
        dialog.setAttribute("aria-label", "One-time temporary password");
        const title = document.createElement("h2"); title.textContent = "Temporary password generated";
        const msg = document.createElement("p"); msg.textContent = "Copy this password now and share it privately with the account owner. It will not be shown again. They must change it at next login.";
        const value = document.createElement("input"); value.readOnly = true; value.value = result.temporary_password; value.setAttribute("aria-label", "Temporary password");
        const copy = document.createElement("button"); copy.textContent = "Copy password"; copy.type = "button";
        copy.addEventListener("click", async () => {
            try { await navigator.clipboard.writeText(value.value); copy.textContent = "Copied"; }
            catch (_) { value.focus(); value.select(); copy.textContent = "Select and copy the password"; }
        });
        const close = document.createElement("button"); close.textContent = "Done"; close.type = "button";
        close.addEventListener("click", () => dialog.close());
        dialog.addEventListener("close", () => { value.value = ""; dialog.remove(); });
        dialog.append(title, msg, value, copy, close);
        document.body.appendChild(dialog);
        dialog.showModal();
    } catch (error) { showToast(error.message || "Unable to reset this password.", "error"); }
}
window.resetAccountPassword = resetAccountPassword;


/*
=========================================================
ACCOUNTS
=========================================================
*/

async function loadAccounts() {

    const table =
        $("accountsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            7,
            "Loading accounts..."
        );


    try {

        const search =
            getValue(
                "accountSearch"
            );


        const role =
            getValue(
                "accountRole"
            );


        const status =
            getValue(
                "accountStatus"
            );


        const params =
            new URLSearchParams();


        if (search) {

            params.set(
                "search",
                search
            );

        }


        if (role) {

            params.set(
                "role",
                role
            );

        }


        if (status) {

            params.set(
                "status",
                status
            );

        }


        const query =
            params.toString();


        const response =
            await api(
                `/users${
                    query
                        ? "?" + query
                        : ""
                }`
            );


        const users =
            response.users ||
            response.data ||
            [];
        accountManagementUsers = users;



        if (!users.length) {

            table.innerHTML =
                emptyRow(
                    7,
                    "No accounts found."
                );

            return;

        }


        table.innerHTML =
            users
                .map(
                    user => {

                        const id =
                            Number(
                                user.id
                            );


                        return `
                            <tr>

                                <td>
                                    ${escapeHtml(id)}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        getFullName(user)
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.email ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.role ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.department ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${statusBadge(
                                        user.account_status
                                    )}
                                </td>

                                <td>

                                    <button type="button" class="btn light" onclick="viewAccountAttachments(${id})">View attachments</button>
                                    <button type="button" class="btn light" onclick="editUser(${id})">Edit</button>
                                    ${Number(id) !== Number(currentUser?.id) ?
                                        `<button type="button" class="btn light" onclick="resetAccountPassword(${id})">Reset password</button>` : ""}

                                    ${
                                        Number(id) !==
                                        Number(
                                            currentUser?.id
                                        )

                                            ? `
                                                <button
                                                    type="button"
                                                    class="btn danger"
                                                    onclick="suspendUser(${id})"
                                                >
                                                    Suspend
                                                </button>
                                              `

                                            : ""
                                    }

                                </td>

                            </tr>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Accounts error:",
            error
        );


        table.innerHTML =
            emptyRow(
                7,
                error.message
            );


        showInlineError(
            "accountsError",
            error
        );

    }

}


window.loadAccounts =
    loadAccounts;


/*
=========================================================
ARCHIVED
=========================================================
*/

async function loadArchived() {

    const table =
        $("archivedTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            5,
            "Loading archived accounts..."
        );


    try {

        const response =
            await api(
                "/users?status=rejected"
            );


        const users =
            response.users ||
            response.data ||
            [];


        if (!users.length) {

            table.innerHTML =
                emptyRow(
                    5,
                    "No archived accounts."
                );

            return;

        }


        table.innerHTML =
            users
                .map(
                    user => {

                        const id =
                            Number(
                                user.id
                            );


                        return `
                            <tr>

                                <td>
                                    ${escapeHtml(id)}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        getFullName(user)
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.role ||
                                        "-"
                                    )}
                                </td>

                                <td>
                                    ${escapeHtml(
                                        user.department ||
                                        "-"
                                    )}
                                </td>

                                <td>

                                    <button
                                        type="button"
                                        class="btn success"
                                        onclick="changeStatus(${id}, 'active')"
                                    >
                                        Restore
                                    </button>

                                </td>

                            </tr>
                        `;

                    }
                )
                .join("");

    } catch (error) {

        console.error(
            "Archived accounts error:",
            error
        );


        table.innerHTML =
            emptyRow(
                5,
                error.message
            );

    }

}


window.loadArchived =
    loadArchived;


/*
=========================================================
GUESTS
=========================================================
*/

async function loadGuests() {

    const table =
        $("guestsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            7,
            "Loading guest accounts..."
        );


    try {

        const response =
            await api(
                "/guests"
            );


        const guests =
            response.guests ||
            response.data ||
            [];


        if (!guests.length) {

            table.innerHTML =
                emptyRow(
                    7,
                    "No guest accounts found."
                );

            return;

        }


        table.innerHTML =
            guests
                .map(
                    guest => `
                        <tr>

                            <td>
                                ${escapeHtml(
                                    guest.id ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    guest.name ||
                                    guest.guest_name ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    guest.email ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    guest.purpose ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${statusBadge(
                                    guest.status ||
                                    "active"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    formatDate(
                                        guest.expires_at
                                    )
                                )}
                            </td>

                            <td>

                                <button
                                    type="button"
                                    class="btn danger"
                                    onclick="revokeGuest(${Number(guest.id)})"
                                >
                                    Revoke
                                </button>

                            </td>

                        </tr>
                    `
                )
                .join("");

    } catch (error) {

        console.error(
            "Guests error:",
            error
        );


        table.innerHTML =
            emptyRow(
                7,
                error.message
            );

    }

}


window.loadGuests =
    loadGuests;


/*
=========================================================
ROLES
=========================================================
*/

async function loadRoleManagement() {

    console.log(
        "Loading role management..."
    );


    /*
    If your roles API is available,
    load it here without breaking
    the rest of the admin panel.
    */

    try {

        const response =
            await api(
                "/roles"
            );


        console.log(
            "Roles:",
            response
        );

    } catch (error) {

        console.warn(
            "Role management API unavailable:",
            error.message
        );

    }

}


window.loadRoleManagement =
    loadRoleManagement;


/*
=========================================================
EMAIL LISTS
=========================================================
*/

async function loadEmailLists() {

    const table =
        $("emailListsTable");


    if (!table) {

        return;

    }


    table.innerHTML =
        emptyRow(
            6,
            "Loading email lists..."
        );


    try {

        const response =
            await api(
                "/email-lists"
            );


        const lists =
            response.lists ||
            response.email_lists ||
            response.data ||
            [];


        if (!lists.length) {

            table.innerHTML =
                emptyRow(
                    6,
                    "No email lists found."
                );

            return;

        }


        table.innerHTML =
            lists
                .map(
                    item => `
                        <tr>

                            <td>
                                ${escapeHtml(
                                    item.id ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    item.name ||
                                    item.list_name ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    item.email ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    item.type ||
                                    "-"
                                )}
                            </td>

                            <td>
                                ${statusBadge(
                                    item.status ||
                                    "active"
                                )}
                            </td>

                            <td>

                                <button
                                    type="button"
                                    class="btn danger"
                                    onclick="deleteEmailList(${Number(item.id)})"
                                >
                                    Delete
                                </button>

                            </td>

                        </tr>
                    `
                )
                .join("");

    } catch (error) {

        console.error(
            "Email list error:",
            error
        );


        table.innerHTML =
            emptyRow(
                6,
                error.message
            );

    }

}


window.loadEmailLists =
    loadEmailLists;


/*
=========================================================
CREATE MEETING
=========================================================
*/

function openCreateMeeting() {

    const modal =
        $("createMeetingModal");


    if (!modal) {

        showToast(
            "Create meeting modal is missing.",
            "error"
        );

        return;

    }


    setValue(
        "meetingTitleInput",
        ""
    );


    setValue(
        "meetingDescriptionInput",
        ""
    );


    setValue(
        "meetingTypeInput",
        "class"
    );


    setValue(
        "meetingStartInput",
        ""
    );


    setValue(
        "meetingEndInput",
        ""
    );


    modal.classList.add(
        "active"
    );

}


window.openCreateMeeting =
    openCreateMeeting;


/*
=========================================================
CLOSE CREATE MEETING
=========================================================
*/

function closeCreateMeeting() {

    const modal =
        $("createMeetingModal");


    if (modal) {

        modal.classList.remove(
            "active"
        );

    }

}


window.closeCreateMeeting =
    closeCreateMeeting;


/*
=========================================================
CREATE MEETING
=========================================================
*/

async function createMeeting() {

    const title =
        getValue(
            "meetingTitleInput"
        );


    if (!title) {

        showToast(
            "Meeting title is required.",
            "error"
        );

        return;

    }


    const startTime =
        getValue(
            "meetingStartInput"
        );


    const endTime =
        getValue(
            "meetingEndInput"
        );


    if (!startTime) {

        showToast(
            "Meeting start time is required.",
            "error"
        );

        return;

    }


    if (!endTime) {

        showToast(
            "Meeting end time is required.",
            "error"
        );

        return;

    }


    const payload = {

        title,

        description:
            getValue(
                "meetingDescriptionInput"
            ),

        meeting_type:
            getValue(
                "meetingTypeInput"
            ) ||
            "other",

        class_name: getValue("meetingTypeInput") === "class" ? (getValue("meetingClassInput") || "__ALL_COURSES__") : null,
        target_year: getValue("meetingTypeInput") === "class" ? (getValue("meetingTargetYearInput") || "__ALL_YEARS__") : null,
        target_section: getValue("meetingTypeInput") === "class" ? (getValue("meetingTargetSectionInput") || "__ALL_SECTIONS__") : null,

        start_time:
            startTime,

        end_time:
            endTime

    };


    console.log(
        "Creating meeting with payload:",
        payload
    );


    try {

        const response =
            await meetingApi(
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


        closeCreateMeeting();


        showToast(
            response.message ||
            "Meeting created successfully."
        );


        await refreshMeetingData();

    } catch (error) {

        console.error(
            "=========================================="
        );

        console.error(
            "CREATE MEETING ERROR"
        );

        console.error(
            "=========================================="
        );

        console.error(
            "Code:",
            error.code
        );

        console.error(
            "Message:",
            error.message
        );

        console.error(
            "SQL Message:",
            error.sqlMessage
        );

        console.error(
            "SQL:",
            error.sql
        );

        console.error(
            "Status:",
            error.status
        );

        console.error(
            "=========================================="
        );


        showToast(
            error.message ||
            "Unable to create meeting.",
            "error"
        );

    }

}


window.createMeeting =
    createMeeting;


/*
=========================================================
REFRESH ALL USER LISTS
=========================================================
*/

async function refreshAllUserLists() {

    const tasks = [];


    if (
        typeof loadStudents ===
        "function"
    ) {

        tasks.push(
            loadStudents()
        );

    }


    if (
        typeof loadFaculty ===
        "function"
    ) {

        tasks.push(
            loadFaculty()
        );

    }


    if (
        typeof loadAccounts ===
        "function"
    ) {

        tasks.push(
            loadAccounts()
        );

    }


    if (
        typeof loadApprovals ===
        "function"
    ) {

        tasks.push(
            loadApprovals()
        );

    }


    await Promise.allSettled(
        tasks
    );

}


window.refreshAllUserLists =
    refreshAllUserLists;


/*
=========================================================
DASHBOARD REFRESH
=========================================================
*/

async function refreshDashboard() {

    try {

        if (
            typeof loadDashboard ===
            "function"
        ) {

            await loadDashboard();

        }


        await loadDashboardMeetings();

    } catch (error) {

        console.error(
            "Dashboard refresh error:",
            error
        );

    }

}


window.refreshDashboard =
    refreshDashboard;


/*
=========================================================
LOGOUT
=========================================================
*/

async function logout() {

    const confirmed =
        window.confirm(
            "Are you sure you want to log out?"
        );


    if (!confirmed) {

        return;

    }


    /*
    Try to tell backend first.
    Failure is ignored because
    logout should still work locally.
    */

    try {

        const user =
            getCurrentUser();


        const token =
            getToken();


        if (
            token &&
            user?.id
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
                                user.id
                        })
                }
            );

        }

    } catch (error) {

        console.warn(
            "Backend logout failed:",
            error
        );

    }


    /*
    Clear authentication.
    */

    const tokenKeys = [
        "capsuToken", "capsu_token", "token", "authToken",
        "accessToken", "jwt", "jwtToken"
    ];


    const userKeys = [
        "capsuUser", "capsu_user", "user", "currentUser",
        "capsuRole", "role"
    ];


    for (
        const key of tokenKeys
    ) {

        localStorage.removeItem(
            key
        );

        sessionStorage.removeItem(
            key
        );

    }


    for (
        const key of userKeys
    ) {

        localStorage.removeItem(
            key
        );

        sessionStorage.removeItem(
            key
        );

    }


    window.location.replace(
        "/staff-login.html"
    );

}


window.logout =
    logout;


/*
=========================================================
AUTH DIAGNOSTIC
=========================================================
*/

function checkAdminAuthentication() {

    const token =
        getToken();


    const user =
        getCurrentUser();


    console.log(
        "=========================================="
    );

    console.log(
        "CAPSU ADMIN AUTH DIAGNOSTIC"
    );

    console.log(
        "Token exists:",
        Boolean(token)
    );

    console.log(
        "Token length:",
        token
            ? token.length
            : 0
    );

    console.log(
        "Current user:",
        user
    );

    console.log(
        "Current role:",
        user?.role
    );

    console.log(
        "=========================================="
    );


    return {
        authenticated:
            Boolean(token),

        token,

        user
    };

}


window.checkAdminAuthentication =
    checkAdminAuthentication;


/*
=========================================================
ACCOUNT MANAGEMENT
=========================================================
*/

async function changeStatus(
    id,
    status
) {

    try {

        const userId =
            Number(id);


        const allowedStatuses = [
            "pending",
            "active",
            "rejected",
            "suspended",
            "archived"
        ];


        if (
            !Number.isInteger(userId) ||
            userId <= 0
        ) {

            throw new Error(
                "Invalid user ID."
            );

        }


        if (
            !allowedStatuses.includes(
                String(status).toLowerCase()
            )
        ) {

            throw new Error(
                "Invalid account status."
            );

        }


        /*
        Prevent the logged-in admin
        from suspending/rejecting themselves.
        */

        if (
            userId ===
            Number(currentUser?.id)

            &&

            String(status).toLowerCase() !==
            "active"
        ) {

            showToast(
                "You cannot suspend or deactivate your own administrator account.",
                "error"
            );

            return;

        }


        console.log(
            "Changing account status:",
            {
                id: userId,
                status
            }
        );


        const result =
            await api(
                `/users/${userId}/status`,
                {

                    method:
                        "PUT",

                    body:
                        JSON.stringify({

                            status:
                                String(
                                    status
                                ).toLowerCase()

                        })

                }
            );


        console.log(
            "STATUS UPDATE RESPONSE:",
            result
        );


        showToast(

            result.message ||

            (
                String(status).toLowerCase() ===
                "active"

                    ? "Account activated successfully."

                    : "Account status updated successfully."
            )

        );


        await refreshAllUserLists();


    } catch (error) {

        console.error(
            "STATUS UPDATE ERROR:",
            error
        );


        showToast(
            error.message ||
            "Unable to update account status.",
            "error"
        );

    }

}


async function suspendUser(
    id
) {

    const userId =
        Number(id);


    if (
        userId ===
        Number(currentUser?.id)
    ) {

        showToast(
            "You cannot suspend your own administrator account.",
            "error"
        );

        return;

    }


    if (
        !window.confirm(
            "Suspend this account?"
        )
    ) {

        return;

    }


    await changeStatus(
        userId,
        "suspended"
    );

}


window.suspendUser =
    suspendUser;

    /*
=========================================================
LOAD AVAILABLE COURSES
FROM EXISTING STUDENT DATA
=========================================================
*/

async function loadAvailableCourses(
    selectedCourse = ""
) {

    const select =
        $("editCourse");


    if (!select) {

        return;

    }


    select.innerHTML = `
        <option value="">
            Loading courses...
        </option>
    `;


    try {

        /*
        -------------------------------------------------
        Get users from the database.

        We use the existing /users endpoint, so no new
        backend route is required.
        -------------------------------------------------
        */

        const response =
            await api(
                "/users?role=student"
            );


        const users =
            response.users ||
            response.data ||
            [];


        /*
        -------------------------------------------------
        Extract unique courses
        -------------------------------------------------
        */

        const courseSet =
            new Set();


        users.forEach(
            user => {

                const course =
                    String(
                        user.course ||
                        ""
                    ).trim();


                if (course) {

                    courseSet.add(
                        course
                    );

                }

            }
        );


        /*
        -------------------------------------------------
        Sort alphabetically
        -------------------------------------------------
        */

        const courses =
            Array.from(
                courseSet
            ).sort(
                (a, b) =>
                    a.localeCompare(
                        b
                    )
            );


        /*
        -------------------------------------------------
        Clear dropdown
        -------------------------------------------------
        */

        select.innerHTML = `
            <option value="">
                Select course...
            </option>
        `;


        /*
        -------------------------------------------------
        Add courses
        -------------------------------------------------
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


                select.appendChild(
                    option
                );

            }
        );


        /*
        -------------------------------------------------
        Preserve user's current course
        -------------------------------------------------
        */

        const current =
            String(
                selectedCourse ||
                ""
            ).trim();


        if (current) {

            /*
            If current course is no longer in
            the database, keep it available so
            editing an old account doesn't erase
            its value accidentally.
            */

            const exists =
                Array.from(
                    select.options
                )
                    .some(
                        option =>
                            option.value
                                .toLowerCase() ===
                            current.toLowerCase()
                    );


            if (!exists) {

                const option =
                    document.createElement(
                        "option"
                    );


                option.value =
                    current;


                option.textContent =
                    `${current} (current)`;


                select.appendChild(
                    option
                );

            }


            select.value =
                current;

        }


        /*
        -------------------------------------------------
        No courses
        -------------------------------------------------
        */

        if (!courses.length && !current) {

            select.innerHTML = `
                <option value="">
                    No courses found
                </option>
            `;

        }


        console.log(
            "Available courses:",
            courses
        );


    } catch (error) {

        console.error(
            "LOAD AVAILABLE COURSES ERROR:",
            error
        );


        select.innerHTML = `
            <option value="">
                Unable to load courses
            </option>
        `;

    }

}


window.loadAvailableCourses =
    loadAvailableCourses;

    async function loadEditUserCourses(
    selectedCourse = ""
) {

    const select =
        $("editCourse");


    if (!select) {

        console.error(
            "editCourse select was not found."
        );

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
                "/users?role=student"
            );


        const users =
            response.users ||
            response.data ||
            [];


        const courseMap =
            new Map();


        users.forEach(
            user => {

                const course =
                    String(
                        user.course ||
                        ""
                    ).trim();


                if (
                    course &&
                    !courseMap.has(
                        course.toLowerCase()
                    )
                ) {

                    courseMap.set(
                        course.toLowerCase(),
                        course
                    );

                }

            }
        );


        const courses =
            Array.from(
                courseMap.values()
            ).sort(
                (a, b) =>
                    a.localeCompare(b)
            );


        select.innerHTML = `
            <option value="">
                Select course...
            </option>
        `;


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


                select.appendChild(
                    option
                );

            }
        );


        const current =
            String(
                selectedCourse ||
                ""
            ).trim();


        if (current) {

            let matched = false;


            Array.from(
                select.options
            ).forEach(
                option => {

                    if (
                        option.value.toLowerCase() ===
                        current.toLowerCase()
                    ) {

                        option.selected =
                            true;

                        matched =
                            true;

                    }

                }
            );


            if (!matched) {

                const option =
                    document.createElement(
                        "option"
                    );


                option.value =
                    current;


                option.textContent =
                    current;


                option.selected =
                    true;


                select.appendChild(
                    option
                );

            }

        }


        console.log(
            "Edit course dropdown loaded:",
            courses
        );


    } catch (error) {

        console.error(
            "Unable to load edit courses:",
            error
        );


        select.innerHTML = `
            <option value="">
                Unable to load courses
            </option>
        `;

    }

}
async function editUser(
    userId
) {

    const id =
        Number(userId);


    if (
        !Number.isInteger(id) ||
        id <= 0
    ) {

        showToast(
            "Invalid user ID.",
            "error"
        );

        return;

    }


    try {

        console.log(
            "Loading user for editing:",
            id
        );


        const response =
            await api(
                `/users/${id}`
            );


        const user =
            response.user ||
            response.data ||
            response;


        if (!user) {

            throw new Error(
                "User information was not returned."
            );

        }


        /*
        -------------------------------------------------
        Store selected user
        -------------------------------------------------
        */

        window.currentEditingUser =
            user;


        /*
        -------------------------------------------------
        Try common edit modal fields
        -------------------------------------------------
        */

        setValue(
            "editUserId",
            user.id
        );


        setValue(
            "editUsername",
            user.username
        );


        setValue(
            "editEmail",
            user.email
        );


        setValue(
            "editFirstName",
            user.first_name
        );


        setValue(
            "editLastName",
            user.last_name
        );


        setValue(
            "editRole",
            user.role
        );


        setValue(
            "editCampus",
            user.campus
        );


        setValue(
            "editDepartment",
            user.department
        );

     

       await loadEditUserCourses(
    user.course
);

        setValue(
            "editYear",
            user.year_level
        );

        setValue(
            "editSection",
            user.section
        );


        setValue(
            "editStudentId",
            user.student_id
        );


        setValue(
            "editStatus",
            user.account_status
        );


        /*
        -------------------------------------------------
        Open modal
        -------------------------------------------------
        */

        const modal =
            $("editUserModal");


        if (modal) {

            modal.classList.add(
                "active"
            );

            return;

        }


        /*
        -------------------------------------------------
        Fallback:
        no modal found.
        -------------------------------------------------
        */

        showToast(
            `Loaded ${getFullName(user)}. Edit modal was not found.`,
            "error"
        );


    } catch (error) {

        console.error(
            "EDIT USER ERROR:",
            error
        );


        showToast(
            error.message ||
            "Unable to load user.",
            "error"
        );

    }

}


function closeEditUserModal() {

    const modal =
        $("editUserModal");


    if (modal) {

        modal.classList.remove(
            "active"
        );

    }

}


async function saveUserEdit(
    event
) {

    if (
        event &&
        typeof event.preventDefault ===
        "function"
    ) {

        event.preventDefault();

    }


    const id =
        Number(
            getValue(
                "editUserId"
            )
        );


    if (
        !Number.isInteger(id) ||
        id <= 0
    ) {

        showToast(
            "Invalid user ID.",
            "error"
        );

        return;

    }


    const payload = {

        username:
            getValue(
                "editUsername"
            ),

        email:
            getValue(
                "editEmail"
            ),

        first_name:
            getValue(
                "editFirstName"
            ),

        last_name:
            getValue(
                "editLastName"
            ),

        role:
            getValue(
                "editRole"
            ),

        campus:
            getValue(
                "editCampus"
            ),

        department:
            getValue(
                "editDepartment"
            ),

        course:
            getValue(
                "editCourse"
            ),

        year_level:
            getValue(
                "editYear"
            ),

        section:
            getValue(
                "editSection"
            ),

        student_id:
            getValue(
                "editStudentId"
            ),

        account_status:
            getValue(
                "editStatus"
            )

    };


    try {

        const response =
            await api(
                `/users/${id}`,
                {

                    method:
                        "PUT",

                    body:
                        JSON.stringify(
                            payload
                        )

                }
            );


        showToast(
            response.message ||
            "Account updated successfully."
        );


        closeEditUserModal();


        await refreshAllUserLists();


    } catch (error) {

        console.error(
            "SAVE USER EDIT ERROR:",
            error
        );


        showToast(
            error.message ||
            "Unable to update account.",
            "error"
        );

    }

}


/*
=========================================================
GLOBAL FUNCTIONS
=========================================================
*/

window.editUser =
    editUser;

window.suspendUser =
    suspendUser;

window.changeStatus =
    changeStatus;

window.saveUserEdit =
    saveUserEdit;

window.closeEditUserModal =
    closeEditUserModal;

window.loadAccounts =
    loadAccounts;

/*
=========================================================
INITIALIZATION
=========================================================
*/

document.addEventListener(
    "DOMContentLoaded",
    async function () {

        console.log(
            "======================================"
        );

        console.log(
            "CAPSU CONNECT ADMIN"
        );

        console.log(
            "Admin JS loaded successfully."
        );

        console.log(
            "======================================"
        );


        /*
        -------------------------------------------------
        AUTH CHECK
        -------------------------------------------------
        */

        checkAdminAuthentication();


        /*
        -------------------------------------------------
        MEETING EVENTS
        -------------------------------------------------
        */

        setupMeetingEvents();
        setupCourseManagement();
        loadCourseCatalog().catch(error => console.warn("Course catalog initialization failed:", error));


        /*
        -------------------------------------------------
        DASHBOARD MEETINGS
        -------------------------------------------------
        */

        try {

            await loadDashboardMeetings();

        } catch (error) {

            console.warn(
                "Dashboard meeting load failed:",
                error.message
            );

        }

    }
);

window.loadAccounts =
    loadAccounts;
    /*
=========================================================
LOAD COURSES FOR EDIT USER DROPDOWN
=========================================================
*/



function viewAccountAttachments(userId) {
    viewStudentIdPhotos(userId);
}
window.viewAccountAttachments = viewAccountAttachments;
