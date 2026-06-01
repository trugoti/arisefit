/* ── Workout: set logging, indicators, free workout ── */

function startFreeWorkout(exerciseId, variation) {
  const ex = S.exercises.find(e => e.id == exerciseId);
  if (!ex) return;

  S.activeExercise   = ex;
  S.currentVariation = variation;
  S.currentSet       = 0;
  S.sessionSets      = [];
  S.sessionSetsAll   = [];
  S.guidedMode       = false;

  $("#guided-target, #next-guided-btn").addClass("hidden");
  $("#guided-hint").addClass("hidden");
  $("#finish-exercise-btn").removeClass("hidden");
  $("#reps-label").text(ex.is_timed ? "Segundos:" : "Repetições:");
  $("#session-action-hint").text(
    ex.is_timed
      ? "Quando cumprir o tempo desta série com boa forma, ajuste os segundos se precisar e confirme em baixo."
      : "Quando terminar esta série com boa forma, ajuste as repetições e confirme em baixo."
  );
  refreshActiveExercise();
  updateSetIndicators();
  updateSetsLog();
  $("#exercise-selection, #session-complete").addClass("hidden");
  $("#workout-browser-view").addClass("hidden");
  $("#workout-session").removeClass("hidden");
  updateSkillTree(ex.name, variation);
  if (typeof syncAppFabVisibility === "function") syncAppFabVisibility();
}

function refreshActiveExercise() {
  const ex  = S.activeExercise;
  const idx = (ex.variations || []).indexOf(S.currentVariation);
  $("#active-exercise-icon").text(ex.icon || "💪");
  $("#active-exercise-name").text(ex.name);
  $("#active-variation").text(
    `${S.currentVariation}${idx >= 0 ? ` (${idx + 1}/${ex.variations.length})` : ""}`
  );
}

async function completeSet() {
  if (S.timerRunning) { toast("Aguarde o descanso terminar.", "⏳"); return; }
  const reps = parseInt($("#reps-input").val()) || 10;
  const ex   = S.activeExercise;

  $("#complete-set-btn").prop("disabled", true);
  try {
    const res = await API.post("/api/workout-logs", {
      user_id:        parseInt(S.userId),
      exercise_id:    ex.id,
      reps,
      variation_used: S.currentVariation,
      set_number:     S.currentSet + 1,
    });

    S.currentSet++;
    const setLog = { set: S.currentSet, reps, xp: res.xp_earned, name: ex.name, icon: ex.icon || "💪", is_timed: ex.is_timed };
    S.sessionSets.push(setLog);
    S.sessionSetsAll.push(setLog);
    S.sessionXP += res.xp_earned;

    S.user.xp   = res.total_xp;
    S.user.mana = res.total_mana;
    S.user.rank = res.rank;

    updateSetIndicators();
    updateSetsLog();
    refreshStatus();
    floatGain(res.xp_earned, res.mana_earned);

    if (res.rank_up) showAriseModal(res.new_rank);

    (res.new_achievements || []).forEach(a => setTimeout(() => showAchievementToast(a), 500));

    toast(`+${res.xp_earned} XP · 💎 +${res.mana_earned} (consistência > pressa)`, "✅");
    startRestTimer();

    // Feature 1: difficulty popup
    if (res.log_id) showDifficultyPopup(res.log_id);

    // Feature 4: personal record check
    checkNewRecord(ex.name, reps);

    // Feature 7: boss defeat check
    tryDefeatBoss();

    // Refresh missions progress
    loadMissions();

    if (S.guidedMode) {
      const target = S.guidedQueue[S.guidedIndex]?.sets || 999;
      if (S.currentSet >= target) $("#next-guided-btn").css("animation", "none").addClass("arise-in");
    }
  } catch {
    toast("Erro ao registrar série.", "❌");
  } finally {
    $("#complete-set-btn").prop("disabled", false);
  }
}

function updateSetIndicators() {
  let html = "";
  for (let i = 0; i < Math.max(5, S.currentSet); i++) {
    const done = i < S.currentSet;
    html += `<div style="width:32px;height:32px;border-radius:50%;border:2px solid ${done ? "#059669" : "#1E2240"};
                          background:${done ? "#065F46" : "transparent"};display:flex;align-items:center;
                          justify-content:center;font-size:.75rem;font-weight:700;color:${done ? "#fff" : "#4B5563"};
                          transition:all .2s">
               ${done ? "✓" : i + 1}
             </div>`;
  }
  $("#sets-indicators").html(html);
}

function updateSetsLog() {
  if (!S.sessionSets.length) {
    $("#sets-list").html('<p style="color:#556080;font-size:.85rem">Nenhuma série ainda.</p>');
    return;
  }
  $("#sets-list").html(
    S.sessionSets.map(s => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:.4rem 0;
                  border-bottom:1px solid #1E2240;font-size:.85rem">
        <span style="color:#556080">Série ${s.set}</span>
        <span style="color:#EEF2FF;font-weight:600">${s.reps}${s.is_timed ? "s" : " reps"}</span>
        <span style="color:#4ADE80">+${s.xp} XP</span>
      </div>`).join("")
  );
}
