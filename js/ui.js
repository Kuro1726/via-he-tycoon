// Giao diện, lưu game, sự kiện và vòng lặp chính.
{
'use strict';
const $ = id => document.getElementById(id), KEY = 'via-he-tycoon', { STALLS, UPS, PERKS, CITIES, fmt, dur } = G;
let S, mode = '1', tab = 'shops', cards = [], alertT = 0, uiT = 0, saveT = 0, upKey = '', moveKey = '', resetArm = false, wLast = '';

const put = (el, v) => { if (el._v !== v) { el._v = v; el.textContent = v; } };
const cls = (el, c, on) => { if (el['_' + c] !== on) { el['_' + c] = on; el.classList.toggle(c, on); } };
const scale = (el, v) => { v = Math.max(0, Math.min(1, v)).toFixed(3); if (el._s !== v) { el._s = v; el.style.transform = `scaleX(${v})`; } };
const say = (s, sec = 2.2) => { $('alert').textContent = s; $('alert').classList.add('on'); alertT = sec; };
function icon(i, px) { const c = document.createElement('canvas'); c.width = c.height = px * 2; const g = c.getContext('2d'); if (i < 0) { g.scale(2, 2); g.font = '700 30px system-ui'; g.fillStyle = '#d9382b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', px / 2, px / 2 + 2); } else Scene.food(g, i, px, px * 1.02, px / 30); return c; }

// ---- lưu ----
function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* trình duyệt chặn lưu */ } }
function read(hot) { if (hot && hot.S) return G.load(hot.S); try { return G.load(JSON.parse(localStorage.getItem(KEY))); } catch { return G.fresh(); } }

// ---- hộp thoại ----
const dlg = $('dlg');
function modal(html, bind) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); bind && bind(); }
function gifts() {
  const open = STALLS.map((_, i) => i).filter(i => S.lv[i]), i = open[Math.random() * open.length | 0], hot = STALLS.filter((s, k) => S.lv[k] && s.hot).length * 2 >= open.length;
  const all = [
    ['Túi tiền lẻ', 'Nhận ngay ' + fmt(G.lump(S, 90)), () => gain(G.lump(S, 90))],
    ['Nước tăng lực', 'Mọi quán ×3 trong 40 giây', () => G.addBuff(S, { id: 'energy', stall: -1, mult: 3, len: 40, label: 'Nước tăng lực' })],
    ['Bà con ủng hộ', `${STALLS[i].name} tăng 2 cấp miễn phí`, () => { S.lv[i] += 2; Scene.celebrate(i); }],
    ['Loa phường gọi khách', 'Giờ cao điểm ngay lập tức', () => { S.meter = 95; const r = G.hail(S); if (r.rush) rush(); }],
    [hot ? 'Cầu mưa' : 'Cầu nắng', hot ? 'Trời mưa 45 giây, món nóng ×3' : 'Trời nắng 45 giây, món mát ×3', () => { S.weather = hot ? 'rain' : 'sun'; S.wUntil = S.t + 45; }],
  ].sort(() => Math.random() - .5).slice(0, 3);
  modal(`<h2>Gánh quà vặt</h2><p>Cô hàng rong cho bạn chọn một món.</p>` + all.map((x, k) => `<button class="gift" data-k="${k}">${x[0]}<small>${x[1]}</small></button>`).join(''),
    () => { let used = false; dlg.querySelectorAll('.gift').forEach(b => b.onclick = () => { if (used) return; used = true; dlg.close(); all[b.dataset.k][2](); Snd.play('open'); save(); }); });
}
function settings() {
  resetArm = false;
  modal(`<h2>Vỉa Hè Tycoon</h2><ul><li>Khách có bong bóng món ăn: chạm để mời, đầy thanh là có Giờ cao điểm ×5.</li><li>Mưa thì món nóng ×3, nắng gắt thì món mát ×3.</li><li>Xe trật tự tới: dọn hết ghế trước khi hết giờ.</li><li>Mốc cấp 10, 25, 50, 100… làm quán mạnh gấp đôi và nhà cao thêm.</li><li>Có nhân viên thì quán tự bán, kể cả khi tắt game (tối đa ${dur(G.offlineCap(S))}).</li></ul>
  <button class="buy plain" id="sndBtn"></button><button class="buy plain" id="resetBtn">Chơi lại từ đầu</button><button class="buy ok" id="closeBtn">Về bán hàng</button>`, () => {
    const lab = () => $('sndBtn').textContent = 'Âm thanh: ' + (S.sound ? 'bật' : 'tắt'); lab();
    $('sndBtn').onclick = () => { S.sound = !S.sound; Snd.set(S.sound); lab(); Snd.play('coin'); };
    $('resetBtn').onclick = () => { if (!resetArm) { resetArm = true; $('resetBtn').textContent = 'Xóa hết tiến độ? Chạm lần nữa'; return; } S = G.fresh(); rebind(); dlg.close(); say('Làm lại từ cốc trà đá!'); };
    $('closeBtn').onclick = () => dlg.close();
  });
}
function rebind() { Scene.setState(S); Snd.set(S.sound); upKey = moveKey = ''; save(); }

