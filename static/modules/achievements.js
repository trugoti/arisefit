/* ── Achievements ── */

async function loadAchievements() {
  try {
    const achs = await API.get(`/api/achievements/${S.userId}`);
    renderAchievements(achs);
  } catch {}
}

function renderAchievements(achs) {
  const html = achs.map(a => `
    <div class="ach-badge ${a.unlocked ? "unlocked" : "locked"}" title="${a.description}">
      <p style="font-size:1.75rem;margin-bottom:.3rem">${a.icon}</p>
      <p style="font-size:.68rem;font-weight:600;color:${a.unlocked ? "#F59E0B" : "#556080"};
                overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${a.title}</p>
      ${a.unlocked
        ? `<p style="font-size:.62rem;color:#4ADE80;margin-top:2px">+${a.reward_xp} XP</p>`
        : `<p style="font-size:.62rem;color:#4B5563;margin-top:2px">🔒</p>`}
    </div>`).join("");
  $("#achievements-grid").html(html);
}
