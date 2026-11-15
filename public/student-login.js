"use strict";


/*
=========================================================
CAPSU CONNECT
STUDENT + FACULTY LOGIN
=========================================================

This login accepts:

    STUDENT
    FACULTY

Admin remains separate.

API:

    POST /api/auth/login

=========================================================
*/


/*
=========================================================
DOM
=========================================================
*/

const loginForm =
    document.getElementById(
        "studentLoginForm"
    );


const usernameInput =
    document.getElementById(
        "username"
    );


const passwordInput =
    document.getElementById(
        "password"
    );


const loginButton =
    document.getElementById(
        "loginButton"
    );


const loginButtonText =
    document.getElementById(
        "loginButtonText"
    );


const loginSpinner =
    document.getElementById(
        "loginSpinner"
    );


const loginError =
    document.getElementById(
        "loginError"
    );


const loginSuccess =
    document.getElementById(
        "loginSuccess"
    );


/*
=========================================================
HELPERS
=========================================================
*/


function showError(
    message
) {

    if (!loginError) {
        return;
    }


    loginError.textContent =
        message ||
        "Unable to login.";


    loginError.style.display =
        "block";


    if (loginSuccess) {

        loginSuccess.textContent =
            "";

        loginSuccess.style.display =
            "none";

    }

}


/*
=========================================================
SUCCESS
=========================================================
*/

function showSuccess(
    message
) {

    if (!loginSuccess) {
        return;
    }


    loginSuccess.textContent =
        message ||
        "Login successful.";


    loginSuccess.style.display =
        "block";


    if (loginError) {

        loginError.textContent =
            "";

        loginError.style.display =
            "none";

    }

}


/*
=========================================================
CLEAR MESSAGES
=========================================================
*/

function clearMessages() {

    if (loginError) {

        loginError.textContent =
            "";

        loginError.style.display =
            "none";

    }


    if (loginSuccess) {

        loginSuccess.textContent =
            "";

        loginSuccess.style.display =
            "none";

    }

}


/*
=========================================================
LOADING
=========================================================
*/

function setLoading(
    loading
) {

    if (loginButton) {

        loginButton.disabled =
            loading;

    }


    if (loginButtonText) {

        loginButtonText.style.display =
            loading
                ? "none"
                : "inline";

    }


    if (loginSpinner) {

        loginSpinner.hidden =
            !loading;

    }

}


/*
=========================================================
ROLE
=========================================================
*/

function getRole(
    user
) {

    return String(
        user?.role ||
        ""
    )
        .trim()
        .toLowerCase();

}


/*
=========================================================
SAVE LOGIN
=========================================================
*/

function saveLogin(
    token,
    user
) {

    /*
    -----------------------------------------------------
    Existing CAPSU applications may use either key.
    Save both so your existing pages continue to work.
    -----------------------------------------------------
    */

    localStorage.setItem(
        "capsuToken",
        token
    );


    localStorage.setItem(
        "token",
        token
    );


    localStorage.setItem(
        "capsuUser",
        JSON.stringify(
            user
        )
    );


    localStorage.setItem(
        "user",
        JSON.stringify(
            user
        )
    );

}


/*
=========================================================
LOGIN API
=========================================================
*/

async function loginUser(
    username,
    password
) {

    const response =
        await fetch(
            "https://capsuconnect-api.onrender.com/api/auth/login",
            {

                method:
                    "POST",

                headers: {

                    "Content-Type":
                        "application/json",

                    "Accept":
                        "application/json"

                },

                body:
                    JSON.stringify({

                        username:
                            username,

                        password:
                            password

                    })

            }
        );


    const responseText =
        await response.text();


    let data =
        null;


    /*
    -----------------------------------------------------
    Parse JSON safely
    -----------------------------------------------------
    */

    try {

        data =
            responseText
                ? JSON.parse(
                    responseText
                )
                : {};

    } catch (
        error
    ) {

        console.error(
            "CAPSU LOGIN INVALID RESPONSE:",
            responseText
        );


        throw new Error(
            "The server returned an invalid response."
        );

    }


    /*
    -----------------------------------------------------
    HTTP error
    -----------------------------------------------------
    */

    if (!response.ok) {

        throw new Error(
            data?.message ||
            "Invalid username or password."
        );

    }


    /*
    -----------------------------------------------------
    API error
    -----------------------------------------------------
    */

    if (
        !data?.success
    ) {

        throw new Error(
            data?.message ||
            "Unable to login."
        );

    }


    /*
    -----------------------------------------------------
    Token
    -----------------------------------------------------
    */

    if (
        !data.token
    ) {

        throw new Error(
            "Login succeeded but no authentication token was returned."
        );

    }


    /*
    -----------------------------------------------------
    User
    -----------------------------------------------------
    */

    if (
        !data.user
    ) {

        throw new Error(
            "Login succeeded but no user information was returned."
        );

    }


    return data;

}


