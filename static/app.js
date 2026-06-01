/* ─── ARISE FIT – Sistema do Caçador ── core: state, assessment, init ── */

const API = {
  authHeaders() {
    const token = localStorage.getItem("arisefit_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
  async get(path) {
    const r = await fetch(path, { headers: { ...this.authHeaders() } });
    if (r.status === 401) {
      localStorage.removeItem("arisefit_uid");
      localStorage.removeItem("arisefit_token");
    }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  async post(path, body) {
    const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...this.authHeaders() },
      body: JSON.stringify(body),
    });
    if (r.status === 401) {
      localStorage.removeItem("arisefit_uid");
      localStorage.removeItem("arisefit_token");
    }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
};

function syncAppFabVisibility() {
  const $fab = $("#app-fab");
  if (!$fab.length) return;
  if ($("#main-content").hasClass("hidden")) {
    $fab.addClass("hidden");
    return;
  }
  // Do not use :visible: #workout-session keeps inline display:flex even with .hidden,
  // so jQuery would treat it as always visible and hide the FAB incorrectly.
  const inTraining =
    !$("#workout-session").hasClass("hidden") ||
    !$("#session-complete").hasClass("hidden");
  if (inTraining) $fab.addClass("hidden");
  else $fab.removeClass("hidden");
}

function updateNavBadge(type, value) {
  const map = {
    missions: "#missions-tab-badge",
    wellness: "#wellness-tab-badge",
  };
  const id = map[type];
  if (!id) return;
  const $el = $(id);
  if (value === null || value === undefined || value === "" || value === 0 || value === false) {
    $el.addClass("hidden");
    return;
  }
  $el.text(String(value)).removeClass("hidden");
}

const RANKS = {
  "E-Rank": { color: "#9CA3AF", bar: "rank-bar-E-Rank", cls: "rc-E" },
  "D-Rank": { color: "#60A5FA", bar: "rank-bar-D-Rank", cls: "rc-D" },
  "C-Rank": { color: "#4ADE80", bar: "rank-bar-C-Rank", cls: "rc-C" },
  "B-Rank": { color: "#A855F7", bar: "rank-bar-B-Rank", cls: "rc-B" },
  "A-Rank": { color: "#F59E0B", bar: "rank-bar-A-Rank", cls: "rc-A" },
  "S-Rank": { color: "#EF4444", bar: "rank-bar-S-Rank", cls: "rc-S" },
};

const DAYS_PT  = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const DAY_KEYS = ["domingo","segunda","terca","quarta","quinta","sexta","sabado"];

const ASSESS_STEPS = [
  { label:"ETAPA 1 DE 10", key:"height_cm", type:"number", unit:"cm", min:100, max:250, default:170,
    question:"Qual é a sua altura?" },
  { label:"ETAPA 2 DE 10", key:"weight_kg", type:"number", unit:"kg", min:20,  max:300, default:70,
    question:"Qual é o seu peso atual?" },
  { label:"ETAPA 3 DE 10", key:"experience", question:"Qual é seu nível de experiência com treinos?",
    options:[
      { e:"🌱", t:"Nunca treinei",          s:"Ou comecei há menos de 1 mês",    v:"never"      },
      { e:"🏃", t:"Treino às vezes",         s:"Sem rotina definida",             v:"occasional" },
      { e:"💪", t:"Treino regularmente",     s:"Mais de 6 meses de prática",      v:"regular"    },
    ]},
  { label:"ETAPA 4 DE 10", key:"pushups", question:"Quantas flexões você consegue fazer seguidas?",
    options:[
      { e:"😅", t:"Nenhuma ainda",          s:"Ou preciso dos joelhos",          v:"none" },
      { e:"🤏", t:"1 a 5 flexões",          s:"Iniciando a jornada",             v:"1-5"  },
      { e:"👍", t:"6 a 15 flexões",         s:"Nível intermediário",             v:"6-15" },
      { e:"🔥", t:"16 ou mais",             s:"Força consolidada",               v:"16+"  },
    ]},
  { label:"ETAPA 5 DE 10", key:"pullups", question:"Como está sua barra fixa?",
    options:[
      { e:"🚫", t:"Ainda não consigo",      s:"Zero repetições",                 v:"none" },
      { e:"🤏", t:"1 a 3 repetições",       s:"Força em desenvolvimento",        v:"1-3"  },
      { e:"👍", t:"4 a 10 repetições",      s:"Bom nível de força",              v:"4-10" },
      { e:"🏆", t:"10 ou mais",             s:"Força de elite",                  v:"10+"  },
    ]},
  { label:"ETAPA 6 DE 10", key:"squats", question:"Quantos agachamentos você consegue fazer?",
    options:[
      { e:"🌱", t:"Menos de 10",            s:"Ainda desenvolvendo",             v:"less-10" },
      { e:"👍", t:"10 a 20",                s:"Base sólida",                     v:"10-20"   },
      { e:"💪", t:"Mais de 20",             s:"Pernas fortes",                   v:"20+"     },
      { e:"🦸", t:"Consigo Pistol Squat",   s:"Nível avançado",                  v:"pistol"  },
    ]},
  { label:"ETAPA 7 DE 10", key:"goal", question:"Qual é o seu objetivo principal?",
    options:[
      { e:"💪", t:"Ganhar força e músculo", s:"Ficar mais forte",               v:"strength" },
      { e:"🤸", t:"Aprender habilidades",   s:"Muscle-up, planche, etc.",       v:"skills"   },
      { e:"🔥", t:"Perder gordura",         s:"Definição corporal",             v:"fat-loss" },
      { e:"❤️", t:"Saúde e disposição",    s:"Bem-estar geral",                v:"health"   },
    ]},
  { label:"ETAPA 8 DE 10", key:"age_range", question:"Qual é a sua faixa etária?",
    options:[
      { e:"🌱", t:"Abaixo de 18 anos",      s:"Jovem em desenvolvimento",        v:"under-18" },
      { e:"⚡", t:"18 a 29 anos",            s:"Pico de performance",             v:"18-29"    },
      { e:"💪", t:"30 a 44 anos",            s:"Maturidade e força",              v:"30-44"    },
      { e:"🏆", t:"45 a 59 anos",            s:"Experiência e sabedoria",         v:"45-59"    },
      { e:"🌟", t:"60 anos ou mais",         s:"A força não tem limite de idade", v:"60+"      },
    ]},
  { label:"ETAPA 9 DE 10", key:"injuries", question:"Você tem alguma limitação física ou lesão ativa?",
    options:[
      { e:"✅", t:"Nenhuma",                s:"Sem restrições no momento",                    v:"none"     },
      { e:"🦾", t:"Ombro ou Cotovelo",       s:"Dor ou lesão nos membros superiores",         v:"shoulder" },
      { e:"🦵", t:"Joelho ou Quadril",       s:"Dor ou lesão nos membros inferiores",         v:"knee"     },
      { e:"🔙", t:"Coluna ou Lombar",        s:"Dor ou problema na coluna",                   v:"back"     },
      { e:"⚠️", t:"Múltiplas ou outras",    s:"Mais de uma área afetada ou outra condição",  v:"multiple" },
    ]},
  { label:"ETAPA 10 DE 10", key:"training_days", type:"days",
    question:"Quais dias da semana você vai treinar?" },
];

/* ── App State ── */
const S = {
  userId:   localStorage.getItem("arisefit_uid"),
  token:    localStorage.getItem("arisefit_token"),
  user:     null,
  exercises:[],
  weeklyPlan: null,
  adherence: null,
  skillTree:  {},
  personalRecords: [],

  // workout
  activeExercise:    null,
  currentVariation:  null,
  currentSet:        0,
  sessionSets:       [],
  sessionSetsAll:    [],
  sessionXP:         0,

  // guided
  guidedMode:  false,
  guidedQueue: [],
  guidedIndex: 0,

  // timer
  timerInterval: null,
  timerSecs:     60,
  timerRunning:  false,

  // assessment
  assessStep:    0,
  assessAnswers: {},
};

/* Abas carregadas sob demanda — o HTML inicial só traz stubs + dashboard + treino */
const LAZY_TAB_IDS = new Set(["activity", "oracle", "wellness", "missions", "ranking", "guide"]);
const __tabFragPromises = new Map();

async function ensureTabFragment(name) {
  if (!LAZY_TAB_IDS.has(name)) return;
  let p = __tabFragPromises.get(name);
  if (p) return p;
  const $stub = $(`#tab-${name}.tab-lazy-stub`);
  if (!$stub.length) return;

  p = (async () => {
    try {
      const r = await fetch(`/partial/tab/${encodeURIComponent(name)}`, { credentials: "same-origin" });
      if (!r.ok) throw new Error(String(r.status));
      const tpl = document.createElement("template");
      tpl.innerHTML = (await r.text()).trim();
      const root = tpl.content.querySelector(`#tab-${name}`);
      if (!root) throw new Error("partial root");
      $stub.replaceWith(root);
    } catch {
      const $s = $(`#tab-${name}.tab-lazy-stub`);
      if ($s.length) {
        const msg = $s.find(".tab-lazy-msg");
        if (msg.length) {
          msg.html(
            '<p class="text-sm" style="color:#F87171">Falha ao carregar. <button type="button" class="tab-lazy-retry" style="color:#60A5FA;background:none;border:none;cursor:pointer;padding:0;font:inherit;text-decoration:underline">Tentar</button></p>'
          );
          msg.find(".tab-lazy-retry").one("click", () => {
            __tabFragPromises.delete(name);
            msg.html(
              '<i class="fas fa-spinner fa-spin" style="font-size:1.75rem"></i><p class="text-sm" style="margin-top:.75rem">Carregando…</p>'
            );
            void ensureTabFragment(name);
          });
        }
      }
    } finally {
      __tabFragPromises.delete(name);
    }
  })();

  __tabFragPromises.set(name, p);
  return p;
}

/* ── Init ── */
$(function () {
  if (S.userId) loadUser();
  else showModal("user-modal");
  bindEvents();
});

function showModal(id) {
  const $el = $("#" + id);
  $el.removeClass("hidden");
  $el.css("display", $el.data("modalDisplay") === "block" ? "block" : "flex");
}
function hideModal(id)  { $("#" + id).addClass("hidden").css("display", "none"); }

/* ── User ── */
async function loadUser() {
  try {
    S.user = await API.get(`/api/users/${S.userId}`);
    if (!S.user.is_assessed) showAssessmentModal();
    else await enterApp();
  } catch {
    localStorage.removeItem("arisefit_uid");
    localStorage.removeItem("arisefit_token");
    S.userId = null;
    S.token = null;
    $("#app-bottom-nav, #app-fab").addClass("hidden");
    $("#nav-menu-btn").addClass("hidden");
    closeNavDrawer();
    showModal("user-modal");
  }
}

async function enterApp() {
  refreshStatus();
  await Promise.all([loadExercises(), loadWeeklyPlan(), loadAdherence()]);
  hideModal("assessment-modal");
  hideModal("user-modal");
  $("#main-content").removeClass("hidden");
  $("#app-bottom-nav, #app-fab").removeClass("hidden");
  $("#nav-menu-btn").removeClass("hidden");
  await Promise.all([...LAZY_TAB_IDS].map((id) => ensureTabFragment(id)));
  await loadHistory();
  loadMissions();
  loadWeeklyBoss();
  loadAchievements();
  loadLeaderboard();
  loadPersonalRecords();
  loadStreakCalendar();
  if (typeof loadWellnessPanel === "function") loadWellnessPanel();
  requestNotificationPermission();
  if (S.adherence?.plan_b_active && S.adherence?.plan_b_note) {
    toast(S.adherence.plan_b_note, "🧭");
  }
  syncAppFabVisibility();
}

async function loadAdherence() {
  try {
    S.adherence = await API.get(`/api/wellness/adherence/${S.userId}`);
  } catch {
    S.adherence = null;
  }
}

/* ── Menu lateral (sanduíche) ── */
function closeNavDrawer() {
  const $d = $("#nav-drawer");
  if (!$d.length) return;
  $d.removeClass("open").attr("aria-hidden", "true");
  $("#nav-menu-btn").attr("aria-expanded", "false");
  $("body").css("overflow", "");
}

function openNavDrawer() {
  const $d = $("#nav-drawer");
  if (!$d.length) return;
  $("#more-sheet, #quick-sheet").addClass("hidden");
  $d.addClass("open").attr("aria-hidden", "false");
  $("#nav-menu-btn").attr("aria-expanded", "true");
  $("body").css("overflow", "hidden");
}

/* ── Tab navigation ── */
async function switchTab(name) {
  closeNavDrawer();
  $("#more-sheet, #quick-sheet").addClass("hidden");
  await ensureTabFragment(name);
  $(".tab-content").addClass("hidden").css("display", "none");
  $(`#tab-${name}`).removeClass("hidden").css("display", "flex").css("flex-direction", "column").css("gap", "1rem");
  $(".bottom-nav-item").removeClass("active");
  const $primary = $(`.bottom-nav-item[data-tab="${name}"]`);
  if ($primary.length) $primary.addClass("active");
  else $("#bottom-nav-more").addClass("active");
  if (name === "ranking")  { loadLeaderboard(); loadHistory(); }
  if (name === "missions") { loadMissions(); loadWeeklyBoss(); loadAchievements(); }
  if (name === "activity") {
    if (typeof loadPersonalRecords === "function") loadPersonalRecords();
    if (typeof loadStreakCalendar === "function") loadStreakCalendar();
    if (typeof loadHistory === "function") loadHistory();
  }
  if ((name === "dashboard" || name === "wellness") && typeof loadWellnessPanel === "function") loadWellnessPanel();
  if (name === "workout") {
    const inSession =
      !$("#workout-session").hasClass("hidden") || !$("#session-complete").hasClass("hidden");
    if (!inSession && !S.activeExercise) $("#workout-browser-view").removeClass("hidden");
  }
  syncAppFabVisibility();
}

/* ── Assessment ── */
function showAssessmentModal() {
  S.assessStep    = 0;
  S.assessAnswers = {};
  showModal("assessment-modal");
  $("#assess-form").removeClass("hidden");
  $("#assess-loading, #assess-result").addClass("hidden");
  renderAssessStep(0);
}

const ASSESS_DAYS = [
  {k:"segunda", l:"Seg"}, {k:"terca", l:"Ter"}, {k:"quarta", l:"Qua"},
  {k:"quinta",  l:"Qui"}, {k:"sexta",  l:"Sex"}, {k:"sabado", l:"Sáb"},
  {k:"domingo", l:"Dom"},
];

function renderAssessStep(idx) {
  const step = ASSESS_STEPS[idx];
  $("#assess-step-label").text(step.label);
  $("#assess-question").text(step.question);
  $("#assess-progress").css("width", `${(idx / ASSESS_STEPS.length) * 100}%`);

  const disclaimer = idx === 0
    ? `<div style="background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.25);border-radius:10px;
                  padding:.7rem .9rem;margin-bottom:.9rem;font-size:.72rem;color:#FCA5A5;line-height:1.6">
        <strong style="color:#F87171">⚠️ Aviso de saúde:</strong> Este app não substitui orientação médica
        profissional. Consulte um médico antes de iniciar caso tenha alguma condição de saúde pré-existente.
        <strong>Pare imediatamente se sentir dor</strong> durante os treinos.
       </div>` : "";

  const injuryTip = step.key === "injuries"
    ? `<p style="font-size:.72rem;color:#556080;margin-bottom:.75rem;padding:.5rem .75rem;
                background:rgba(30,136,229,.06);border-radius:8px;border-left:2px solid #1E88E5">
        💡 Seja honesto — o sistema vai adaptar seus exercícios para evitar agravamento de lesões.
       </p>` : "";

  let html;
  if (step.type === "number") {
    if (S.assessAnswers[step.key] === undefined) S.assessAnswers[step.key] = step.default;
    const cur = S.assessAnswers[step.key];
    const bmiLine = step.key === "weight_kg" && S.assessAnswers.height_cm
      ? (() => {
          const bmi = cur / ((S.assessAnswers.height_cm / 100) ** 2);
          const cat = bmi < 18.5 ? "Abaixo do peso" : bmi < 25 ? "Peso normal" : bmi < 30 ? "Sobrepeso" : "Obesidade";
          return `<p id="assess-bmi-line" style="color:#60A5FA;font-size:.78rem;margin-top:.5rem">IMC: <strong>${bmi.toFixed(1)}</strong> — ${cat}</p>`;
        })()
      : "";
    html = disclaimer + `
      <div style="display:flex;flex-direction:column;align-items:center;gap:1.5rem;padding:.75rem 0">
        <div style="display:flex;align-items:center;gap:1.5rem">
          <button class="assess-num-dec"
                  style="width:52px;height:52px;border-radius:50%;background:var(--bg-card2);
                         border:1px solid var(--border);color:#EEF2FF;font-size:1.75rem;
                         cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center">−</button>
          <div style="text-align:center;min-width:120px">
            <input id="assess-num-input" type="number" value="${cur}"
                   min="${step.min}" max="${step.max}"
                   style="width:110px;background:transparent;border:none;border-bottom:2px solid #1E88E5;
                          color:#EEF2FF;font-size:3rem;font-weight:700;text-align:center;padding:.2rem 0;
                          font-family:inherit;-moz-appearance:textfield"/>
            <p style="color:#60A5FA;font-size:.9rem;font-weight:600;margin-top:.4rem">${step.unit}</p>
            ${bmiLine}
          </div>
          <button class="assess-num-inc"
                  style="width:52px;height:52px;border-radius:50%;background:var(--bg-card2);
                         border:1px solid var(--border);color:#EEF2FF;font-size:1.75rem;
                         cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center">+</button>
        </div>
        <p style="color:var(--text-muted);font-size:.72rem">${step.min} – ${step.max} ${step.unit}</p>
      </div>`;
  } else if (step.type === "days") {
    const sel = Array.isArray(S.assessAnswers[step.key]) ? S.assessAnswers[step.key] : [];
    html = disclaimer +
      `<p style="font-size:.75rem;color:#556080;margin-bottom:.75rem">Toque nos dias para selecionar (mínimo 1 dia)</p>
       <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem;margin-bottom:.5rem">` +
      ASSESS_DAYS.map(d => {
        const on = sel.includes(d.k);
        return `<button class="assess-day-btn" data-day="${d.k}"
          style="padding:.65rem .2rem;border-radius:10px;font-size:.78rem;font-weight:700;cursor:pointer;
                 background:${on ? "rgba(30,136,229,.25)" : "var(--bg-card2)"};
                 border:1px solid ${on ? "#1E88E5" : "var(--border)"};
                 color:${on ? "#60A5FA" : "var(--text-muted)"}">
          ${d.l}
        </button>`;
      }).join("") + `</div>`;
  } else {
    html = disclaimer + injuryTip + step.options.map(o => `
      <button class="assess-option w-full p-3.5 flex items-center gap-3 ${S.assessAnswers[step.key] === o.v ? "selected" : ""}"
              data-key="${step.key}" data-val="${o.v}">
        <span style="font-size:1.5rem;width:32px;text-align:center;flex-shrink:0">${o.e}</span>
        <div style="flex:1;text-align:left">
          <p style="font-weight:600;color:#EEF2FF;font-size:.88rem">${o.t}</p>
          <p style="color:#556080;font-size:.72rem;margin-top:1px">${o.s}</p>
        </div>
        ${S.assessAnswers[step.key] === o.v ? '<i class="fas fa-check-circle" style="color:#1E88E5;flex-shrink:0"></i>' : ""}
      </button>`).join("");
  }

  $("#assess-options").html(html);
  idx > 0 ? $("#assess-back").removeClass("hidden") : $("#assess-back").addClass("hidden");

  const answered = step.type === "number"
    ? (S.assessAnswers[step.key] !== undefined)
    : step.type === "days"
    ? (Array.isArray(S.assessAnswers[step.key]) && S.assessAnswers[step.key].length > 0)
    : S.assessAnswers[step.key] !== undefined;
  $("#assess-next").prop("disabled", !answered)
    .css("opacity", answered ? "1" : ".4")
    .css("cursor", answered ? "pointer" : "not-allowed")
    .text(idx === ASSESS_STEPS.length - 1 ? "Gerar Plano com IA ⚡" : "Próximo →");
}

async function submitAssessment() {
  $("#assess-form").addClass("hidden");
  $("#assess-loading").removeClass("hidden");
  try {
    const result = await API.post("/api/assessment", {
      user_id: parseInt(S.userId),
      answers: S.assessAnswers,
    });
    S.user       = result.user;
    S.weeklyPlan = result.weekly_plan;

    $("#assess-loading").addClass("hidden");
    $("#assess-result").removeClass("hidden");
    $("#assess-progress").css("width", "100%");

    const rs = RANKS[result.recommended_rank] || RANKS["E-Rank"];
    $("#assess-rank-name").text(result.recommended_rank).css("color", rs.color)
      .attr("class", `cinzel text-4xl font-black ${rs.cls}`);
    $("#assess-message").text(result.coach_message);

    const sessions = result.weekly_plan?.sessions || [];
    $("#assess-plan-preview").html(
      sessions.map(s => `
        <div style="display:flex;align-items:center;gap:.5rem;font-size:.82rem">
          <span style="color:#1E88E5;font-weight:600;width:3.5rem;text-transform:capitalize">${s.day}</span>
          <span style="color:#556080;flex:1">${s.focus}</span>
          <span style="color:#60A5FA">${s.exercises.length} téc.</span>
        </div>`).join("") ||
      '<p style="color:#556080;font-size:.82rem">Plano gerado com sucesso.</p>'
    );
  } catch {
    $("#assess-loading").addClass("hidden");
    $("#assess-form").removeClass("hidden");
    toast("Erro ao gerar plano. Tente novamente.", "❌");
  }
}

/* ── Event bindings ── */
function bindEvents() {
  if (typeof bindWellnessEvents === "function") bindWellnessEvents();
  $(document).on("click", ".bottom-nav-item[data-tab]", function () { switchTab($(this).data("tab")); });
  $("#bottom-nav-more").on("click", () => $("#more-sheet").removeClass("hidden"));
  $("#nav-menu-btn").on("click", () => {
    if ($("#nav-drawer").hasClass("open")) closeNavDrawer();
    else openNavDrawer();
  });
  $("#nav-drawer-backdrop, #nav-drawer-close").on("click", closeNavDrawer);
  $(document).on("click", "[data-go-tab]", function () {
    const t = $(this).data("go-tab");
    if (t) switchTab(t);
  });
  $(document).on("click", "[data-workout-scroll]", function () {
    const t = $(this).data("workoutScroll");
    if (t === "list") {
      const el = document.getElementById("exercise-selection");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  $(document).on("keydown", (e) => {
    if (e.key === "Escape") closeNavDrawer();
  });
  $(document).on("click", "[data-close-sheet]", function () {
    const which = $(this).data("closeSheet");
    if (which === "more") $("#more-sheet").addClass("hidden");
    if (which === "quick") $("#quick-sheet").addClass("hidden");
  });
  $(document).on("click", "[data-sheet-go]", function () {
    const t = $(this).data("sheetGo");
    $("#more-sheet").addClass("hidden");
    switchTab(t);
  });
  $("#app-fab").on("click", () => $("#quick-sheet").removeClass("hidden"));

  $("#quick-start-today").on("click", () => {
    $("#quick-sheet").addClass("hidden");
    switchTab("workout");
    setTimeout(() => $("#start-today-btn").trigger("click"), 120);
  });
  $("#quick-open-wellness").on("click", () => {
    $("#quick-sheet").addClass("hidden");
    switchTab("wellness");
  });
  $("#qs-save-recovery").on("click", async function () {
    if (!S.userId) return;
    const payload = {
      soreness: parseInt($("#qs-soreness").val(), 10) || 5,
      readiness: parseInt($("#qs-readiness").val(), 10) || 5,
      pain_area: $("#qs-pain").val() || "none",
    };
    try {
      const r = await API.post(`/api/wellness/recovery/${S.userId}`, payload);
      const map = { normal: "carga normal", light: "carga leve", deload: "deload" };
      toast(`Recuperação: ${map[r.recommendation] || r.recommendation}.`, "🛟");
      $("#quick-sheet").addClass("hidden");
      if (typeof loadWellnessPanel === "function") loadWellnessPanel();
    } catch {
      toast("Erro ao salvar.", "❌");
    }
  });
  $("#qs-save-habits").on("click", async function () {
    if (!S.userId) return;
    const payload = {
      protein_g: parseInt($("#qs-protein").val(), 10) || null,
      water_ml: parseInt($("#qs-water").val(), 10) || null,
      sleep_hours: null,
      steps: null,
    };
    try {
      await API.post(`/api/wellness/habits/${S.userId}`, payload);
      toast("Hábitos salvos.", "✅");
      $("#quick-sheet").addClass("hidden");
    } catch {
      toast("Erro ao salvar.", "❌");
    }
  });

  $(document).on("click", "#today-primary-cta", function () {
    const action = $(this).data("action");
    if (action === "start-today") $("#start-today-btn").trigger("click");
    else if (action === "open-assessment") $("#open-assess-btn").trigger("click");
    else if (action === "open-wellness") switchTab("wellness");
    else switchTab("dashboard");
  });

  /* create user */
  $("#create-user-btn").on("click", async function () {
    const name  = $("#user-name").val().trim();
    const email = $("#user-email").val().trim();
    if (!name || !email) { toast("Preencha nome e email, Caçador.", "⚠️"); return; }
    $(this).prop("disabled", true).text("Despertando…");
    try {
      const u = await API.post("/api/users", { name, email });
      S.userId = String(u.id);
      S.token = u.access_token || null;
      localStorage.setItem("arisefit_uid", S.userId);
      if (S.token) localStorage.setItem("arisefit_token", S.token);
      S.user = u;
      hideModal("user-modal");
      if (!u.is_assessed) showAssessmentModal();
      else await enterApp();
    } catch {
      toast("Erro ao criar Caçador.", "❌");
    } finally {
      $(this).prop("disabled", false).text("DESPERTAR ⚡");
    }
  });
  $("#user-name, #user-email").on("keydown", e => { if (e.key === "Enter") $("#create-user-btn").trigger("click"); });

  /* assessment */
  $(document).on("click", ".assess-option", function () {
    S.assessAnswers[$(this).data("key")] = $(this).data("val");
    renderAssessStep(S.assessStep);
  });
  $(document).on("input change", "#assess-num-input", function () {
    const step = ASSESS_STEPS[S.assessStep];
    const val  = parseFloat($(this).val());
    if (!isNaN(val) && val >= step.min && val <= step.max) {
      S.assessAnswers[step.key] = val;
      // re-render only the BMI line without full re-render (avoid losing focus)
      if (step.key === "weight_kg" && S.assessAnswers.height_cm) {
        const bmi = val / ((S.assessAnswers.height_cm / 100) ** 2);
        const cat = bmi < 18.5 ? "Abaixo do peso" : bmi < 25 ? "Peso normal" : bmi < 30 ? "Sobrepeso" : "Obesidade";
        const txt = `IMC: <strong>${bmi.toFixed(1)}</strong> — ${cat}`;
        if ($("#assess-bmi-line").length) $("#assess-bmi-line").html(txt);
        else $(this).closest("div").append(`<p id="assess-bmi-line" style="color:#60A5FA;font-size:.78rem;margin-top:.5rem">${txt}</p>`);
      }
      $("#assess-next").prop("disabled", false).css("opacity","1").css("cursor","pointer");
    } else {
      delete S.assessAnswers[step.key];
      $("#assess-next").prop("disabled", true).css("opacity",".4").css("cursor","not-allowed");
    }
  });
  $(document).on("click", ".assess-num-dec", function () {
    const step = ASSESS_STEPS[S.assessStep];
    const cur  = parseFloat($("#assess-num-input").val()) || step.default;
    $("#assess-num-input").val(Math.max(step.min, cur - 1)).trigger("change");
  });
  $(document).on("click", ".assess-num-inc", function () {
    const step = ASSESS_STEPS[S.assessStep];
    const cur  = parseFloat($("#assess-num-input").val()) || step.default;
    $("#assess-num-input").val(Math.min(step.max, cur + 1)).trigger("change");
  });
  $(document).on("click", ".assess-day-btn", function () {
    const step = ASSESS_STEPS[S.assessStep];
    const day  = $(this).data("day");
    const sel  = Array.isArray(S.assessAnswers[step.key]) ? [...S.assessAnswers[step.key]] : [];
    const i    = sel.indexOf(day);
    if (i >= 0) sel.splice(i, 1); else sel.push(day);
    S.assessAnswers[step.key] = sel;
    renderAssessStep(S.assessStep);
  });
  $("#assess-next").on("click", async function () {
    if ($(this).prop("disabled")) return;
    if (S.assessStep < ASSESS_STEPS.length - 1) { S.assessStep++; renderAssessStep(S.assessStep); }
    else await submitAssessment();
  });
  $("#assess-back").on("click", () => { if (S.assessStep > 0) { S.assessStep--; renderAssessStep(S.assessStep); } });
  $("#assess-start-btn").on("click", async () => { await enterApp(); renderWeeklyPlan(); refreshStatus(); });
  $(document).on("click", "#open-assess-btn", () => showAssessmentModal());

  /* today's dungeon */
  $(document).on("click", "#start-today-btn", function () {
    const session = $(this).data("session");
    if (session) startGuidedSession(session);
  });
  $("#regen-plan-btn").on("click", async function () {
    $(this).html('<i class="fas fa-spinner fa-spin" style="font-size:.7rem"></i>');
    try {
      S.weeklyPlan = await API.post(`/api/weekly-plan/generate/${S.userId}`);
      renderWeeklyPlan();
      toast("Dungeon da semana atualizada!", "✅");
    } catch { toast("Erro ao regenerar.", "❌"); }
    finally { $(this).html('<i class="fas fa-rotate-right" style="font-size:.7rem"></i>'); }
  });

  /* exercise selection */
  $(document).on("click", ".exercise-card", function () {
    const exId = $(this).data("id");
    openVariationPicker(exId, null, v => startFreeWorkout(exId, v));
  });

  /* skill tree node click */
  $(document).on("click", ".skill-node:not(.locked)", function () {
    const exId = $(this).data("exid");
    const v    = $(this).data("var");
    openVariationPicker(exId, v, chosen => startFreeWorkout(exId, chosen));
  });

  /* reps */
  $(document).on("click", ".rep-btn", function () {
    const cur = parseInt($("#reps-input").val()) || 10;
    $("#reps-input").val($(this).data("action") === "inc" ? Math.min(100, cur + 1) : Math.max(1, cur - 1));
  });

  /* complete set */
  $("#complete-set-btn").on("click", () => completeSet());

  /* timer */
  $("#skip-timer").on("click", () => stopTimer());

  /* guided next */
  $("#next-guided-btn").on("click", function () {
    $(this).css("animation", "");
    stopTimer();
    S.guidedIndex++;
    if (S.guidedIndex < S.guidedQueue.length) { updateGuidedProgress(); loadGuidedExercise(S.guidedIndex); }
    else finishGuidedSession();
  });

  /* finish free exercise */
  $("#finish-exercise-btn").on("click", async function () {
    stopTimer();
    S.activeExercise = null;
    S.currentSet = 0;
    S.sessionSets = [];
    S.sessionSetsAll = [];
    $("#workout-session").addClass("hidden");
    $("#skill-tree-section, #exercise-selection").removeClass("hidden");
    $("#workout-browser-view").removeClass("hidden");
    syncAppFabVisibility();
    try { S.user = await API.get(`/api/users/${S.userId}`); refreshStatus(); } catch {}
  });

  /* session done */
  $("#session-done-btn").on("click", async function () {
    $("#session-complete").addClass("hidden");
    $("#skill-tree-section, #exercise-selection").removeClass("hidden");
    $("#workout-browser-view").removeClass("hidden");
    S.guidedMode = false;
    S.sessionXP = 0;
    S.sessionSets = [];
    S.sessionSetsAll = [];
    try { S.user = await API.get(`/api/users/${S.userId}`); refreshStatus(); } catch {}
    switchTab("dashboard");
  });

  /* exercise info modal */
  $("#show-exercise-info-btn").on("click", function () {
    if (S.activeExercise) showExerciseInfo(S.activeExercise.name, S.currentVariation);
  });
  $(document).on("click", ".ex-info-btn", function () {
    showExerciseInfo($(this).data("name"), $(this).data("var"));
  });
  $("#close-ex-info").on("click", () => hideModal("ex-info-modal"));
  $("#ex-info-modal").on("click", function (e) {
    if (e.target === this) hideModal("ex-info-modal");
  });

  /* AI oracle (aba lazy — delegação no document) */
  $(document).on("click", "#ai-analyze-btn", async function () {
    $(this).prop("disabled", true).html('<i class="fas fa-spinner fa-spin mr-2"></i>Consultando…');
    try {
      const r = await API.post(`/api/ai/analyze/${S.userId}`);
      $("#ai-suggestion-text").text(r.suggestion);
      $("#ai-card").removeClass("hidden");
      $(this).addClass("hidden");
    } catch { toast("Erro ao consultar o Oráculo.", "❌"); }
    finally { $(this).prop("disabled", false).html('<i class="fas fa-robot text-xl"></i><span>Consultar o Oráculo do Sistema</span>'); }
  });
  $(document).on("click", "#ai-refresh-btn", async function () {
    $(this).html('<i class="fas fa-spinner fa-spin"></i>');
    try {
      const r = await API.post(`/api/ai/analyze/${S.userId}`);
      $("#ai-suggestion-text").text(r.suggestion);
    } catch { toast("Erro ao atualizar.", "❌"); }
    finally { $(this).html('<i class="fas fa-sync-alt mr-1"></i>Consultar novamente'); }
  });
}

/* ── PWA: registo, deteção de nova versão, atualizar sem apagar dados ── */
let _pendingSwReload = false;

/** Em localhost o SW costuma ficar preso a versões antigas e a misturar-se com CDNs; não registar. */
const _ARISE_SW_ENABLED = (() => {
  const h = location.hostname;
  return h !== "localhost" && h !== "127.0.0.1" && h !== "[::1]";
})();

/** Desinstala SW + Cache Storage no dev e recarrega uma vez se ainda havia controller. */
async function teardownDevServiceWorkers() {
  if (_ARISE_SW_ENABLED || !("serviceWorker" in navigator)) return;
  const key = "arisefit_sw_dev_reload";
  if (sessionStorage.getItem(key)) {
    sessionStorage.removeItem(key);
    return;
  }
  let hadController = false;
  try {
    hadController = !!navigator.serviceWorker.controller;
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map(r => r.unregister()));
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } catch {
    /* ignore */
  }
  if (hadController) {
    sessionStorage.setItem(key, "1");
    location.reload();
  }
}

async function checkServiceWorkerUpdate(reg) {
  try {
    await reg.update();
  } catch {
    return;
  }
  const hint = $("#nav-update-hint");
  if (reg.waiting) hint.removeClass("hidden");
  else hint.addClass("hidden");
}

async function forceAppUpdate() {
  if (!_ARISE_SW_ENABLED || !("serviceWorker" in navigator)) {
    window.location.reload();
    return;
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.update();
    if (reg.waiting) {
      _pendingSwReload = true;
      reg.waiting.postMessage({ type: "SKIP_WAITING" });
      setTimeout(() => {
        if (_pendingSwReload) {
          _pendingSwReload = false;
          window.location.reload();
        }
      }, 4000);
      return;
    }
    toast("A recarregar para buscar o conteúdo mais recente…", "✅");
    setTimeout(() => window.location.reload(), 500);
  } catch {
    window.location.reload();
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!_pendingSwReload) return;
    _pendingSwReload = false;
    window.location.reload();
  });

  window.addEventListener("load", async () => {
    await teardownDevServiceWorkers();
    if (!_ARISE_SW_ENABLED) return;

    navigator.serviceWorker
      .register("/static/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        console.log("SW:", reg.scope);
        checkServiceWorkerUpdate(reg);
        setInterval(() => checkServiceWorkerUpdate(reg), 6 * 60 * 60 * 1000);
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              $("#nav-update-hint").removeClass("hidden");
              toast("Nova versão disponível. Abra o menu e toque em Atualizar aplicativo.", "🔄");
            }
          });
        });
      })
      .catch((e) => console.warn("SW erro:", e));
  });

  $(document).on("click", "#nav-app-update-btn", (e) => {
    e.preventDefault();
    closeNavDrawer();
    forceAppUpdate();
  });

  $(document).on("click", "#nav-clear-cache-btn", async (e) => {
    e.preventDefault();
    closeNavDrawer();
    const msg =
      "Isto remove:\n" +
      "• cache de ficheiros do site (Cache Storage)\n" +
      "• dados temporários deste separador (sessionStorage)\n" +
      "• cache da IA no servidor para a sua conta\n" +
      "• registo do Service Worker (volta a instalar ao recarregar)\n\n" +
      "O login (conta) mantém-se.\n\n" +
      "Recarregar a página em seguida?";
    if (!window.confirm(msg)) return;
    let cacheBuckets = 0;
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
        cacheBuckets = keys.length;
      }
    } catch {
      toast("Não foi possível limpar o cache do navegador.", "❌");
      return;
    }
    try {
      sessionStorage.clear();
    } catch { /* ignore */ }
    if (localStorage.getItem("arisefit_token")) {
      try {
        await API.post("/api/ai/cache/clear", {});
      } catch {
        /* offline ou token inválido — seguimos com o resto */
      }
    }
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch { /* ignore */ }
    toast(`Cache limpo (${cacheBuckets} pastas no navegador). A recarregar…`, "✅");
    setTimeout(() => window.location.reload(), 650);
  });
}
