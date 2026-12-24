// Shows the planner's reminders and opens the right post when one is tapped. It keeps no copies of any page or data.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch {}
  const post = /^[a-z0-9]+$/.test(m.post) ? m.post : "";
  e.waitUntil(self.registration.showNotification(m.title || "Time to post", { body: m.body || "", icon: "/icon-192.png", tag: "post-" + post, data: { post } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const post = (e.notification.data || {}).post || "";
  e.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!open) return self.clients.openWindow(post ? "/#plan-post=" + post : "/#plan");
    await open.focus();
    open.postMessage({ plan: post });
  })());
});
