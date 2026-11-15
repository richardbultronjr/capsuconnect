"use strict";

/*
|--------------------------------------------------------------------------
| CAPSU CONNECT - STAFF / FACULTY / ADMIN LOGIN
|--------------------------------------------------------------------------
|
| Roles handled by this login:
|
|   admin   -> /admin/admin.html
|   faculty -> /faculty/faculty.html
|   staff   -> /admin/admin.html
|
| Students should use:
|
|   /student-login.html
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| PAGE INITIALIZATION
|--------------------------------------------------------------------------
*/

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const form =
            document.getElementById(
                "staffLoginForm"
            );


        if (!form) {

            console.error(
                "CAPSU LOGIN: staffLoginForm not found."
            );

            return;

        }


        form.addEventListener(
            "submit",
            handleStaffLogin
        );

    }
);


/*
|--------------------------------------------------------------------------
| LOGIN
|--------------------------------------------------------------------------
*/

async function handleStaffLogin(
    event
) {

    event.preventDefault();


    /*
    |--------------------------------------------------------------------------
    | ELEMENTS
    |--------------------------------------------------------------------------
    */

    const usernameInput =
        document.getElementById(
            "username"
        );

    const passwordInput =
        document.getElementById(
            "password"
        );

    const errorElement =
        document.getElementById(
            "loginError"
        );

    const button =
        document.getElementById(
            "loginButton"
        );


    if (!usernameInput) {

        console.error(
            "CAPSU LOGIN: username input not found."
        );

        return;

    }


    if (!passwordInput) {

        console.error(
            "CAPSU LOGIN: password input not found."
        );

        return;

    }


    /*
    |--------------------------------------------------------------------------
    | VALUES
    |--------------------------------------------------------------------------
    */

    const username =
        usernameInput.value.trim();


    const password =
        passwordInput.value;


    /*
    |--------------------------------------------------------------------------
    | CLEAR ERROR
    |--------------------------------------------------------------------------
    */

    if (errorElement) {

        errorElement.textContent = "";

        errorElement.style.display =
            "none";

    }


    /*
    |--------------------------------------------------------------------------
    | VALIDATION
    |--------------------------------------------------------------------------
    */

    if (!username) {

        showLoginError(
            "Please enter your username or email."
        );

        usernameInput.focus();

        return;

    }


    if (!password) {

        showLoginError(
            "Please enter your password."
        );

        passwordInput.focus();

        return;

    }


    /*
    |--------------------------------------------------------------------------
    | BUTTON
    |--------------------------------------------------------------------------
    */

    if (button) {

        button.disabled = true;

        button.textContent =
            "Signing in...";

    }


    try {

        console.log(
            "======================================"
        );

        console.log(
            "CAPSU CONNECT LOGIN"
        );

        console.log(
            "Username:",
            username
        );


        /*
        |--------------------------------------------------------------------------
        | API REQUEST
        |--------------------------------------------------------------------------
        */

        const response =
            await fetch(
                "https://capsuconnect-api.onrender.com/api/auth/login",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Accept":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            username,
                            password
                        })
                }
            );


        /*
        |--------------------------------------------------------------------------
        | PARSE RESPONSE
        |--------------------------------------------------------------------------
        */

        const data =
            await parseResponse(
                response
            );


        console.log(
            "CAPSU LOGIN RESPONSE:",
            data
        );


        /*
        |--------------------------------------------------------------------------
        | SERVER ERROR
        |--------------------------------------------------------------------------
        */

        if (!response.ok) {

            throw new Error(
                data.message ||
                "Invalid username or password."
            );

        }


        /*
        |--------------------------------------------------------------------------
        | SUCCESS CHECK
        |--------------------------------------------------------------------------
        */

        if (
            data.success !== true
        ) {

            throw new Error(
                data.message ||
                "Login failed."
            );

        }


        /*
        |--------------------------------------------------------------------------
        | USER
        |--------------------------------------------------------------------------
        */

        const user =
            data.user ||
            data.account ||
            null;


        if (!user) {

            throw new Error(
                "Login succeeded, but no user information was returned."
            );

        }


        /*
        |--------------------------------------------------------------------------
        | ROLE
        |--------------------------------------------------------------------------
        */

        const role =
            String(
                user.role ||
                data.role ||
                ""
            )
                .trim()
                .toLowerCase();


        /*
        |--------------------------------------------------------------------------
        | ACCOUNT STATUS
        |--------------------------------------------------------------------------
        */

        const accountStatus =
            String(
                user.account_status ||
                data.account_status ||
                ""
            )
                .trim()
                .toLowerCase();


        console.log(
            "CAPSU LOGIN USER:",
            user
        );

        console.log(
            "CAPSU LOGIN ROLE:",
            role
        );

        console.log(
            "CAPSU LOGIN STATUS:",
            accountStatus
        );


        /*
        |--------------------------------------------------------------------------
        | ALLOWED STAFF ENVIRONMENT ROLES
        |--------------------------------------------------------------------------
        */

        const allowedRoles = [
            "admin",
            "staff",
            "faculty"
        ];


        if (
            !allowedRoles.includes(
                role
            )
        ) {

            throw new Error(
                "This account is not authorized for the staff/faculty login page."
            );

        }


        /*
        |--------------------------------------------------------------------------
        | ACCOUNT STATUS
        |--------------------------------------------------------------------------
        */

        if (
            accountStatus === "pending"
        ) {

            throw new Error(
                "Your account is still waiting for administrator approval."
            );

        }


        if (
            accountStatus === "rejected"
        ) {

            throw new Error(
                "Your account registration was rejected."
            );

        }


        if (
            accountStatus === "suspended"
        ) {

            throw new Error(
                "Your account has been suspended."
            );

        }


        if (
            accountStatus === "archived"
        ) {

            throw new Error(
                "Your account has been archived."
            );

        }


        if (
            accountStatus !== "active"
        ) {

            throw new Error(
                "Your account is not active."
            );

        }


        /*
        |--------------------------------------------------------------------------
        | TOKEN
        |--------------------------------------------------------------------------
        */

        const token =
            data.token ||
            data.accessToken ||
            data.access_token;


        if (!token) {

            throw new Error(
                "Login succeeded, but the server did not return an authentication token."
            );

        }


        /*
        |--------------------------------------------------------------------------
        | NORMALIZE USER ROLE
        |--------------------------------------------------------------------------
        */

        user.role =
            role;


        /*
        |--------------------------------------------------------------------------
        | SAVE AUTHENTICATION
        |--------------------------------------------------------------------------
        */

        if (window.CAPSUHandleTemporaryLogin?.(data)) return;
        localStorage.setItem(
            "capsuToken",
            token
        );

        localStorage.setItem(
            "capsu_token",
            token
        );

        localStorage.setItem(
            "token",
            token
        );


        localStorage.setItem(
            "capsuUser",
            JSON.stringify(user)
        );

        localStorage.setItem(
            "capsu_user",
            JSON.stringify(user)
        );

        localStorage.setItem(
            "user",
            JSON.stringify(user)
        );


        /*
        |--------------------------------------------------------------------------
        | SAVE ROLE SEPARATELY
        |--------------------------------------------------------------------------
        */

        localStorage.setItem(
            "capsuRole",
            role
        );


        localStorage.setItem(
            "role",
            role
        );


        console.log(
            "CAPSU AUTHENTICATION SAVED"
        );


        /*
        |--------------------------------------------------------------------------
        | ROLE REDIRECT
        |--------------------------------------------------------------------------
        |
        | THIS IS THE IMPORTANT PART.
        |
        |--------------------------------------------------------------------------
        */

        const meetingRedirect = new URLSearchParams(window.location.search).get("redirect") || "";
        if (meetingRedirect.startsWith("/meeting/") && !meetingRedirect.startsWith("//")) {
            window.location.replace(meetingRedirect);
            return;
        }

        switch (role) {


            /*
            |--------------------------------------------------------------------------
            | ADMIN
            |--------------------------------------------------------------------------
            */

            case "admin":

                console.log(
                    "CAPSU REDIRECT: ADMIN"
                );

                window.location.replace(
                    "/admin/admin.html"
                );

                return;


            /*
            |--------------------------------------------------------------------------
            | FACULTY
            |--------------------------------------------------------------------------
            */

            case "faculty":

                console.log(
                    "CAPSU REDIRECT: FACULTY"
                );

                window.location.replace(
                    "/faculty/faculty.html"
                );

                return;


            /*
            |--------------------------------------------------------------------------
            | STAFF
            |--------------------------------------------------------------------------
            |
            | You currently don't have a separate staff UI,
            | so staff remains in the admin environment.
            |
            |--------------------------------------------------------------------------
            */

            case "staff":

                console.log(
                    "CAPSU REDIRECT: STAFF"
                );

                window.location.replace(
                    "/admin/admin.html"
                );

                return;


            /*
            |--------------------------------------------------------------------------
            | UNKNOWN
            |--------------------------------------------------------------------------
            */

            default:

                console.error(
                    "CAPSU UNKNOWN ROLE:",
                    role
                );

                clearAuthentication();

                throw new Error(
                    `Unsupported account role: ${role || "unknown"}`
                );

        }


    } catch (error) {

        console.error(
            "Staff login error:",
            error
        );


        showLoginError(
            error.message ||
            "Unable to login."
        );


    } finally {

        if (button) {

            button.disabled = false;

            button.textContent =
                "Sign In";

        }

    }

}


