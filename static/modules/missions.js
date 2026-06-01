/* ── Missions + Feature 7: Weekly Boss ── */

async function loadMissions() {
  try {
    const missions = await API.get(`/api/missions/${S.userId}`);
    renderMissions(missions);
  } catch {
    $("#missions-list").html('<p style="color:#556080;font-size:.85rem;text-align:center;padding:1.5rem">Erro ao carregar missões.</p>');
  }
}

function renderMissions(missions) {
  const pending = missions.filter(m => !m.completed).length;
  if (typeof updateNavBadge === "function") updateNavBadge("missions", pending || null);
  const html = missions.map(m => {
    const done = m.completed;
    return `
      <div class="sl-card p-4" style="border-color:${done ? "#065F46" : "var(--border)"}">
        <div style="display:flex;align-items:flex-start;gap:.75rem;margin-bottom:.75rem">
          <span style="font-size:1.5rem">${m.icon}</span>
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:.5rem">
              <p style="font-weight:600;color:${done ? "#4ADE80" : "#EEF2FF"};font-size:.9rem">${m.title}</p>
              ${done ? '<span style="background:#065F46;color:#4ADE80;font-size:.65rem;padding:.15rem .45rem;border-radius:6px;font-weight:700">✓ COMPLETA</span>' : ""}
            </div>
            <p style="color:#556080;font-size:.78rem;margin-top:.15rem">${m.desc}</p>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <p style="color:#F59E0B;font-size:.78rem;font-weight:600">+${m.reward_xp} XP</p>
            <p style="color:#1E88E5;font-size:.72rem">💎 +${m.reward_mana}</p>
          </div>
        </div>
        <div style="background:var(--bg-card2);border-radius:6px;height:8px;overflow:hidden">
          <div class="mission-bar-fill" style="height:100%;width:${m.percentage}%"></div>
        </div>
        <p style="font-size:.72rem;color:#556080;margin-top:.35rem;text-align:right">
          ${m.progress} / ${m.target}
        </p>
      </div>`;
  }).join("");
  $("#missions-list").html(html || '<p style="color:#556080;font-size:.85rem;text-align:center;padding:1.5rem">Nenhuma missão disponível.</p>');
}

/* ── Weekly Boss ── */

async function loadWeeklyBoss() {
  try {
    const boss = await API.get(`/api/weekly-boss/${S.userId}`);
    renderWeeklyBoss(boss);
  } catch {
    $("#boss-card").addClass("hidden");
  }
}

function renderWeeklyBoss(boss) {
  const pct    = boss.percentage || 0;
  const beaten = boss.defeated;

  const bossColor = beaten ? "#4ADE80" : pct >= 75 ? "#F59E0B" : pct >= 50 ? "#A855F7" : "#EF4444";

  const html = `
    <div class="sl-card p-5" style="border-color:${bossColor}44;background:linear-gradient(135deg,#0D0010,#0A0A0F)">
      <p class="sys-header mb-3">[ BOSS SEMANAL ]</p>
      <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1rem">
        <div style="width:60px;height:60px;border-radius:14px;background:var(--bg-card2);border:2px solid ${bossColor};
                    display:flex;align-items:center;justify-content:center;font-size:2rem;flex-shrink:0;
                    ${beaten ? "" : "animation:s-pulse 2s ease-in-out infinite"}">
          ${boss.boss_icon}
        </div>
        <div style="flex:1">
          <p class="cinzel font-bold text-white" style="font-size:1rem">${boss.boss_name}</p>
          <p style="color:#556080;font-size:.75rem;margin-top:.15rem">
            ${beaten
              ? '<span style="color:#4ADE80">✓ DERROTADO</span>'
              : `${boss.current_sets} / ${boss.target_sets} séries`}
          </p>
        </div>
        ${beaten
          ? `<div style="text-align:right"><p style="color:#4ADE80;font-size:.8rem;font-weight:600">+${boss.bonus_xp} XP</p><p style="color:#F59E0B;font-size:.7rem">Bônus recebido!</p></div>`
          : `<div style="text-align:right"><p style="color:#F59E0B;font-size:.8rem;font-weight:600">+${boss.bonus_xp} XP</p><p style="color:#556080;font-size:.7rem">Bônus ao vencer</p></div>`}
      </div>
      ${!beaten ? `
        <div style="background:var(--bg-card2);border-radius:6px;height:10px;overflow:hidden;margin-bottom:.5rem">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,${pct>=75?"#F59E0B":"#7B1FA2"},${bossColor});border-radius:6px;transition:width .5s"></div>
        </div>
        <p style="font-size:.72rem;color:#556080;text-align:right">${pct}% — ${boss.target_sets - boss.current_sets} séries restantes</p>
      ` : ""}
    </div>`;

  $("#boss-card").html(html).removeClass("hidden");
}

async function tryDefeatBoss() {
  try {
    const result = await API.post(`/api/weekly-boss/${S.userId}/defeat`);
    if (result.defeated) {
      showBossDefeatModal(result);
      S.user.xp   = result.total_xp;
      S.user.rank = result.rank;
      refreshStatus();
      loadWeeklyBoss();
    } else {
      loadWeeklyBoss(); // refresh progress
    }
  } catch {}
}

function showBossDefeatModal(result) {
  const $m = $(`
    <div class="fixed inset-0 flex items-center justify-center z-50 p-4"
         style="background:rgba(0,0,0,.92)">
      <div class="sl-card p-8 text-center max-w-sm w-full arise-in"
           style="border-color:#F59E0B;box-shadow:0 0 50px rgba(245,158,11,.3)">
        <p class="sys-header mb-3">[ BOSS DERROTADO ]</p>
        <p style="font-size:4rem;margin-bottom:.5rem">👑</p>
        <p class="cinzel text-2xl font-black text-white mb-2">VITÓRIA!</p>
        <p style="color:#F59E0B;font-size:1.2rem;font-weight:700;margin-bottom:.5rem">+${result.bonus_xp_awarded} XP</p>
        <p style="color:#556080;font-size:.85rem;margin-bottom:1.5rem">
          O boss da semana foi derrotado. Evolução consistente desbloqueada! 💎
        </p>
        <button class="btn-primary w-full boss-close">Continuar ⚔️</button>
      </div>
    </div>`);
  $("body").append($m);
  $m.on("click", ".boss-close", () => $m.remove());
}
