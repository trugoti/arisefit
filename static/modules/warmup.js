/* ── Feature 2: Warm-up & cool-down sequences ── */

const WARMUP_STEPS = [
  { icon: "🔄", name: "Rotação de Ombros",    desc: "10 círculos para frente + 10 para trás", secs: 15 },
  { icon: "🦵", name: "Agachamento Leve",       desc: "10 repetições lentas — aquecimento",      secs: 20 },
  { icon: "🤸", name: "Flexão Lateral de Tronco", desc: "5 para cada lado",                      secs: 15 },
  { icon: "🏃", name: "Corrida no Lugar",        desc: "30 segundos em ritmo moderado",           secs: 30 },
];

const COOLDOWN_STEPS = [
  { icon: "🧘", name: "Alongamento de Peito",  desc: "Abra os braços, segure 20s",     secs: 20 },
  { icon: "🙆", name: "Alongamento de Costas", desc: "Abrace os joelhos deitado, 20s", secs: 20 },
  { icon: "🦵", name: "Alongamento de Quadríceps", desc: "De pé, segure o tornozelo, 15s cada lado", secs: 30 },
  { icon: "😮‍💨", name: "Respiração Profunda", desc: "3 respirações lentas e profundas", secs: 15 },
];

function runWarmup(onComplete) {
  _runSequence("PRÉ-DUNGEON · AQUECIMENTO", "Prepare seu corpo para o combate! ⚔️", WARMUP_STEPS, onComplete);
}

function runCooldown(onComplete) {
  _runSequence("PÓS-DUNGEON · COOLDOWN", "Recupere seu corpo, Caçador! 🧘", COOLDOWN_STEPS, onComplete);
}

function _runSequence(title, subtitle, steps, onComplete) {
  let idx = 0;

  const $m = $(`
    <div id="warmup-modal" class="fixed inset-0 flex items-center justify-center z-50 p-4"
         style="background:rgba(0,0,0,.92)">
      <div class="sl-card w-full max-w-sm">
        <div style="height:3px;background:var(--bg-card2)">
          <div id="wu-prog" style="height:100%;background:linear-gradient(90deg,#1E88E5,#7B1FA2);transition:width .4s;width:0"></div>
        </div>
        <div class="p-6 text-center">
          <p class="sys-header mb-1">${title}</p>
          <p style="color:#556080;font-size:.78rem;margin-bottom:1.5rem">${subtitle}</p>
          <div id="wu-icon" style="font-size:4rem;margin-bottom:.75rem"></div>
          <h3 id="wu-name" class="cinzel font-bold text-white text-xl mb-1"></h3>
          <p id="wu-desc" style="color:#556080;font-size:.82rem;margin-bottom:1.25rem"></p>
          <div id="wu-timer" style="font-size:3rem;font-weight:700;color:#1E88E5;font-family:'Cinzel',serif;margin-bottom:1.5rem"></div>
          <button id="wu-next" class="btn-primary w-full">Próximo →</button>
          <button id="wu-skip-all" style="width:100%;color:#556080;font-size:.75rem;margin-top:.5rem;cursor:pointer">
            Pular aquecimento
          </button>
        </div>
      </div>
    </div>`);

  $("body").append($m);

  let countdown, timerRunning = false;

  function showStep(i) {
    clearInterval(countdown);
    if (i >= steps.length) { $m.remove(); if (onComplete) onComplete(); return; }
    const s = steps[i];
    const pct = Math.round((i / steps.length) * 100);
    $("#wu-prog").css("width", pct + "%");
    $("#wu-icon").text(s.icon);
    $("#wu-name").text(s.name);
    $("#wu-desc").text(s.desc);
    let secs = s.secs;
    $("#wu-timer").text(secs);
    timerRunning = true;
    countdown = setInterval(() => {
      secs--;
      $("#wu-timer").text(secs);
      if (secs <= 0) { clearInterval(countdown); showStep(i + 1); }
    }, 1000);
  }

  showStep(0);

  $m.on("click", "#wu-next", () => {
    clearInterval(countdown);
    idx++;
    showStep(idx);
  });

  $m.on("click", "#wu-skip-all", () => {
    clearInterval(countdown);
    $m.remove();
    if (onComplete) onComplete();
  });
}
