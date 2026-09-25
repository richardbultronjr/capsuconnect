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

                    localStorage.removeItem(
                        "capsu_user"
                    );

                    localStorage.removeItem(
                        "capsu_token"
                    );

                    window.location.href =
                        "/login.html";

                }
            );

        }

    }
);