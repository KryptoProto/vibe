// Shows reminders and opens the page when one is tapped. It keeps no copies of any page or data.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || "Reminder", { body: m.body || "", icon: "/icon-192.png", tag: "daily" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!open) return self.clients.openWindow("/#today");
    await open.focus();
    open.postMessage({ open: "today" });
  })());
});
