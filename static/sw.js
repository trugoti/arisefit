const CACHE = "arisefit-v13";
/*
 * Precache só same-origin. CDNs (Tailwind, jQuery, Font Awesome, Google Fonts) no addAll
 * falham com CORS no install do SW e quebram o registo ("Failed to fetch").
 * Esses ficheiros continuam a carregar normalmente a partir do <head> da página.
 */
const SHELL = [
  "/static/modules/ui.js",
  "/static/modules/timer.js",
  "/static/modules/difficulty.js",
  "/static/modules/warmup.js",
  "/static/modules/notifications.js",
  "/static/modules/records.js",
  "/static/modules/streak_calendar.js",
  "/static/modules/skilltree.js",
  "/static/modules/dashboard.js",
  "/static/modules/missions.js",
  "/static/modules/achievements.js",
  "/static/modules/leaderboard.js",
  "/static/modules/workout.js",
  "/static/modules/guided.js",
  "/static/app.js",
  "/static/logo-arise.png",
  "/static/manifest.json",
];

function appOrigin() {
  try {
    return new URL(self.registration.scope).origin;
  } catch {
    return new URL(self.location.href).origin;
  }
}

self.addEventListener("install", e => {
  /* Sem skipWaiting aqui: atualizações ficam em "waiting" até o app pedir (evita reload surpresa). */
  e.waitUntil(
    caches
      .open(CACHE)
      .then(async (c) => {
        /* addAll falha por completo se um URL falhar — instalamos um a um. */
        for (const url of SHELL) {
          try {
            await c.add(url);
          } catch (err) {
            console.warn("[SW] precache ignorado:", url, err && err.message);
          }
        }
      })
      .catch(err => console.warn("[SW] install:", err && err.message))
  );
});

self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);

  /*
   * Não interceptar outros domínios. Importante: NÃO usar respondWith(fetch(...)) aqui —
   * o fetch corre no contexto do SW e falha CORS para muitos CDNs (ex. Tailwind).
   * Sem respondWith(), o pedido segue o fluxo normal do browser (como sem SW).
   */
  if (url.origin !== appOrigin()) {
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    e.respondWith(fetch(e.request));
    return;
  }

  /* Fragmentos de aba: sempre rede (evita HTML de aba desatualizado no cache). */
  if (url.pathname.startsWith("/partial/")) {
    e.respondWith(fetch(e.request));
    return;
  }

  /* Página principal: rede primeiro (layout/CSS/HTML sempre atuais); fallback offline. */
  if (e.request.mode === "navigate" || e.request.destination === "document") {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          if (res && res.ok && (url.pathname === "/" || url.pathname === "")) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(e.request).then(r => r || caches.match("/")))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request)
        .then(res => {
          if (
            res &&
            res.status === 200 &&
            res.type !== "opaque" &&
            url.origin === appOrigin()
          ) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => {
          if (e.request.mode === "navigate" || e.request.destination === "document") {
            return caches.match("/");
          }
          return new Response("", { status: 503, statusText: "Network error" });
        });
    })
  );
});
