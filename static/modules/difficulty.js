/* ── Feature 1: Difficulty feedback per set ── */

function showDifficultyPopup(logId) {
  const $m = $(`
    <div id="diff-popup" class="fixed inset-0 flex items-end justify-center z-50 p-4"
         style="background:rgba(0,0,0,.6)">
      <div class="sl-card p-5 w-full max-w-sm arise-in mb-2">
        <p class="sys-header mb-3 text-center">COMO FOI ESSA SÉRIE?</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.6rem">
          <button class="diff-btn sl-card p-3 text-center cursor-pointer"
                  data-val="facil" style="border-color:#4ADE80">
            <p style="font-size:1.5rem">😊</p>
            <p style="font-size:.7rem;color:#4ADE80;font-weight:600;margin-top:.25rem">Fácil</p>
          </button>
          <button class="diff-btn sl-card p-3 text-center cursor-pointer"
                  data-val="ok" style="border-color:#1E88E5">
            <p style="font-size:1.5rem">💪</p>
            <p style="font-size:.7rem;color:#1E88E5;font-weight:600;margin-top:.25rem">OK</p>
          </button>
          <button class="diff-btn sl-card p-3 text-center cursor-pointer"
                  data-val="pesado" style="border-color:#EF4444">
            <p style="font-size:1.5rem">😤</p>
            <p style="font-size:.7rem;color:#EF4444;font-weight:600;margin-top:.25rem">Pesado</p>
          </button>
        </div>
        <div style="margin-top:.75rem;display:grid;grid-template-columns:1fr 1fr;gap:.5rem">
          <input id="diff-rpe" type="number" min="1" max="10" value="7" placeholder="RPE 1-10"
                 style="background:var(--bg-card2);border:1px solid var(--border);border-radius:8px;padding:.45rem;color:var(--text);font-size:.78rem"/>
          <select id="diff-pain"
                  style="background:var(--bg-card2);border:1px solid var(--border);border-radius:8px;padding:.45rem;color:var(--text);font-size:.78rem">
            <option value="none">Sem dor articular</option>
            <option value="shoulder">Dor no ombro</option>
            <option value="knee">Dor no joelho</option>
            <option value="back">Dor na coluna</option>
            <option value="other">Outra dor</option>
          </select>
        </div>
        <label style="display:flex;gap:.45rem;align-items:center;color:#556080;font-size:.75rem;margin-top:.55rem">
          <input id="diff-technique-ok" type="checkbox" checked/>
          Técnica ficou boa nesta série
        </label>
        <button id="diff-skip" style="width:100%;color:#556080;font-size:.75rem;margin-top:.75rem;cursor:pointer">
          Pular
        </button>
      </div>
    </div>`);

  $("body").append($m);

  $m.on("click", ".diff-btn", async function () {
    const val = $(this).data("val");
    const rpeRaw = parseInt($("#diff-rpe").val(), 10);
    const payload = {
      difficulty: val,
      rpe: Number.isFinite(rpeRaw) ? Math.max(1, Math.min(10, rpeRaw)) : null,
      pain_area: $("#diff-pain").val() || "none",
      technique_ok: $("#diff-technique-ok").is(":checked"),
    };
    $m.remove();
    try {
      const resp = await API.post(`/api/workout-logs/${logId}/difficulty`, payload);
      if (resp?.progression?.recommend_next) {
        toast("Boa consistência! Sistema recomenda subir variação.", "🚀");
      }
    } catch {}
  });

  $m.on("click", "#diff-skip", () => $m.remove());

  // Auto-dismiss after 8 seconds
  setTimeout(() => { if ($("#diff-popup").length) $m.remove(); }, 8000);
}
