/* =========================================================
   CAPSU CONNECT LOGIN
   File:
   public/js/login.js
   ========================================================= */

"use strict";


/* =========================================================
   ELEMENTS
   ========================================================= */

const loginForm =
    document.getElementById("loginForm");

const usernameInput =
    document.getElementById("username");

const passwordInput =
    document.getElementById("password");

const loginButton =
    document.getElementById("loginButton");

const loginButtonText =
    document.getElementById("loginButtonText");

const loginSpinner =
    document.getElementById("loginSpinner");

const loginError =
    document.getElementById("loginError");

const togglePassword =
    document.getElementById("togglePassword");


/* =========================================================
   API URL
   ========================================================= */

/*
   IMPORTANT:

   Because login.html is being served by the same
   Express server, use a relative URL.

   This works on:

   http://localhost:3000

   and:

   http://192.168.254.154:3000

   without changing the JavaScript.
*/

const API_URL = "https://capsuconnect-api.onrender.com/api";


/* =========================================================
   CHECK EXISTING LOGIN
   ========================================================= */

(function checkExistingLogin() {

    const token =
        localStorage.getItem("capsuToken");

    const userString =
        localStorage.getItem("capsuUser");

    if (!token || !userString) {
        return;
    }

    try {

        const user =
            JSON.parse(userString);

        if (
            user &&
            String(user.role).toLowerCase() === "admin"
        ) {

            /*
             * If admin is already logged in,
             * go directly to admin dashboard.
             */

            window.location.href =
                "/admin/admin.html";

        }

    } catch (error) {

        console.warn(
            "Invalid saved login:",
            error
        );

        localStorage.removeItem(
            "capsuToken"
        );

        localStorage.removeItem(
            "capsuUser"
        );
    }

})();


/* =========================================================
   SHOW ERROR
   ========================================================= */

function showError(message) {

    if (!loginError) {
        return;
    }

    loginError.textContent =
        message || "Login failed.";

    loginError.classList.add(
        "visible"
    );
}


/* =========================================================
   CLEAR ERROR
   ========================================================= */

function clearError() {

    if (!loginError) {
        return;
    }

    loginError.textContent = "";

    loginError.classList.remove(
        "visible"
    );
}


/* =========================================================
   LOADING STATE
   ========================================================= */

function setLoading(loading) {

    if (!loginButton) {
        return;
    }

    loginButton.disabled =
        loading;

    if (loading) {

        loginButton.classList.add(
            "loading"
        );

        loginButtonText.textContent =
            "Signing in...";

    } else {

        loginButton.classList.remove(
            "loading"
        );

        loginButtonText.textContent =
            "Sign In";
    }
}


/* =========================================================
   PASSWORD VISIBILITY
   ========================================================= */

if (togglePassword) {

    togglePassword.addEventListener(
        "click",
        () => {

            const isPassword =
                passwordInput.type === "password";

            passwordInput.type =
                isPassword
                    ? "text"
                    : "password";

            togglePassword.setAttribute(
                "aria-label",
                isPassword
                    ? "Hide password"
                    : "Show password"
            );

        }
    );

}


