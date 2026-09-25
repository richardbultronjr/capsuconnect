"use strict";

/*
=========================================================
CAPSU CONNECT
PERMISSIONS MIDDLEWARE
=========================================================
*/


/*
=========================================================
ROLE HELPER
=========================================================
*/

function getRole(user) {

    return String(
        user?.role || ""
    )
        .trim()
        .toLowerCase();

}


/*
=========================================================
ROLE CHECKS
=========================================================
*/

function isAdmin(user) {

    return getRole(user) === "admin";

}


function isFaculty(user) {

    return getRole(user) === "faculty";

}


function isStaff(user) {

    return getRole(user) === "staff";

}


function isStudent(user) {

    return getRole(user) === "student";

}


/*
=========================================================
ANNOUNCEMENT PERMISSIONS
=========================================================
*/


/*
---------------------------------------------------------
READ
Admin + Faculty + Student
---------------------------------------------------------
*/

function canReadAnnouncements(user) {

    return (
        isAdmin(user) ||
        isFaculty(user) ||
        isStudent(user)
    );

}


/*
---------------------------------------------------------
CREATE
Admin + Faculty
---------------------------------------------------------
*/

function canCreateAnnouncement(user) {

    return (
        isAdmin(user) ||
        isFaculty(user)
    );

}


/*
---------------------------------------------------------
MANAGE
Admin + Faculty

Ownership is checked inside the route.
---------------------------------------------------------
*/

function canManageAnnouncements(user) {

    return (
        isAdmin(user) ||
        isFaculty(user)
    );

}


/*
=========================================================
ANNOUNCEMENT READER
=========================================================
*/

function requireAnnouncementReader(
    req,
    res,
    next
) {

    if (!req.user) {

        return res.status(401).json({

            success: false,

            message:
                "Authentication required."

        });

    }


    if (
        !canReadAnnouncements(
            req.user
        )
    ) {

        return res.status(403).json({

            success: false,

            message:
                "You do not have permission to view announcements."

        });

    }


    next();

}


/*
=========================================================
ANNOUNCEMENT CREATOR
=========================================================
*/

function requireAnnouncementCreator(
    req,
    res,
    next
) {

    if (!req.user) {

        return res.status(401).json({

            success: false,

            message:
                "Authentication required."

        });

    }


    if (
        !canCreateAnnouncement(
            req.user
        )
    ) {

        return res.status(403).json({

            success: false,

            message:
                "Only administrators and faculty can create announcements."

        });

    }


    next();

}


/*
=========================================================
ANNOUNCEMENT MANAGER
=========================================================
*/

function requireAnnouncementManager(
    req,
    res,
    next
) {

    if (!req.user) {

        return res.status(401).json({

            success: false,

            message:
                "Authentication required."

        });

    }


    if (
        !canManageAnnouncements(
            req.user
        )
    ) {

        return res.status(403).json({

            success: false,

            message:
                "Only administrators and faculty can manage announcements."

        });

    }


    next();

}


/*
=========================================================
MEETINGS
=========================================================
*/

function canCreateMeeting(user) {

    return (
        isAdmin(user) ||
        isFaculty(user) ||
        isStaff(user)
    );

}


function canStartMeeting(user) {

    return (
        isAdmin(user) ||
        isFaculty(user) ||
        isStaff(user)
    );

}


function canJoinMeeting(user) {

    return (
        isAdmin(user) ||
        isFaculty(user) ||
        isStaff(user) ||
        isStudent(user)
    );

}


function canManageAllMeetings(user) {

    return isAdmin(user);

}


/*
=========================================================
USERS
=========================================================
*/

function canManageUsers(user) {

    return isAdmin(user);

}


function canManageRoles(user) {

    return isAdmin(user);

}


/*
=========================================================
MESSAGES
=========================================================
*/

function canMessage(user) {

    return (
        isAdmin(user) ||
        isFaculty(user) ||
        isStaff(user) ||
        isStudent(user)
    );

}


/*
=========================================================
ADMIN ONLY
=========================================================
*/

function requireAdmin(
    req,
    res,
    next
) {

    if (!req.user) {

        return res.status(401).json({

            success: false,

            message:
                "Authentication required."

        });

    }


    if (!isAdmin(req.user)) {

        return res.status(403).json({

            success: false,

            message:
                "Administrator access required."

        });

    }


    next();

}


/*
=========================================================
MEETING CREATOR
=========================================================
*/

function requireMeetingCreator(
    req,
    res,
    next
) {

    if (!req.user) {

        return res.status(401).json({

            success: false,

            message:
                "Authentication required."

        });

    }


    if (
        !canCreateMeeting(
            req.user
        )
    ) {

        return res.status(403).json({

            success: false,

            message:
                "Only administrators, faculty, and staff can create meetings."

        });

    }


    next();

}


/*
=========================================================
EXPORT
=========================================================
*/

module.exports = {

    getRole,

    isAdmin,

    isFaculty,

    isStaff,

    isStudent,

    canReadAnnouncements,

    canCreateAnnouncement,

    canManageAnnouncements,

    canCreateMeeting,

    canStartMeeting,

    canJoinMeeting,

    canManageAllMeetings,

    canManageUsers,

    canManageRoles,

    canMessage,

    requireAdmin,

    requireAnnouncementReader,

    requireAnnouncementCreator,

    requireAnnouncementManager,

    requireMeetingCreator

};