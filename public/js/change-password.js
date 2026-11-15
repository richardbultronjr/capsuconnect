(() => {
  "use strict";
  const token = sessionStorage.getItem("capsuPasswordChangeToken");
  const errorEl = document.getElementById("passwordChangeError");
  const form = document.getElementById("changeInitialPasswordForm");
  const role = sessionStorage.getItem("capsuPasswordChangeRole") || "student";
  if (!token) { errorEl.textContent = "Temporary sign-in session missing. Return to login to begin again."; form.querySelector("button").disabled = true; return; }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const new_password = document.getElementById("newPassword").value;
    const confirm_password = document.getElementById("confirmPassword").value;
    const button = document.getElementById("changePasswordButton");
    errorEl.textContent = "";
    if (new_password !== confirm_password) { errorEl.textContent = "Passwords do not match."; return; }
    button.disabled = true;
    try {
      const response = await fetch("https://capsuconnect-api.onrender.com/api/auth/change-initial-password", {
        method: "POST", headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ new_password, confirm_password })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Password update failed.");
      sessionStorage.removeItem("capsuPasswordChangeToken");
      sessionStorage.removeItem("capsuPasswordChangeRole");
      localStorage.setItem("capsuToken", data.token);
      localStorage.setItem("token", data.token);
      localStorage.setItem("capsuUser", JSON.stringify(data.user));
      localStorage.setItem("user", JSON.stringify(data.user));
      const invite = new URLSearchParams(location.search).get("redirect") || "";
      const url = /^\/meeting\/[A-Za-z0-9_-]{1,128}(?:\?[^#]*)?$/.test(invite) ? invite :
        (role === "admin" || role === "staff" ? "/admin/admin.html" : role === "faculty" ? "/faculty/faculty.html" : "/student/student.html");
      window.location.replace(url);
    } catch (error) { errorEl.textContent = error.message || "Unable to change password."; button.disabled = false; }
  });
})();
