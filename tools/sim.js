// Mô phỏng người chơi tham lam: node tools/sim.js [số phút] [số khách mời mỗi giây]
const G = require('../js/core.js');
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const mins = +process.argv[2] || 120, hails = +(process.argv[3] ?? 0.4);
const S = G.fresh(); let ev = 0, runStart = 0; const log = (...a) => console.log(((ev / 60).toFixed(1) + 'p').padStart(7), ...a);
let hc = 0, lastBuy = 0, maxGap = 0;
for (; ev < mins * 60; ev += 0.25) {
  G.step(S, 0.25, null, rnd);
  for (let i = 0; i < 8; i++) G.serve(S, i);
  hc += hails * 0.25; if (hc >= 1) { hc--; G.hail(S); }
  if (S.t > S.nextEvent) { G.gain(S, G.lump(S, 45)); S.stat.event++; S.nextEvent = S.t + 65; }
  while (G.claim(S)) if (S.mis < 30) log('nhiệm vụ', S.mis);
  let bought = true;
  while (bought) {
    bought = false;
    for (let i = 0; i < 8; i++) if (G.hire(S, i)) { log('THUÊ', G.STALLS[i].staff); bought = true; }
    for (const u of G.UPS) if (G.upOpen(S, u) && G.learn(S, u.id)) bought = true;
    for (let i = 7; i >= 0; i--) { // mua nếu hoàn vốn nhanh, hoặc mở quán mới
      const c = G.bulk(S, i, 1); if (c > S.cash) continue;
      if (S.lv[i] && !S.staff[i] && S.lv[i] >= 5) continue;
      const r = G.buy(S, i, 1); if (r.opened) log('MỞ', G.STALLS[i].name, 'thu/s', G.fmt(G.rate(S))); bought = true;
    }
    if (bought) { const lim = ev - lastBuy; if (lim > maxGap) maxGap = lim; lastBuy = ev; }
  }
  if (ev % 600 === 0) log('--- cấp', S.lv.join(' '), '| tiền phố', G.fmt(S.run), '| sao chờ', G.starsFor(S.run), '| thu/s', G.fmt(G.steady(S)));
  const got = G.starsFor(S.run);
  if (got >= Math.max(12, S.starsAll * 0.8) && S.lv[7]) { // chuyển khi đáng
    log('=== CHUYỂN PHỐ +' + got, 'sao, phố này', ((ev - runStart) / 60).toFixed(1), 'phút'); G.move(S); runStart = ev;
    let ok = true; while (ok) { ok = false; for (const p of G.PERKS) if (G.buyPerk(S, p.id)) ok = true; }
  }
}
console.log('khoảng chờ mua dài nhất', maxGap, 'giây; chuỗi:', G.CITIES[S.city % 5], JSON.stringify(S.perks));
