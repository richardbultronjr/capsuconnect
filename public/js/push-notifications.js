(() => {
  "use strict";
  const API = "https://capsuconnect-api.onrender.com/api";
  const token = () => localStorage.getItem("capsuToken") || localStorage.getItem("token") || sessionStorage.getItem("capsuToken") || "";
  function decodeKey(value) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (char) => char.charCodeAt(0));
  }
  async function enablePush() {
    if (!token()) { alert("Please sign in before enabling phone notifications."); return; }
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      alert("This browser does not support push notifications. Try installing CAPSU Connect or use a supported browser."); return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") { alert("Notification permission was not granted. Enable notifications in your browser settings."); return; }
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      const keyResponse = await fetch(`${API}/notifications/public-key`, { headers: { Authorization: `Bearer ${token()}` } });
      const keyData = await keyResponse.json();
      if (!keyResponse.ok || !keyData.publicKey) throw new Error(keyData.message || "Push notifications are not configured yet.");
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(keyData.publicKey) });
      const response = await fetch(`${API}/notifications/subscribe`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` }, body: JSON.stringify({ subscription: subscription.toJSON() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to enable notifications.");
      alert("Phone notifications are now enabled on this device.");
    } catch (error) { console.error("Push notification setup failed:", error); alert(error.message || "Unable to enable phone notifications."); }
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch((error) => console.warn("Service worker registration failed:", error));
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cc-push-enable";
    button.textContent = "Enable phone notifications";
    button.title = "Receive meeting and announcement notifications on this device";
    button.addEventListener("click", enablePush);
    document.body.appendChild(button);
  });
})();
