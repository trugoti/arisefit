/* ── Feature 4: Personal Records ── */

async function loadPersonalRecords() {
  try {
    S.personalRecords = await API.get(`/api/personal-records/${S.userId}`);
    renderPersonalRecords();
  } catch {
    S.personalRecords = [];
  }
}

function renderPersonalRecords() {
  const prs = S.personalRecords || [];
  if (!prs.length) {
    $("#pr-list").html('<p style="color:#556080;font-size:.82rem;text-align:center;padding:.75rem">Nenhum recorde ainda. Complete suas primeiras séries!</p>');
    return;
  }
  const html = prs.map(r => `
    <div style="display:flex;align-items:center;gap:.6rem;padding:.4rem 0;border-bottom:1px solid var(--border)">
      <span style="font-size:1.2rem">${r.exercise_icon}</span>
      <div style="flex:1;min-width:0">
        <p style="font-size:.82rem;font-weight:500;color:#EEF2FF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.exercise_name}</p>
        <p style="font-size:.7rem;color:#556080">${r.variation_used}</p>
      </div>
      <div style="text-align:right;flex-shrink:0">
        <p style="font-size:.9rem;font-weight:700;color:#F59E0B">${r.max_reps} reps</p>
        <p style="font-size:.65rem;color:#556080">🏆 PR</p>
      </div>
    </div>`).join("");
  $("#pr-list").html(html);
}

function checkNewRecord(exerciseName, reps) {
  const prs = S.personalRecords || [];
  const existing = prs.find(r => r.exercise_name === exerciseName);
  if (!existing || reps > existing.max_reps) {
    if (existing) existing.max_reps = reps;
    showPRToast(exerciseName, reps);
    // Refresh PR list after a short delay
    setTimeout(loadPersonalRecords, 500);
  }
}

function showPRToast(exerciseName, reps) {
  const $t = $(`
    <div class="fixed z-50 arise-in" style="top:1rem;left:50%;transform:translateX(-50%)">
      <div class="sl-card-glow px-5 py-3 flex items-center gap-3"
           style="border-color:#F59E0B;box-shadow:0 0 20px rgba(245,158,11,.3)">
        <span style="font-size:1.5rem">🏆</span>
        <div>
          <p style="font-size:.65rem;color:#F59E0B;letter-spacing:.1em;text-transform:uppercase">NOVO RECORDE PESSOAL!</p>
          <p style="font-weight:700;color:#EEF2FF">${exerciseName}</p>
          <p style="font-size:.75rem;color:#4ADE80">${reps} repetições 🔥</p>
        </div>
      </div>
    </div>`);
  $("body").append($t);
  setTimeout(() => $t.fadeOut(400, () => $t.remove()), 4000);
}
