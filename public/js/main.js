document.addEventListener(
    "DOMContentLoaded",
    () => {

        const logoutButton =
            document.getElementById(
                "logoutButton"
            );


        if (logoutButton) {

            logoutButton.addEventListener(
                "click",
                () => {

                    const keys = ["capsuToken", "capsu_token", "token", "authToken", "accessToken", "jwt", "jwtToken", "capsuUser", "capsu_user", "user", "currentUser", "capsuRole", "role"];
                    for (const storage of [localStorage, sessionStorage]) {
                        for (const key of keys) storage.removeItem(key);
                    }
                    window.location.replace("/login.html");

                }
            );

        }

    }
);