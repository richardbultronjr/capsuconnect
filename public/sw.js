self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = { body: event.data?.text() || "You have a new CAPSU Connect notification." }; }
  const title = data.title || "CAPSU Connect";
  const options = {
    body: data.body || "You have a new notification.",
    icon: data.icon || "/assets/capsu-logo.png",
    badge: data.badge || "/assets/capsu-logo.png",
    tag: data.tag || "capsu-connect",
    data: { url: data.url || "/student-login.html" },
    renotify: true
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/student-login.html", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  })());
});
