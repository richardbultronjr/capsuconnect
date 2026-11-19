async function loadAnnouncements() {

    const response =
        await fetch(
            "https://capsuconnect-api.onrender.com/api/announcements"
        );


    const announcements =
        await response.json();


    const container =
        document.getElementById(
            "announcementList"
        );


    container.innerHTML = "";


    announcements.forEach(
        announcement => {

            const card =
                document.createElement(
                    "article"
                );


            card.className =
                "announcement-card";


            card.innerHTML = `

                <h3>
                    ${window.CAPSUAnnouncementFormat?.escape(announcement.title) || ""}
                </h3>

                <p>
                    ${window.CAPSUAnnouncementFormat?.render(announcement.content) || ""}
                </p>

                <small>
                    ${new Date(
                        announcement.created_at
                    ).toLocaleDateString()}
                </small>

            `;


            container.appendChild(card);

        }
    );

}


loadAnnouncements();