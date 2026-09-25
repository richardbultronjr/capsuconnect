async function loadRoles() {

    const response =
        await fetch(
            "/api/roles"
        );

    const data =
        await response.json();


    const container =
        document.getElementById(
            "roles"
        );


    container.innerHTML = "";


    data.roles.forEach(
        role => {

            container.innerHTML += `

                <div class="admin-card">

                    <h2>
                        ${role.role}
                    </h2>

                    <p>
                        Users:
                        ${role.user_count}
                    </p>

                </div>

            `;

        }
    );

}


function logout() {

    localStorage.clear();

    window.location.href =
        "/login.html";
}


loadRoles();