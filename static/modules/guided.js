/* ── Guided workout session ── */

function startGuidedSession(session) {
  // Feature 2: run warm-up first, then enter session
  runWarmup(() => _enterGuidedSession(session));
}

function _enterGuidedSession(session) {
  S.guidedQueue = session.exercises.map(ex => ({
    exerciseData: S.exercises.find(e => e.id == ex.exercise_id) ||
                  { id: ex.exercise_id, name: ex.name, icon: "💪", base_xp: 10, variations: [ex.variation] },
    variation:    ex.variation,
    sets:         ex.sets,
    target_reps:  ex.target_reps,
  }));
  S.guidedIndex = 0;
  S.guidedMode  = true;
  S.sessionXP   = 0;
  S.sessionSets = [];
  S.sessionSetsAll = [];

  $("#guided-focus").text(session.focus || "Dungeon Guiada");
  $("#guided-header").removeClass("hidden");
  updateGuidedProgress();
  loadGuidedExercise(0);
  switchTab("workout");
  $("#skill-tree-section, #exercise-selection").addClass("hidden");
  $("#workout-browser-view").addClass("hidden");
}

function updateGuidedProgress() {
  $("#guided-progress").text(`${S.guidedIndex + 1} / ${S.guidedQueue.length}`);
}

function loadGuidedExercise(idx) {
  const item = S.guidedQueue[idx];
  if (!item) { finishGuidedSession(); return; }

  S.activeExercise   = item.exerciseData;
  S.currentVariation = item.variation;
  S.currentSet       = 0;
  S.sessionSets      = [];

  const isTimed = item.exerciseData?.is_timed;
  $("#reps-input").val(item.target_reps);
  $("#reps-label").text(isTimed ? "Segundos:" : "Repetições:");
  $("#guided-target").removeClass("hidden");
  $("#target-sets").text(item.sets);
  $("#target-reps").text(item.target_reps);
  $("#target-unit").text(isTimed ? "s" : "reps");
  $("#next-guided-btn").removeClass("hidden");
  $("#finish-exercise-btn").addClass("hidden");

  const tgt = item.sets || 0;
  const hint = tgt
    ? `Faça ${tgt} série${tgt > 1 ? "s" : ""} e toque em «Registar esta série» a cada uma. No fim, use o botão azul por baixo.`
    : "Registe cada série em verde; no fim, use o botão azul por baixo.";
  $("#guided-hint").text(hint).removeClass("hidden");

  refreshActiveExercise();
  updateSetIndicators();
  updateSetsLog();
  $("#workout-session, #guided-header").removeClass("hidden");
  $("#session-complete").addClass("hidden");

  updateSkillTree(item.exerciseData.name, item.variation);
  if (typeof syncAppFabVisibility === "function") syncAppFabVisibility();
}

function finishGuidedSession() {
  S.guidedMode = false;
  $("#guided-header").addClass("hidden");
  $("#workout-session").addClass("hidden");

  const byEx = {};
  S.sessionSetsAll.forEach(s => {
    byEx[s.name] = byEx[s.name] || { icon: s.icon, sets: 0, reps: 0, is_timed: s.is_timed };
    byEx[s.name].sets++;
    byEx[s.name].reps += s.reps;
  });

  let sumHtml = "";
  for (const [name, d] of Object.entries(byEx)) {
    sumHtml += `
      <div style="display:flex;align-items:center;gap:.5rem;font-size:.85rem">
        <span>${d.icon}</span>
        <span style="flex:1;color:#EEF2FF">${name}</span>
        <span style="color:#4ADE80">${d.sets} séries · ${d.reps}${d.is_timed ? "s" : " reps"}</span>
      </div>`;
  }
  $("#session-summary").html(sumHtml || '<p style="color:#556080;font-size:.85rem">Sem dados.</p>');
  $("#session-xp-total").text(`+${S.sessionXP} XP conquistados nesta dungeon`);
  $("#session-complete").removeClass("hidden");
  if (typeof syncAppFabVisibility === "function") syncAppFabVisibility();

  // Feature 2: cool-down after session
  setTimeout(() => runCooldown(), 1500);
}
