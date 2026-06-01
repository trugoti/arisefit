/* ── Rest timer ── */

function startRestTimer() {
  S.timerSecs    = 60;
  S.timerRunning = true;
  $("#timer-count").text(60);
  $("#timer-display").css("border-color", "#1E88E5").css("color", "#1E88E5");
  $("#rest-timer-wrap").removeClass("hidden");

  clearInterval(S.timerInterval);
  S.timerInterval = setInterval(() => {
    S.timerSecs--;
    $("#timer-count").text(S.timerSecs);
    if (S.timerSecs <= 10)
      $("#timer-display").css("border-color", "#EF4444").css("color", "#EF4444");
    else if (S.timerSecs <= 20)
      $("#timer-display").css("border-color", "#F59E0B").css("color", "#F59E0B");
    if (S.timerSecs <= 0) stopTimer(true);
  }, 1000);
}

function stopTimer(finished = false) {
  clearInterval(S.timerInterval);
  S.timerRunning = false;
  S.timerSecs    = 60;
  $("#rest-timer-wrap").addClass("hidden");
  $("#timer-display").css("border-color", "#1E88E5").css("color", "#1E88E5");
  $("#timer-count").text(60);
  if (finished) toast("Recuperação concluída! Pronto para o próximo ataque 💪", "⏰");
}