/*
|--------------------------------------------------------------------------
| SHOW LOGIN ERROR
|--------------------------------------------------------------------------
*/

function showLoginError(
    message
) {

    const errorElement =
        document.getElementById(
            "loginError"
        );


    if (!errorElement) {

        alert(message);

        return;

    }


    errorElement.textContent =
        message;


    errorElement.style.display =
        "block";

}


/*
|--------------------------------------------------------------------------
| CLEAR AUTHENTICATION
|--------------------------------------------------------------------------
*/

function clearAuthentication() {

    localStorage.removeItem(
        "capsuToken"
    );

    localStorage.removeItem(
        "capsu_token"
    );

    localStorage.removeItem(
        "token"
    );

    localStorage.removeItem(
        "capsuUser"
    );

    localStorage.removeItem(
        "capsu_user"
    );

    localStorage.removeItem(
        "user"
    );

    localStorage.removeItem(
        "capsuRole"
    );

    localStorage.removeItem(
        "role"
    );

}


/*
|--------------------------------------------------------------------------
| PARSE SERVER RESPONSE
|--------------------------------------------------------------------------
*/

async function parseResponse(
    response
) {

    const text =
        await response.text();


    /*
    |--------------------------------------------------------------------------
    | EMPTY RESPONSE
    |--------------------------------------------------------------------------
    */

    if (!text) {

        return {};

    }


    /*
    |--------------------------------------------------------------------------
    | JSON
    |--------------------------------------------------------------------------
    */

    try {

        return JSON.parse(
            text
        );

    } catch (error) {

        console.error(
            "CAPSU SERVER RETURNED INVALID JSON:",
            text
        );


        throw new Error(
            "Server returned an invalid response."
        );

    }

}