// ---- hành động ----
const gain = x => { G.gain(S, x); const [x0, y0] = Scene.center(); Scene.float(x0, y0, '+' + fmt(x), '#ffe45c', 38); Scene.burst(x0, y0, 24); };
function rush() { say('GIỜ CAO ĐIỂM! Mọi quán ×5', 2.6); Snd.play('rush'); }
function buy(i) {
  const r = G.buy(S, i, mode); if (!r) { Snd.play('no', 150); return false; }
  if (r.opened) { Scene.celebrate(i); say(`Khai trương quán ${STALLS[i].name}!`); Snd.play('open'); }
  else if (r.miles.length) { Scene.celebrate(i); const m = r.miles.at(-1); say(`${STALLS[i].name} cấp ${m}: ${G.mileFast(m) ? 'bán nhanh gấp đôi' : 'thu nhập gấp đôi'}!`); Snd.play('mile'); }
  else Snd.play('buy', 60);
  paint(); return true;
}
function hold(btn, fn) { // chạm một lần hoặc giữ để mua liên tục
  let t, held = false; const stop = () => { clearTimeout(t); clearInterval(t); };
  btn.addEventListener('pointerdown', () => { held = false; stop(); t = setTimeout(() => { held = true; t = setInterval(() => fn() || stop(), 90); }, 380); });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(e, stop);
  btn.addEventListener('click', () => { if (!held) fn(); held = false; });
}

const handlers = {
  hail(x, y) { const r = G.hail(S); Scene.float(x, y, '+' + fmt(r.gain), '#aef58a', 26); Scene.burst(x, y + 20, 7); Snd.play('hail'); if (r.rush) rush(); },
  stall(i, x, y) {
    if (!S.lv[i]) { show('shops'); if (G.bulk(S, i, 1) <= S.cash) buy(i); else { cards[i].el.scrollIntoView({ block: 'nearest' }); say(`Cần ${fmt(G.bulk(S, i, 1))} để mở quán ${STALLS[i].name}`, 1.6); Snd.play('no'); } }
    else if (S.staff[i]) say(`${STALLS[i].staff}: “${STALLS[i].line}”`, 1.8);
    else if (G.serve(S, i)) { Scene.burst(x - 45, y, 5, ['#fff', '#ffd23f']); Snd.play('pop'); }
  },
  stool(left) { Snd.play('pop'); if (left) say(`Dọn nhanh! Còn ${left} ghế`, 1.4); },
  patrol(ok) {
    if (ok) { S.stat.event++; const x = G.lump(S, 90); gain(x); say(`Vỉa hè gọn gàng! Phường khen, thưởng ${fmt(x)}`, 2.8); Snd.play('open'); }
    else { G.addBuff(S, { id: 'fine', stall: -1, mult: .5, len: 15, label: 'Bị nhắc nhở' }); say('Dọn không kịp, bị nhắc nhở! Bán chậm 15 giây', 2.8); Snd.play('bad'); }
  },
  actor(kind) {
    S.stat.event++; Snd.play('mile');
    if (kind === 'vendor') return gifts();
    const open = STALLS.map((_, i) => i).filter(i => S.staff[i] && S.lv[i]), i = open.length ? open[Math.random() * open.length | 0] : 0;
    G.addBuff(S, { id: 'viral', stall: i, mult: 10, len: 30, label: STALLS[i].name + ' lên xu hướng' }); say(`Quán ${STALLS[i].name} lên xu hướng! ×10 trong 30 giây`, 2.8); Scene.celebrate(i);
  },
  miss() {}, cat() { Snd.play('meow'); },
};
function events() {
  if (S.t < S.nextEvent || Scene.busyStreet || dlg.open || S.stat.best < 12) return;
  const r = Math.random(), shops = S.lv.filter(Boolean).length;
  if (r < .28 && shops > 1) { Scene.startPatrol(12); say('Xe trật tự tới! Chạm dọn 8 cái ghế', 2.4); Snd.play('siren'); } else Scene.spawnActor(r < .66 ? 'reviewer' : 'vendor');
  S.nextEvent = S.t + (50 + Math.random() * 30) * .88 ** G.perk(S, 'luck');
}

