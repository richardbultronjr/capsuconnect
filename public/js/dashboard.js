async function loadAnnouncements() {

    const container =
        document.getElementById(
            "announcementList"
        );

    const count =
        document.getElementById(
            "announcementCount"
        );


    try {

        const response =
            await fetch(
                "https://capsuconnect-api.onrender.com/api/announcements"
            );


        const data =
            await response.json();


        if (!data.success) {

            throw new Error(
                data.message
            );

        }


        const announcements =
            data.announcements || [];


        count.textContent =
            announcements.length;


        if (
            announcements.length === 0
        ) {

            container.innerHTML = `
                <div class="empty-state">
                    No announcements available.
                </div>
            `;

            return;

        }


        container.innerHTML =
            announcements
                .slice(0, 5)
                .map(
                    announcement => `

                    <article
                        class="announcement-item"
                    >

                        <h4>
                            ${escapeHtml(
                                announcement.title
                            )}
                        </h4>

                        <p>
                            ${escapeHtml(
                                announcement.content
                            )}
                        </p>

                        <div
                            class="announcement-meta"
                        >

                            <span>
                                ${
                                    announcement.author ||
                                    "CAPSU Connect"
                                }
                            </span>

                            <span>
                                ${formatDate(
                                    announcement.created_at
                                )}
                            </span>

                        </div>

                    </article>

                `
                )
                .join("");


    } catch (error) {

        console.error(error);

        container.innerHTML = `
            <div class="empty-state">
                Unable to load announcements.
            </div>
        `;

    }

}


function escapeHtml(value) {

    const div =
        document.createElement("div");

    div.textContent =
        value || "";

    return div.innerHTML;

}


function formatDate(date) {

    if (!date) {
        return "";
    }

    return new Date(date)
        .toLocaleDateString();

}


function loadUser() {

    const stored =
        localStorage.getItem(
            "capsu_user"
        );


    if (!stored) {
        return;
    }


    try {

        const user =
            JSON.parse(stored);


        const name =
            `${user.first_name || ""} ${
                user.last_name || ""
            }`.trim();


        const headerName =
            document.getElementById(
                "headerUserName"
            );


        if (headerName && name) {

            headerName.textContent =
                name;

        }

    } catch (error) {

        console.error(error);

    }

}


loadAnnouncements();

loadUser();