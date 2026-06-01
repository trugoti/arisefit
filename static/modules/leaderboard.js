/* ── Leaderboard + history ── */

async function loadLeaderboard() {
  try {
    const data = await API.get(`/api/leaderboard?user_id=${S.userId || 0}`);
    renderLeaderboard(data);
  } catch {}
}

function renderLeaderboard(data) {
  const medals = ["🥇", "🥈", "🥉"];
  const rows   = data.board.map((e, i) => {
    const rs = RANKS[e.rank] || RANKS["E-Rank"];
    return `
      <div class="lb-row ${e.is_me ? "me" : ""} p-3.5 flex items-center gap-3">
        <span style="font-size:1.2rem;width:28px;text-align:center;flex-shrink:0">
          ${i < 3 ? medals[i] : `<span style="color:#556080;font-size:.85rem">${e.position}</span>`}
        </span>
        <div style="flex:1">
          <p style="font-weight:600;color:${e.is_me ? "#A78BFA" : "#EEF2FF"};font-size:.9rem">
            ${e.name}${e.is_me ? " (você)" : ""}
          </p>
          <p style="font-size:.72rem;color:${rs.color}">${e.rank}</p>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <p style="color:#60A5FA;font-weight:700;font-size:.9rem">${e.xp.toLocaleString("pt-BR")} XP</p>
          <p style="color:#F59E0B;font-size:.72rem">💎 ${e.mana}</p>
        </div>
      </div>`;
  }).join("");

  $("#leaderboard-list").html(rows || '<p style="color:#556080;font-size:.85rem;padding:1.5rem;text-align:center">Nenhum caçador registrado.</p>');

  if (data.my_position) {
    $("#my-position-text").text(`#${data.my_position} no ranking global`);
    $("#my-position-card").removeClass("hidden");
  }
}

async function loadHistory() {
  try {
    const logs = await API.get(`/api/workout-logs/${S.userId}`);
    renderHistory(logs);
    renderRecentActivity(logs.slice(0, 5));
  } catch {
    $("#history-list").html('<p style="color:#556080;text-align:center;padding:1.5rem">Erro ao carregar.</p>');
  }
}

function renderHistory(logs) {
  if (!logs.length) {
    $("#history-list").html('<p style="color:#556080;text-align:center;padding:1.5rem">Nenhuma missão registrada.</p>');
    return;
  }
  const grouped = {};
  logs.forEach(l => {
    const d = new Date(l.logged_at).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    (grouped[d] = grouped[d] || []).push(l);
  });
  let html = "";
  for (const [date, items] of Object.entries(grouped)) {
    html += `
      <div style="margin-bottom:1rem">
        <p style="font-size:.65rem;letter-spacing:.1em;text-transform:uppercase;color:#556080;margin-bottom:.4rem">${date}</p>
        <div class="sl-card overflow-hidden">`;
    items.forEach((l, i) => {
      const diffBadge = l.difficulty
        ? `<span style="font-size:.6rem;padding:.1rem .35rem;border-radius:4px;margin-left:.35rem;
                        background:${l.difficulty==="facil"?"#065F46":l.difficulty==="pesado"?"#7F1D1D":"#1E3A5F"};
                        color:${l.difficulty==="facil"?"#4ADE80":l.difficulty==="pesado"?"#FCA5A5":"#60A5FA"}">${l.difficulty}</span>`
        : "";
      html += `
        <div style="padding:.75rem 1rem;display:flex;align-items:center;gap:.75rem;${i < items.length - 1 ? "border-bottom:1px solid #1E2240" : ""}">
          <span style="font-size:1.5rem">${l.exercise_icon}</span>
          <div style="flex:1;min-width:0">
            <p style="font-weight:500;color:#EEF2FF;font-size:.85rem">${l.exercise_name}${diffBadge}</p>
            <p style="color:#556080;font-size:.72rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
              ${l.variation_used} · Série ${l.set_number} · ${l.reps} reps
            </p>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <p style="color:#4ADE80;font-size:.85rem;font-weight:600">+${l.xp_earned} XP</p>
            <p style="color:#F59E0B;font-size:.72rem">💎+${l.mana_earned}</p>
          </div>
        </div>`;
    });
    html += `</div></div>`;
  }
  $("#history-list").html(html);
}

function renderRecentActivity(logs) {
  if (!logs.length) {
    $("#recent-activity").html('<p style="color:#556080;font-size:.85rem;text-align:center;padding:.5rem">Nenhuma atividade registrada.</p>');
    return;
  }
  $("#recent-activity").html(
    logs.map(l => `
      <div style="display:flex;align-items:center;gap:.75rem">
        <span style="font-size:1.2rem">${l.exercise_icon}</span>
        <div style="flex:1;min-width:0">
          <p style="font-size:.85rem;color:#EEF2FF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
            ${l.exercise_name} · ${l.variation_used}
          </p>
          <p style="font-size:.72rem;color:#556080">${l.reps} reps · ${timeAgo(l.logged_at)}</p>
        </div>
        <span style="color:#4ADE80;font-size:.82rem;flex-shrink:0">+${l.xp_earned} XP</span>
      </div>`).join("")
  );
}

function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60)    return "agora";
  if (s < 3600)  return `${Math.floor(s / 60)}min atrás`;
  if (s < 86400) return `${Math.floor(s / 3600)}h atrás`;
  return `${Math.floor(s / 86400)}d atrás`;
}