/* =========================================================
   LOGIN
   ========================================================= */

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            clearError();


            /* ---------------------------------------------
               VALUES
            --------------------------------------------- */

            const username =
                usernameInput.value.trim();

            const password =
                passwordInput.value;


            /* ---------------------------------------------
               VALIDATION
            --------------------------------------------- */

            if (!username) {

                showError(
                    "Please enter your username."
                );

                usernameInput.focus();

                return;
            }


            if (!password) {

                showError(
                    "Please enter your password."
                );

                passwordInput.focus();

                return;
            }


            setLoading(true);


            try {

                /* -----------------------------------------
                   REQUEST
                ----------------------------------------- */

                const response =
                    await fetch(
                        `${API_URL}/auth/login`,
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({
                                    username,
                                    password
                                })
                        }
                    );


                /* -----------------------------------------
                   READ RESPONSE
                ----------------------------------------- */

                const contentType =
                    response.headers.get(
                        "content-type"
                    ) || "";


                let data;


                if (
                    contentType.includes(
                        "application/json"
                    )
                ) {

                    data =
                        await response.json();

                } else {

                    const text =
                        await response.text();

                    console.error(
                        "Server returned non-JSON:",
                        text
                    );

                    throw new Error(
                        "The server returned an invalid response."
                    );
                }


                /* -----------------------------------------
                   HTTP ERROR
                ----------------------------------------- */

                if (!response.ok) {

                    throw new Error(
                        data.message ||
                        data.error ||
                        "Invalid username or password."
                    );
                }


                /* -----------------------------------------
                   TOKEN
                ----------------------------------------- */

                const token =
                    data.token ||
                    data.accessToken ||
                    data.access_token;


                if (!token) {

                    console.error(
                        "Login response:",
                        data
                    );

                    throw new Error(
                        "Login succeeded but the server did not return a JWT token."
                    );
                }


                /* -----------------------------------------
                   USER
                ----------------------------------------- */

                const user =
                    data.user ||
                    data.account ||
                    null;


                if (!user) {

                    console.error(
                        "Login response:",
                        data
                    );

                    throw new Error(
                        "Login succeeded but user information was not returned."
                    );
                }


                /* -----------------------------------------
                   SAVE LOGIN
                ----------------------------------------- */

                if (window.CAPSUHandleTemporaryLogin?.(data)) return;
                localStorage.setItem(
                    "capsuToken",
                    token
                );

                localStorage.setItem(
                    "capsuUser",
                    JSON.stringify(user)
                );


                /* -----------------------------------------
                   ROLE
                ----------------------------------------- */

                const meetingRedirect = new URLSearchParams(window.location.search).get("redirect") || "";
                if (meetingRedirect.startsWith("/meeting/") && !meetingRedirect.startsWith("//")) {
                    window.location.replace(meetingRedirect);
                    return;
                }

                const role =
                    String(
                        user.role || ""
                    ).toLowerCase();


                /* -----------------------------------------
                   ADMIN
                ----------------------------------------- */

                if (role === "admin") {

                    window.location.href =
                        "/admin/admin.html";

                    return;
                }


                /* -----------------------------------------
                   FACULTY
                ----------------------------------------- */

                if (role === "faculty") {

                    window.location.href =
                        "/faculty/faculty.html";

                    return;
                }


                /* -----------------------------------------
                   STUDENT
                ----------------------------------------- */

                if (role === "student") {

                    window.location.href =
                        "/student/student.html";

                    return;
                }


                /* -----------------------------------------
                   STAFF
                ----------------------------------------- */

                if (role === "staff") {

                    window.location.href =
                        "/staff/staff.html";

                    return;
                }


                /* -----------------------------------------
                   MODERATOR
                ----------------------------------------- */

                if (role === "moderator") {

                    window.location.href =
                        "/moderator/moderator.html";

                    return;
                }


                /* -----------------------------------------
                   DEFAULT
                ----------------------------------------- */

                window.location.href =
                    "/dashboard.html";

            } catch (error) {

                console.error(
                    "Login error:",
                    error
                );

                showError(
                    error.message ||
                    "Unable to sign in."
                );

            } finally {

                setLoading(false);

            }

        }
    );

}


/* =========================================================
   ENTER KEY SUPPORT
   ========================================================= */

if (usernameInput) {

    usernameInput.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter"
            ) {

                event.preventDefault();

                passwordInput.focus();

            }

        }
    );

}


/* =========================================================
   REMOVE ERROR WHEN USER TYPES
   ========================================================= */

if (usernameInput) {

    usernameInput.addEventListener(
        "input",
        clearError
    );

}


if (passwordInput) {

    passwordInput.addEventListener(
        "input",
        clearError
    );

}