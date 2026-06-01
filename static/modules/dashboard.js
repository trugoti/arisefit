/* ── Dashboard: status panel, weekly plan, today's session ── */

function refreshStatus() {
  const u = S.user;
  if (!u) return;
  const rs = RANKS[u.rank] || RANKS["E-Rank"];

  $("#mana-count").text(u.mana);
  $("#rank-badge").text(u.rank).css("color", rs.color).css("border-color", rs.color + "55");

  $("#dashboard-rank").text(u.rank).attr("class", `cinzel text-4xl font-black ${rs.cls}`);
  $("#dashboard-xp").text(u.xp.toLocaleString("pt-BR"));
  $("#xp-current").text(`${u.xp} XP`);
  $("#xp-next").text(u.next_rank ? `${u.xp_to_next} XP para o próximo rank (${u.next_rank})` : "★ RANK MÁXIMO");

  const bar = $("#xp-bar");
  bar.css("width", `${u.xp_progress}%`)
     .attr("class", `${rs.bar}`)
     .css({ height: "100%", "border-radius": "6px", transition: "width .7s ease" });

  $("#stat-mana").text(u.mana);
  $("#stat-streak").text(u.streak || 0);
  $("#stat-sets").text(u.total_sets || 0);
}

async function loadWeeklyPlan() {
  try {
    S.weeklyPlan = await API.get(`/api/weekly-plan/${S.userId}`);
    renderWeeklyPlan();
  } catch {
    renderTodayState("no-assess");
  }
}

function normDay(d) {
  const m = {
    "segunda": "segunda", "segunda-feira": "segunda",
    "terça": "terca", "terca": "terca", "terça-feira": "terca",
    "quarta": "quarta", "quarta-feira": "quarta",
    "quinta": "quinta", "quinta-feira": "quinta",
    "sexta": "sexta", "sexta-feira": "sexta",
    "sabado": "sabado", "sábado": "sabado",
    "domingo": "domingo",
  };
  return m[(d || "").toLowerCase()] || (d || "").toLowerCase();
}

function renderWeeklyPlan() {
  const plan     = S.weeklyPlan;
  const today    = new Date();
  const todayIdx = today.getDay();
  const workDays = new Set((plan?.sessions || []).map(s => normDay(s.day)));
  const phaseLabel = plan?.periodization?.phase_label || "";

  const labels = ["D", "S", "T", "Q", "Q", "S", "S"];
  let calHtml = "";
  for (let d = 0; d < 7; d++) {
    const key  = DAY_KEYS[d];
    const work = workDays.has(key);
    const isTd = d === todayIdx;
    calHtml += `
      <div style="display:flex;flex-direction:column;align-items:center;padding:.35rem .2rem;border-radius:8px;
                  background:${work ? "rgba(30,136,229,.15)" : "rgba(26,22,48,.5)"};
                  border:1px solid ${isTd ? "#1E88E5" : work ? "#1565C0" : "#1E2240"}">
        <span style="font-size:.6rem;color:#556080">${labels[d]}</span>
        <span style="font-size:.8rem;margin-top:2px">${work ? "💪" : "·"}</span>
      </div>`;
  }
  $("#week-calendar").html(calHtml);

  if (!plan) { renderTodayState("no-assess"); return; }

  const todayKey  = DAY_KEYS[todayIdx];
  const todaySess = plan.sessions.find(s => normDay(s.day) === todayKey);

  if (todaySess) {
    const name = DAYS_PT[todayIdx];
    const phaseText = phaseLabel ? ` · ${phaseLabel}` : "";
    $("#today-day-label").text(name.charAt(0).toUpperCase() + name.slice(1) + " · " + todaySess.focus + phaseText);
    renderTodaySession(todaySess);
  } else {
    const name = DAYS_PT[todayIdx];
    const phaseText = phaseLabel ? ` · ${phaseLabel}` : "";
    $("#today-day-label").text(name.charAt(0).toUpperCase() + name.slice(1) + " · Recuperação" + phaseText);
    renderTodayState("rest");
  }
}

function renderTodayState(state) {
  $("#today-no-assess, #today-rest, #today-exercises").addClass("hidden");
  if (state === "no-assess") {
    $("#today-day-label").text("Despertar Pendente");
    $("#today-no-assess").removeClass("hidden");
    setTodayPriority("assessment");
  } else if (state === "rest") {
    $("#today-rest").removeClass("hidden");
    setTodayPriority("recovery");
  }
}

function renderTodaySession(session) {
  const exHtml = session.exercises.map(ex => {
    const exData  = S.exercises.find(e => e.id == ex.exercise_id);
    const icon    = exData ? exData.icon : "💪";
    const isTimed = exData?.is_timed;
    const unit    = isTimed ? "s" : "×";
    const repsStr = isTimed ? `${ex.sets}×${ex.target_reps}s` : `${ex.sets}×${ex.target_reps}`;
    return `
      <div style="display:flex;align-items:center;gap:.6rem;padding:.4rem 0">
        <span style="font-size:1.1rem">${icon}</span>
        <div style="flex:1">
          <p style="color:#EEF2FF;font-size:.85rem;font-weight:500">${ex.name}</p>
          <p style="color:#556080;font-size:.72rem">${ex.variation} · ${repsStr}</p>
        </div>
        <button class="ex-info-btn" data-name="${ex.name}" data-var="${ex.variation}"
                style="font-size:.7rem;color:#1E88E5;cursor:pointer;padding:.25rem .5rem;
                       border-radius:6px;border:1px solid #1565C0;background:rgba(30,136,229,.08);
                       flex-shrink:0">
          <i class="fas fa-circle-info"></i>
        </button>
      </div>`;
  }).join("");

  $("#today-ex-list").html(exHtml);
  $("#today-exercises").removeClass("hidden");
  $("#start-today-btn").data("session", session);
  $("#today-rest, #today-no-assess").addClass("hidden");
  setTodayPriority("train", session);
}

function setTodayPriority(type, session = null) {
  if (type === "assessment") {
    $("#today-priority-title").text("Faça o Teste de Despertar");
    $("#today-priority-desc").text("Sem ele o sistema nao consegue definir seu foco do dia.");
    $("#today-primary-cta").text("Iniciar Teste").data("action", "open-assessment");
    return;
  }
  if (type === "recovery") {
    $("#today-priority-title").text("Dia de recuperacao ativa");
    $("#today-priority-desc").text("Registre recuperacao e habitos para manter consistencia.");
    $("#today-primary-cta").text("Abrir Wellness").data("action", "open-wellness");
    return;
  }
  const focus = session?.focus || "Treino";
  $("#today-priority-title").text(`Treino de hoje: ${focus}`);
  $("#today-priority-desc").text("Toque abaixo: o app abre o Treino e guia cada exercício. Pode ignorar a palavra «dungeon».");
  $("#today-primary-cta").text("Começar treino de hoje").data("action", "start-today");
}