// ---- dựng & vẽ lại ----
function build() {
  $('cards').replaceChildren(...STALLS.map((s, i) => {
    const el = document.createElement('article'); el.className = 'card';
    el.innerHTML = `<button class="pic" aria-label="Bán ${s.name}"><b></b></button><div><h3>${s.name}</h3><p class="inc"></p><span class="bar"><i></i></span><p class="next"></p></div><button class="buy"><span></span><small></small></button><button class="hire"></button>`;
    const q = x => el.querySelector(x), c = cards[i] = { el, lv: q('.pic b'), inc: q('.inc'), bar: q('.bar'), fill: q('.bar i'), next: q('.next'), buy: q('.buy'), n: q('.buy span'), cost: q('.buy small'), hire: q('.hire') };
    q('.pic').prepend(icon(i, 56)); q('.pic').onclick = () => { Scene.focus(i); if (S.lv[i] && G.serve(S, i)) Snd.play('pop'); };
    hold(c.buy, () => buy(i));
    c.hire.onclick = () => { if (G.hire(S, i)) { say(`${s.staff} vào làm! Quán ${s.name} tự bán`); Snd.play('open'); Scene.celebrate(i); paint(); } else Snd.play('no'); };
    return el;
  }));
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => show(b.dataset.tab));
  document.querySelectorAll('#modes button').forEach(b => b.onclick = () => { mode = b.dataset.m; modes(); paint(); });
  $('gear').onclick = settings; $('misBtn').onclick = () => { const r = G.claim(S); if (r) { gain(0); Scene.float(...Scene.center(), 'Thưởng ' + fmt(r), '#ffe45c', 34); Snd.play('mile'); save(); paint(); } };
  addEventListener('keydown', e => { if (dlg.open || e.target.closest?.('button') && e.key === ' ') return; if (e.key === 'ArrowLeft') Scene.pan(-250); else if (e.key === 'ArrowRight') Scene.pan(250); else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) Scene.hailNearest(); } });
  modes(); show('shops');
}
const modes = () => document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode));
function show(t) { tab = t; for (const k of ['shops', 'ups', 'move']) $(k).hidden = k !== t; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t)); paint(); }

