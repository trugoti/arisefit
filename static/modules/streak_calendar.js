/* ── Feature 6: Streak Calendar (90-day grid) ── */

async function loadStreakCalendar() {
  try {
    const data = await API.get(`/api/users/${S.userId}/streak-calendar`);
    renderStreakCalendar(data.dates || []);
  } catch {
    renderStreakCalendar([]);
  }
}

function renderStreakCalendar(dates) {
  const map = {};
  dates.forEach(d => { map[d.date] = d.count; });

  const today = new Date();
  const days  = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ key, count: map[key] || 0, dow: d.getDay() });
  }

  // Group into weeks (columns)
  const firstDow = days[0].dow;
  const padded   = Array(firstDow).fill(null).concat(days);
  const weeks    = [];
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7));

  const maxCount = Math.max(1, ...days.map(d => d.count));

  function cellColor(count) {
    if (!count) return "#1E2240";
    const pct = count / maxCount;
    if (pct < 0.33) return "#1565C0";
    if (pct < 0.66) return "#1E88E5";
    return "#42A5F5";
  }

  let html = `
    <div style="overflow-x:auto;overflow-y:hidden;width:100%;max-width:100%;min-width:0;-webkit-overflow-scrolling:touch">
      <div style="display:flex;gap:3px;min-width:max-content">`;

  weeks.forEach(week => {
    html += `<div style="display:flex;flex-direction:column;gap:3px">`;
    week.forEach(day => {
      if (!day) {
        html += `<div style="width:11px;height:11px;border-radius:2px;background:transparent"></div>`;
      } else {
        const title = day.count ? `${day.key}: ${day.count} séries` : day.key;
        html += `<div title="${title}"
                      style="width:11px;height:11px;border-radius:2px;background:${cellColor(day.count)};
                             ${day.key === today.toISOString().slice(0,10) ? "outline:1.5px solid #F59E0B;outline-offset:1px" : ""}">
                 </div>`;
      }
    });
    html += `</div>`;
  });

  html += `</div></div>`;

  const total   = days.filter(d => d.count > 0).length;
  const longest = _longestStreak(days);
  html += `
    <div style="display:flex;gap:1.5rem;margin-top:.5rem">
      <p style="font-size:.7rem;color:#556080"><span style="color:#60A5FA;font-weight:600">${total}</span> dias treinados</p>
      <p style="font-size:.7rem;color:#556080"><span style="color:#F97316;font-weight:600">${longest}</span> dias seguidos (maior)</p>
    </div>`;

  $("#streak-calendar-wrap").html(html);
}

function _longestStreak(days) {
  let max = 0, cur = 0;
  days.forEach(d => {
    if (d.count > 0) { cur++; max = Math.max(max, cur); }
    else cur = 0;
  });
  return max;
}
