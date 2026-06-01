/* ── Skill tree (Feature 5: real data) + exercise list ── */

const CAT_LABEL = { push: "Empurrar", pull: "Puxar", legs: "Pernas", core: "Core" };
const CAT_ICON  = { push: "💪", pull: "🏋️", legs: "🦵", core: "🧘" };

async function loadExercises() {
  S.exercises = await API.get("/api/exercises");
  renderExerciseList();
  await loadSkillTreeData();
}

async function loadSkillTreeData() {
  try {
    S.skillTree = await API.get(`/api/exercises/skill-tree/${S.userId}`);
  } catch {
    S.skillTree = {};
  }
  renderSkillTree();
}

function renderExerciseList() {
  const grouped = {};
  S.exercises.forEach(ex => (grouped[ex.category] = grouped[ex.category] || []).push(ex));

  let html = "";
  for (const [cat, list] of Object.entries(grouped)) {
    html += `
      <div style="margin-bottom:1.25rem">
        <p style="font-size:.65rem;letter-spacing:.12em;text-transform:uppercase;color:#556080;margin-bottom:.5rem;display:flex;align-items:center;gap:.4rem">
          <span>${CAT_ICON[cat] || "💪"}</span>${CAT_LABEL[cat] || cat}
        </p>
        <div style="display:flex;flex-direction:column;gap:.4rem">`;
    list.forEach(ex => {
      html += `
        <button class="exercise-card sl-card" data-id="${ex.id}"
                style="padding:1rem;display:flex;align-items:center;gap:.75rem;cursor:pointer;text-align:left;width:100%">
          <div style="width:48px;height:48px;border-radius:10px;background:var(--bg-card2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:1.5rem;flex-shrink:0">
            ${ex.icon}
          </div>
          <div style="flex:1;min-width:0">
            <p style="font-weight:600;color:#EEF2FF">${ex.name}</p>
            <p style="color:#556080;font-size:.75rem;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ex.description}</p>
            <p style="color:#60A5FA;font-size:.72rem;margin-top:3px">+${ex.base_xp} XP / série</p>
          </div>
          <i class="fas fa-chevron-right" style="color:#1E2240;flex-shrink:0"></i>
        </button>`;
    });
    html += `</div></div>`;
  }
  $("#exercise-list").html(html);
}

function renderSkillTree() {
  const tree = S.skillTree || {};
  let html   = "";

  S.exercises.forEach(ex => {
    const currentVar = tree[ex.id] || ex.variations[0];
    const curIdx     = ex.variations.indexOf(currentVar);

    const nodes = ex.variations.map((v, i) => {
      let cls = "skill-node locked";
      if (v === currentVar)  cls = "skill-node current";
      else if (i < curIdx)   cls = "skill-node unlocked";

      const arrow = i < ex.variations.length - 1
        ? `<div class="skill-arrow"><i class="fas fa-chevron-right"></i></div>` : "";

      return `
        <div style="display:flex;align-items:center">
          <div class="${cls}" data-exid="${ex.id}" data-var="${v}" title="${v}">
            <p style="font-size:.7rem;font-weight:600">${v}</p>
          </div>
          ${arrow}
        </div>`;
    }).join("");

    html += `
      <div class="sl-card p-4">
        <div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.75rem">
          <span style="font-size:1.3rem">${ex.icon}</span>
          <div>
            <p style="font-weight:600;color:#EEF2FF;font-size:.9rem">${ex.name}</p>
            <p style="color:#1E88E5;font-size:.7rem">${currentVar}</p>
          </div>
        </div>
        <div style="display:flex;align-items:center;overflow-x:auto;overflow-y:hidden;padding-bottom:.25rem;gap:0;width:100%;max-width:100%;min-width:0;-webkit-overflow-scrolling:touch">${nodes}</div>
      </div>`;
  });

  $("#skill-tree-list").html(html || '<p style="color:#556080;font-size:.85rem">Carregando…</p>');
}

function updateSkillTree(exerciseName, currentVariation) {
  $("[data-exid]").each(function () {
    const ex = S.exercises.find(e => e.id == $(this).data("exid"));
    if (!ex || ex.name !== exerciseName) return;
    const v   = $(this).data("var");
    const vi  = ex.variations.indexOf(v);
    const ci  = ex.variations.indexOf(currentVariation);
    $(this).removeClass("current unlocked locked");
    if (v === currentVariation) $(this).addClass("current");
    else if (vi < ci)           $(this).addClass("unlocked");
    else                        $(this).addClass("locked");
  });
}

function openVariationPicker(exerciseId, preselected, onSelect) {
  const ex = S.exercises.find(e => e.id == exerciseId);
  if (!ex) return;

  const currentVar = (S.skillTree || {})[ex.id] || ex.variations[0];

  const items = ex.variations.map((v, i) => {
    const isCurrent = v === currentVar;
    const isLocked  = ex.variations.indexOf(v) > ex.variations.indexOf(currentVar) + 1;
    return `
      <button class="var-choice w-full text-left p-3 rounded-xl flex items-center gap-3 ${isLocked ? "opacity-40" : ""}"
              style="background:var(--bg-card2);border:2px solid ${v === preselected ? "#1E88E5" : isCurrent ? "#4ADE80" : "var(--border)"};cursor:pointer"
              data-var="${v}" data-exid="${ex.id}" ${isLocked ? "disabled" : ""}>
        <span style="width:28px;height:28px;border-radius:50%;background:var(--border);display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700;color:#EEF2FF;flex-shrink:0">${i + 1}</span>
        <span style="color:#EEF2FF;font-size:.85rem;flex:1">${v}</span>
        ${isCurrent ? '<span style="font-size:.65rem;color:#4ADE80;flex-shrink:0">atual</span>' : ""}
        ${v === preselected ? '<i class="fas fa-check-circle ml-auto" style="color:#1E88E5"></i>' : ""}
      </button>`;
  }).join("");

  const $m = $(`
    <div id="var-modal" class="fixed inset-0 flex items-center justify-center z-50 p-4"
         style="background:rgba(0,0,0,.85)">
      <div class="sl-card p-6 w-full max-w-sm">
        <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.25rem">
          <span style="font-size:1.5rem">${ex.icon}</span>
          <div>
            <p style="font-weight:700;color:#EEF2FF">${ex.name}</p>
            <p style="color:#556080;font-size:.75rem">Escolha sua progressão</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:.5rem;margin-bottom:1rem">${items}</div>
        <button id="var-cancel" style="width:100%;color:#556080;font-size:.85rem;padding:.5rem;cursor:pointer">
          Cancelar
        </button>
      </div>
    </div>`);

  $("body").append($m);
  $m.on("click", ".var-choice:not([disabled])", function () {
    $m.remove();
    if (onSelect) onSelect($(this).data("var"));
  });
  $m.on("click", "#var-cancel", () => $m.remove());
}