function paintShops() {
  let shown = 0;
  STALLS.forEach((s, i) => {
    const c = cards[i], open = S.lv[i] > 0; const vis = open || shown < 3; if (!open) shown++; c.el.hidden = !vis; if (!vis) return;
    const p = G.plan(S, i, mode), ok = p.cost <= S.cash; cls(c.el, 'locked', !open); c.lv.hidden = !open; put(c.lv, S.lv[i]);
    put(c.inc, open ? `${fmt(G.revenue(S, i))} / ${G.cycle(S, i) >= 1 ? G.cycle(S, i).toFixed(1).replace('.', ',') + ' giây' : 'lượt siêu tốc'}` : s.hot ? 'Món nóng, đắt hàng khi mưa' : 'Món mát, đắt hàng khi nắng');
    c.bar.hidden = !open; const nm = G.nextMile(S.lv[i]); put(c.next, open ? `Mốc ${nm}: ${G.mileFast(nm) ? 'nhanh ×2' : 'tiền ×2'}` : 'Chưa mở');
    put(c.n, open ? `Nâng +${p.n}` : 'Mở quán'); put(c.cost, fmt(p.cost)); cls(c.buy, 'ok', ok);
    c.hire.hidden = !open || S.staff[i]; if (!c.hire.hidden) { put(c.hire, `Thuê ${s.staff} để quán tự bán: ${fmt(s.staffCost)}`); cls(c.hire, 'ok', S.cash >= s.staffCost); }
  });
}
function paintUps() {
  const list = UPS.filter(u => G.upOpen(S, u)).sort((a, b) => a.cost - b.cost).slice(0, 14), key = list.map(u => u.id).join() + Object.keys(S.ups).length;
  if (key !== upKey) {
    upKey = key; const box = $('ups'); box.replaceChildren();
    const n = document.createElement('p'); n.className = 'note'; n.textContent = list.length ? `Đã học ${Object.keys(S.ups).length}/${UPS.length} bí kíp. Nâng cấp quán để lộ thêm.` : 'Nâng quán lên cấp 5, 25, 60, 120 để lộ bí kíp mới.'; box.append(n);
    for (const u of list) {
      const el = document.createElement('article'); el.className = 'row'; el.innerHTML = `<div><h3>${u.name}</h3><p>${u.stall < 0 ? 'Mọi quán ×1,5' : STALLS[u.stall].name + ' ×2'}</p></div><button class="buy">${fmt(u.cost)}</button>`;
      el.prepend(icon(u.stall, 48)); const b = el.querySelector('button'); b.dataset.cost = u.cost; b.setAttribute('aria-label', `Học ${u.name}, ${fmt(u.cost)}`); b.onclick = () => { if (G.learn(S, u.id)) { Snd.play('mile'); say(`Học xong: ${u.name}`); if (u.stall >= 0) Scene.celebrate(u.stall); paint(); } else Snd.play('no'); }; box.append(el);
    }
  }
  $('ups').querySelectorAll('button').forEach(b => cls(b, 'ok', S.cash >= +b.dataset.cost));
}
function paintMove() {
  // Chỉ dựng lại khi cấu trúc đổi; số liệu chạy liên tục thì vá từng chữ để không mất cú bấm.
  const got = G.starsFor(S.run), key = [S.stars, S.city, JSON.stringify(S.perks)].join('|');
  if (key !== moveKey) { moveKey = key; buildMove(); }
  put($('gotN'), got + ' sao'); put($('nextN'), fmt(G.starNext(S))); put($('runN'), fmt(S.run)); put($('moveBtn'), got ? 'Chuyển phố' : 'Chưa đủ sao để chuyển'); cls($('moveBtn'), 'ok', got > 0);
}
function buildMove() {
  const nextCity = CITIES[(S.city + 1) % 5], box = $('move'), top = box.scrollTop;
  box.innerHTML = `<div id="moveBox"><h2>Chuyển tới ${nextCity}</h2><p>Bán lại cả phố, làm lại từ cốc trà đá ở nơi mới. Đổi lại bạn nhận sao: mỗi sao từng nhận cho +3% thu nhập mãi mãi, kể cả khi đã tiêu.</p><p>Chuyển bây giờ nhận <strong id="gotN"></strong><br>Sao kế tiếp khi phố này kiếm được <span id="nextN"></span> (đang có <span id="runN"></span>)</p><button class="buy" id="moveBtn"></button></div>
  <h3>Tiêu sao: đang có ${S.stars} (thưởng +${S.starsAll * 3}%)</h3>` + PERKS.map(p => { const n = G.perk(S, p.id), full = n >= p.max, c = p.cost(n); return `<article class="row two"><div><h3>${p.name} ${n}/${p.max}</h3><p>${p.desc}</p></div><button class="buy ${!full && S.stars >= c ? 'ok' : ''}" data-p="${p.id}">${full ? 'Đủ rồi' : c + ' sao'}</button></article>`; }).join('');
  box.scrollTop = top;
  $('moveBtn').onclick = () => { if (!G.starsFor(S.run)) return Snd.play('no'); modal(`<h2>Chuyển tới ${nextCity}?</h2><p>Tiền, quán, nhân viên và bí kíp ở ${CITIES[S.city % 5]} sẽ mất. Bạn nhận</p><p class="big">${G.starsFor(S.run)} sao</p><button class="buy ok" id="goBtn">Lên đường</button><button class="buy plain" id="stayBtn">Ở lại bán tiếp</button>`, () => { $('stayBtn').onclick = () => dlg.close(); $('goBtn').onclick = () => { const n = G.move(S); dlg.close(); rebind(); say(`Chào ${CITIES[S.city % 5]}! Nhận ${n} sao`, 3); Snd.play('rush'); paint(); }; }); };
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (G.buyPerk(S, b.dataset.p)) { Snd.play('mile'); save(); paint(); } else Snd.play('no'); });
}
function paint() {
  put($('cash'), fmt(S.cash)); const r = G.rate(S); put($('rate'), r ? fmt(r) + ' mỗi giây' : 'Chạm vào quán để bán'); put($('city'), 'Phố ' + CITIES[S.city % 5]);
  const m = G.mission(S.mis), now = G.misNow(S, m), done = now >= m.n; put($('misText'), m.t); scale($('misFill'), now / m.n); put($('misBtn'), done ? 'Nhận ' + fmt(G.misReward(S, m)) : `${Math.min(now, m.n)}/${m.n}`); cls($('misBtn'), 'ok', done);
  const nUp = UPS.filter(u => G.upOpen(S, u) && u.cost <= S.cash).length; put($('upDot'), nUp ? String(nUp) : ''); const st = G.starsFor(S.run); put($('moveDot'), st >= Math.max(5, S.starsAll * .5) ? '★' : '');
  if (tab === 'shops') paintShops(); else if (tab === 'ups') paintUps(); else paintMove();
  const chips = S.buffs.map(b => [b.mult > 1 ? 'hot' : 'bad', `${b.label} ×${String(b.mult).replace('.', ',')} · ${Math.ceil(b.until - S.t)}s`]); if (S.weather !== 'clear') chips.unshift(['sky', (S.weather === 'rain' ? 'Mưa: món nóng ×3' : 'Nắng gắt: món mát ×3') + ` · ${Math.ceil(S.wUntil - S.t)}s`]); if (Scene.patrol) chips.unshift(['bad', `Dọn ghế: ${Math.ceil(Scene.patrol.t)}s`]);
  const html = chips.map(c => `<span class="${c[0]}">${c[1]}</span>`).join(''); if ($('buffs')._h !== html) { $('buffs')._h = html; $('buffs').innerHTML = html; }
  const inR = G.inRush(S), b = S.buffs.find(x => x.id === 'rush'); cls($('meter'), 'rush', inR); put($('meterText'), inR ? 'GIỜ CAO ĐIỂM! Mời khách được ×3' : S.meter < 5 ? 'Chạm khách có bong bóng để mời' : `Độ đông vui ${Math.floor(S.meter)}%`); scale($('meterFill'), inR && b ? (b.until - S.t) / b.len : S.meter / 100);
  if (S.weather !== wLast) { if (wLast && S.weather !== 'clear') say(S.weather === 'rain' ? 'Mưa rồi! Món nóng ×3' : 'Nắng gắt! Món mát ×3'); wLast = S.weather; }
}

