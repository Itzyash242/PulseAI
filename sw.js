/* Minimal service worker: makes PulseAI installable on Chrome. Chat and API traffic is never cached. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = e.request.url;
  if (e.request.method !== "GET" || u.includes("api.php")) return;
  e.respondWith(fetch(e.request));
});
