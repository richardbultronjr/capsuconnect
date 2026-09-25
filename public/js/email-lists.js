async function loadDomains() {

    const response =
        await fetch(
            "/api/email-lists/domains"
        );

    const data =
        await response.json();


    const container =
        document.getElementById(
            "domains"
        );


    container.innerHTML =
        data.domains.map(
            domain => `

                <div class="admin-card">

                    <h3>
                        ${domain.domain}
                    </h3>

                    <p>
                        ${domain.description || ""}
                    </p>

                    <p>
                        Type:
                        ${domain.account_type}
                    </p>

                    <p>
                        Allowed:
                        ${domain.is_allowed
                            ? "Yes"
                            : "No"}
                    </p>

                </div>

            `
        ).join("");

}


async function loadEmails() {

    const response =
        await fetch(
            "/api/email-lists"
        );

    const data =
        await response.json();


    const container =
        document.getElementById(
            "emails"
        );


    container.innerHTML = `

        <table
            border="1"
            cellpadding="10"
            cellspacing="0"
            width="100%"
        >

            <tr>

                <th>
                    Email
                </th>

                <th>
                    Name
                </th>

                <th>
                    Type
                </th>

                <th>
                    Verified
                </th>

                <th>
                    Invited
                </th>

            </tr>

            ${
                data.emails.map(
                    email => `

                    <tr>

                        <td>
                            ${email.email}
                        </td>

                        <td>
                            ${email.name || ""}
                        </td>

                        <td>
                            ${email.account_type}
                        </td>

                        <td>
                            ${email.verified
                                ? "Yes"
                                : "No"}
                        </td>

                        <td>
                            ${email.invited
                                ? "Yes"
                                : "No"}
                        </td>

                    </tr>

                    `
                ).join("")
            }

        </table>

    `;

}


function logout() {

    localStorage.clear();

    window.location.href =
        "/login.html";
}


loadDomains();

loadEmails();