// ---- vòng lặp ----
function away(sec) { const o = G.offline(S, sec); S.last = Date.now(); if (o.gain > 0 && sec > 60 && !dlg.open) modal(`<h2>Quán vẫn đông khách!</h2><p>Bạn đi vắng ${dur(sec)}${sec > o.sec ? `, nhân viên bán được ${dur(o.sec)} đầu` : ''}. Cả phố kiếm được</p><p class="big">${fmt(o.gain)}</p><button class="buy ok" id="okBtn">Cất vào két</button>`, () => $('okBtn').onclick = () => { dlg.close(); Snd.play('open'); }); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (!(dt > 0)) return;
  if (dt > 5) { away(dt); dt = .05; } const out = []; G.step(S, dt, out); for (const o of out) if (Scene.sold(o.i, o.amt)) Snd.play('coin', 320);
  events(); Scene.update(Math.min(dt, .1)); Scene.draw(); for (let i = 0; i < 8; i++) if (S.lv[i] && tab === 'shops') scale(cards[i].fill, S.staff[i] && G.cycle(S, i) < .5 ? 1 : S.prog[i]);
  if (alertT > 0 && (alertT -= dt) <= 0) $('alert').classList.remove('on'); if ((uiT -= dt) < 0) { uiT = .12; paint(); } if ((saveT -= dt) < 0) { saveT = 5; save(); }
}
function start(hot) {
  S = read(hot); Snd.set(S.sound); Scene.init($('street'), S, handlers); build();
  if (S.last) { const sec = (Date.now() - S.last) / 1000; if (sec > 10) away(sec); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
  window.claude?.hot?.snapshot?.(() => ({ S: { ...S, last: Date.now() } })); if (location.hostname === '127.0.0.1') window.dbg = { get S() { return S; }, Scene, handlers }; // chỉ để thử trên máy
  last = performance.now(); requestAnimationFrame(frame);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
