/* ── Wellness panel: check-ins, recovery, habits, adherence ── */

let _wellnessBound = false;

async function loadWellnessPanel() {
  try {
    const [checkins, progression, adherence] = await Promise.all([
      API.get(`/api/wellness/checkins/${S.userId}`),
      API.get(`/api/wellness/progression/${S.userId}`),
      API.get(`/api/wellness/adherence/${S.userId}`),
    ]);
    S.adherence = adherence;
    renderWellnessAdherence(adherence);
    renderWellnessMiniSummary(adherence);
    renderWellnessCheckins(checkins || []);
    renderWellnessProgression(progression || []);
  } catch {
    $("#wellness-adherence").html('<p style="color:#556080;font-size:.82rem">Sem dados de wellness ainda.</p>');
    $("#wellness-mini-adherence").html('<p style="color:#556080;font-size:.82rem">Sem resumo de wellness ainda.</p>');
    $("#wellness-mini-note").text("");
  }
}

function bindWellnessEvents() {
  if (_wellnessBound) return;
  _wellnessBound = true;

  $(document).on("click", "#save-body-checkin-btn", async function () {
    const payload = {
      weight_kg: parseFloat($("#wc-weight").val()) || null,
      waist_cm: parseFloat($("#wc-waist").val()) || null,
      energy_level: parseInt($("#wc-energy").val()) || null,
      sleep_quality: parseInt($("#wc-sleep").val()) || null,
      pain_level: parseInt($("#wc-pain").val()) || null,
      notes: ($("#wc-notes").val() || "").trim() || null,
    };
    try {
      await API.post(`/api/wellness/checkins/${S.userId}`, payload);
      toast("Check-in corporal salvo.", "📈");
      loadWellnessPanel();
    } catch {
      toast("Erro ao salvar check-in.", "❌");
    }
  });

  $(document).on("click", "#save-recovery-btn", async function () {
    const payload = {
      soreness: parseInt($("#wr-soreness").val()) || 5,
      readiness: parseInt($("#wr-readiness").val()) || 5,
      pain_area: $("#wr-pain-area").val() || "none",
    };
    try {
      const r = await API.post(`/api/wellness/recovery/${S.userId}`, payload);
      const map = { normal: "carga normal", light: "carga leve", deload: "deload" };
      toast(`Recuperação registrada: ${map[r.recommendation] || r.recommendation}.`, "🛟");
    } catch {
      toast("Erro ao registrar recuperação.", "❌");
    }
  });

  $(document).on("click", "#save-habits-btn", async function () {
    const payload = {
      protein_g: parseInt($("#wh-protein").val()) || null,
      water_ml: parseInt($("#wh-water").val()) || null,
      sleep_hours: parseFloat($("#wh-hours").val()) || null,
      steps: parseInt($("#wh-steps").val()) || null,
    };
    try {
      await API.post(`/api/wellness/habits/${S.userId}`, payload);
      toast("Hábitos do dia salvos.", "✅");
    } catch {
      toast("Erro ao salvar hábitos.", "❌");
    }
  });

  $(document).on("click", "#open-wellness-tab-btn", function () {
    if (typeof switchTab === "function") switchTab("wellness");
  });

  $(document).on("click", ".quick-fill", function () {
    const target = $(this).data("target");
    const value = $(this).data("value");
    if (!target) return;
    $(target).val(value).trigger("change");
  });
}

function renderWellnessAdherence(adherence) {
  const pct = adherence?.adherence_pct || 0;
  const note = adherence?.plan_b_note || "Sem ajustes de plano B nesta semana.";
  if (typeof updateNavBadge === "function") {
    updateNavBadge("wellness", adherence?.plan_b_active ? "!" : null);
  }
  $("#wellness-adherence").html(`
    <div style="display:flex;justify-content:space-between;font-size:.8rem;margin-bottom:.45rem">
      <span style="color:#556080">${adherence.completed_sets || 0}/${adherence.target_sets || 0} séries</span>
      <span style="color:${pct >= 70 ? "#4ADE80" : "#F59E0B"}">${pct}% aderência</span>
    </div>
    <div style="background:var(--bg-card2);height:8px;border-radius:6px;overflow:hidden">
      <div class="mission-bar-fill" style="height:100%;width:${Math.max(0, Math.min(100, pct))}%"></div>
    </div>
    <p style="color:#556080;font-size:.75rem;margin-top:.55rem">${note}</p>
  `);
}

function renderWellnessMiniSummary(adherence) {
  const pct = adherence?.adherence_pct || 0;
  const color = pct >= 70 ? "#4ADE80" : pct >= 40 ? "#F59E0B" : "#F97316";
  const note = adherence?.plan_b_active
    ? (adherence?.plan_b_note || "Plano B ativo para manter a constância.")
    : "Plano semanal dentro do esperado.";

  $("#wellness-mini-adherence").html(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:.6rem">
      <span style="color:#556080;font-size:.8rem">${adherence.completed_sets || 0}/${adherence.target_sets || 0} séries na semana</span>
      <span style="color:${color};font-size:.85rem;font-weight:700">${pct}%</span>
    </div>
    <div style="background:var(--bg-card2);height:8px;border-radius:6px;overflow:hidden;margin-top:.45rem">
      <div class="mission-bar-fill" style="height:100%;width:${Math.max(0, Math.min(100, pct))}%"></div>
    </div>
  `);
  $("#wellness-mini-note").text(note);
}

function renderWellnessCheckins(checkins) {
  if (!checkins.length) {
    $("#wellness-checkins").html('<p style="color:#556080;font-size:.82rem">Sem check-ins semanais ainda.</p>');
    return;
  }
  $("#wellness-checkins").html(
    checkins.slice(0, 6).map(c => `
      <div style="display:flex;justify-content:space-between;gap:.5rem;padding:.35rem 0;border-bottom:1px solid #1E2240;font-size:.78rem">
        <span style="color:#60A5FA">${c.week_start}</span>
        <span style="color:#EEF2FF">${c.weight_kg ?? "—"} kg</span>
        <span style="color:#EEF2FF">${c.waist_cm ?? "—"} cm</span>
        <span style="color:#556080">Energia ${c.energy_level ?? "—"}/10</span>
      </div>
    `).join("")
  );
}

function renderWellnessProgression(rows) {
  if (!rows.length) {
    $("#wellness-progression").html('<p style="color:#556080;font-size:.82rem">Sem dados de progressão técnica ainda.</p>');
    return;
  }
  $("#wellness-progression").html(
    rows.slice(0, 8).map(r => `
      <div style="display:flex;justify-content:space-between;gap:.5rem;padding:.35rem 0;border-bottom:1px solid #1E2240;font-size:.78rem">
        <span style="color:#EEF2FF">${r.variation}</span>
        <span style="color:#556080">${r.good_sessions}/${r.total_sessions} boas</span>
        <span style="color:${r.recommend_next ? "#4ADE80" : "#F59E0B"}">${r.recommend_next ? "Pronto p/ evoluir" : "Mantenha variação"}</span>
      </div>
    `).join("")
  );
}