/*
=========================================================
REDIRECT
=========================================================
*/

function redirectByRole(
    user
) {

    const meetingRedirect = new URLSearchParams(window.location.search).get("redirect") || "";
    if (meetingRedirect.startsWith("/meeting/") && !meetingRedirect.startsWith("//")) {
        window.location.replace(meetingRedirect);
        return;
    }

    const role =
        getRole(
            user
        );


    console.log(
        "CAPSU LOGIN ROLE:",
        role
    );


    /*
    =====================================================
    STUDENT
    =====================================================
    */

    if (
        role ===
        "student"
    ) {

        window.location.href =
            "/student/student.html";

        return;

    }


    /*
    =====================================================
    FACULTY
    =====================================================
    */

    if (
        role ===
        "faculty"
    ) {

        window.location.href =
            "/faculty/faculty.html";

        return;

    }


    /*
    =====================================================
    ADMIN
    =====================================================
    */

    if (
        role ===
        "admin"
    ) {

        showError(
            "Administrators must use the Administrator Login."
        );

        setLoading(
            false
        );

        return;

    }


    /*
    =====================================================
    STAFF
    =====================================================
    */

    if (
        role ===
        "staff"
    ) {

        showError(
            "Staff accounts must use the appropriate Staff Login."
        );

        setLoading(
            false
        );

        return;

    }


    /*
    =====================================================
    OTHER
    =====================================================
    */

    showError(
        "This account type cannot use the Student / Faculty login."
    );


    setLoading(
        false
    );

}


/*
=========================================================
FORM SUBMIT
=========================================================
*/

async function handleLogin(
    event
) {

    event.preventDefault();


    clearMessages();


    const username =
        usernameInput
            ?.value
            .trim() ||
        "";


    const password =
        passwordInput
            ?.value ||
        "";


    /*
    -----------------------------------------------------
    USERNAME VALIDATION
    -----------------------------------------------------
    */

    if (!username) {

        showError(
            "Please enter your email or username."
        );


        usernameInput?.focus();

        return;

    }


    /*
    -----------------------------------------------------
    PASSWORD VALIDATION
    -----------------------------------------------------
    */

    if (!password) {

        showError(
            "Please enter your password."
        );


        passwordInput?.focus();

        return;

    }


    setLoading(
        true
    );


    try {

        /*
        -------------------------------------------------
        LOGIN
        -------------------------------------------------
        */

        const data =
            await loginUser(
                username,
                password
            );


        const role =
            getRole(
                data.user
            );


        console.log(
            "Authenticated user:",
            data.user
        );


        /*
        -------------------------------------------------
        ONLY STUDENT/FACULTY
        -------------------------------------------------
        */

        if (
            role !== "student" &&
            role !== "faculty"
        ) {

            if (
                role === "admin"
            ) {

                showError(
                    "Administrators must use the Administrator Login."
                );

            } else {

                showError(
                    "This login is only available for Student and Faculty accounts."
                );

            }


            setLoading(
                false
            );

            return;

        }


        /*
        -------------------------------------------------
        SAVE AUTHENTICATION
        -------------------------------------------------
        */

        if (window.CAPSUHandleTemporaryLogin?.(data)) return;
        saveLogin(
            data.token,
            data.user
        );


        /*
        -------------------------------------------------
        SUCCESS MESSAGE
        -------------------------------------------------
        */

        const firstName =
            data.user.first_name ||
            data.user.username ||
            "User";


        const roleName =
            role === "faculty"
                ? "Faculty"
                : "Student";


        showSuccess(
            `Welcome ${firstName}! Opening ${roleName} Portal...`
        );


        /*
        -------------------------------------------------
        REDIRECT
        -------------------------------------------------
        */

        setTimeout(
            () => {

                redirectByRole(
                    data.user
                );

            },
            500
        );


    } catch (
        error
    ) {

        console.error(
            "CAPSU LOGIN ERROR:",
            error
        );


        showError(
            error.message ||
            "Unable to login. Please try again."
        );


        setLoading(
            false
        );

    }

}


/*
=========================================================
FORM EVENT
=========================================================
*/

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        handleLogin
    );

}


/*
=========================================================
ENTER KEY
=========================================================
*/

if (usernameInput) {

    usernameInput.addEventListener(
        "keydown",
        event => {

            if (
                event.key ===
                "Enter"
            ) {

                event.preventDefault();

                passwordInput?.focus();

            }

        }
    );

}


/*
=========================================================
PAGE LOAD
=========================================================
*/

document.addEventListener(
    "DOMContentLoaded",
    () => {

        console.log(
            "CAPSU Student/Faculty Login ready."
        );

    }
);