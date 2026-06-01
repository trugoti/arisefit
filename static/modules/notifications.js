/* ── Feature 3: PWA notifications ── */

function requestNotificationPermission() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    setTimeout(() => {
      Notification.requestPermission().then(p => {
        if (p === "granted") scheduleTrainingReminder();
      });
    }, 5000); // ask after 5s so it doesn't feel intrusive
  } else if (Notification.permission === "granted") {
    scheduleTrainingReminder();
  }
}

function scheduleTrainingReminder() {
  if (Notification.permission !== "granted") return;

  const now  = new Date();
  const next = new Date();
  next.setHours(9, 0, 0, 0); // 9:00 AM
  if (next <= now) next.setDate(next.getDate() + 1);

  const delay = next - now;
  setTimeout(() => {
    _sendTrainingNotification();
    // re-schedule for every 24h
    setInterval(_sendTrainingNotification, 24 * 60 * 60 * 1000);
  }, delay);
}

function _sendTrainingNotification() {
  if (Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return; // already using app
  const msgs = [
    "O Sistema aguarda sua entrada na dungeon. Consistência vence! ⚡",
    "Suas missões diárias estão esperando. Um passo por vez. 💎",
    "Cada série conta para sua evolução de longo prazo. Treine hoje! 🔥",
    "O Boss da semana ainda está de pé. Foque na consistência! ⚔️",
  ];
  const fallbackMsg = msgs[Math.floor(Math.random() * msgs.length)];
  const uid = localStorage.getItem("arisefit_uid");
  const token = localStorage.getItem("arisefit_token");
  if (!uid || !token) {
    new Notification("Arise Fit", { body: fallbackMsg, icon: "/static/logo-arise.png", badge: "/static/logo-arise.png" });
    return;
  }
  fetch(`/api/wellness/adherence/${uid}`, { headers: { Authorization: `Bearer ${token}` } })
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      const body = data?.plan_b_active
        ? (data.plan_b_note || "Plano B ativo: mantenha o mínimo viável hoje.")
        : fallbackMsg;
      new Notification("Arise Fit", {
        body,
        icon: "/static/logo-arise.png",
        badge: "/static/logo-arise.png",
      });
    })
    .catch(() => {
      new Notification("Arise Fit", {
        body: fallbackMsg,
        icon: "/static/logo-arise.png",
        badge: "/static/logo-arise.png",
      });
    });
}

function sendImmediateNotification(title, body) {
  if (Notification.permission !== "granted") return;
  new Notification(title, { body, icon: "/static/logo-arise.png" });
}
