/* ── UI helpers: toast, float gain, arise modal, achievement toast ── */

let _toastTimer;

function toast(msg, icon = "✅") {
  $("#toast-icon").text(icon);
  $("#toast-msg").text(msg);
  $("#toast").removeClass("hidden opacity-0").addClass("opacity-100");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    $("#toast").addClass("opacity-0");
    setTimeout(() => $("#toast").addClass("hidden"), 300);
  }, 3000);
}

function floatGain(xp, mana) {
  const $el = $(`
    <div style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);
                pointer-events:none;font-weight:700;font-size:1.15rem;z-index:9999;white-space:nowrap">
      <span style="color:#4ADE80">+${xp} XP</span>
      <span style="color:#F59E0B;margin-left:.5rem">💎+${mana}</span>
    </div>`);
  $("body").append($el);
  $el.animate({ top: "-=70px", opacity: 0 }, 900, () => $el.remove());
}

function showAriseModal(rank) {
  const rs = RANKS[rank] || RANKS["S-Rank"];
  const $m = $(`
    <div class="fixed inset-0 flex items-center justify-center z-50 p-4"
         style="background:rgba(0,0,0,.9)">
      <div class="sl-card-glow p-10 text-center max-w-sm w-full arise-in"
           style="border-color:${rs.color};box-shadow:0 0 50px ${rs.color}44">
        <p class="sys-header mb-3">[ SISTEMA ]</p>
        <p class="cinzel text-6xl font-black mb-3"
           style="color:${rs.color};text-shadow:0 0 30px ${rs.color}">ARISE</p>
        <p style="color:#556080;font-size:.85rem;margin-bottom:1rem">Novo patamar alcançado</p>
        <p class="cinzel text-3xl font-black mb-6" style="color:${rs.color}">${rank}</p>
        <p style="color:#556080;font-size:.85rem;margin-bottom:1.5rem">
          Progressão consistente desbloqueada. Mantenha o ritmo e a técnica. 💎
        </p>
        <button class="arise-close btn-primary w-full" style="border-color:${rs.color}60">
          CONTINUAR ⚔️
        </button>
      </div>
    </div>`);
  $("body").append($m);
  $m.on("click", ".arise-close", () => $m.remove());
}

function showAchievementToast(a) {
  const $t = $(`
    <div class="fixed z-50 arise-in" style="top:1rem;left:50%;transform:translateX(-50%)">
      <div class="sl-card-glow px-5 py-3 flex items-center gap-3">
        <span style="font-size:1.5rem">${a.icon}</span>
        <div>
          <p style="font-size:.65rem;color:#1E88E5;letter-spacing:.1em;text-transform:uppercase">CONQUISTA DESBLOQUEADA</p>
          <p style="font-weight:700;color:#F59E0B">${a.title}</p>
          <p style="font-size:.75rem;color:#4ADE80">+${a.reward_xp} XP</p>
        </div>
      </div>
    </div>`);
  $("body").append($t);
  setTimeout(() => $t.fadeOut(400, () => $t.remove()), 3500);
}
