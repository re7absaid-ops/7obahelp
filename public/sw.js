// 7oba service worker: makes the app installable. It caches nothing and never touches auth or data requests.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request));
});

// Web Push: show the reminder and open the app when tapped
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.title || "7oba", {
    body: d.body || "", tag: d.tag, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url: d.url || "/ar/app", step: d.step || null }, dir: "auto",
    actions: Array.isArray(d.actions) ? d.actions.slice(0, 2) : [],
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const act = e.action;
  const step = e.notification.data && e.notification.data.step;
  if ((act === "s60" || act === "s1440") && step) {
    // Snooze straight from the notification, without opening the app
    e.waitUntil(fetch("/api/snooze", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ step, minutes: act === "s60" ? 60 : 1440 }),
    }).catch(() => {}));
    return;
  }
  const url = (e.notification.data && e.notification.data.url) || "/ar/app";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if (c.url.includes("/app") && "focus" in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
