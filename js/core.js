// Lõi game: dữ liệu + luật kinh tế. Không đụng DOM để chạy được trong Node (tools/sim.js).
(function (root) {
'use strict';

// cost: giá cấp đầu · g: hệ số tăng giá · t: giây/lượt · r: thu nhập mỗi giây ở cấp 1 · hot: món nóng (hợp mưa) hay mát (hợp nắng)
const STALLS = [
  { id: 'trada',  name: 'Trà đá',   cost: 5,     g: 1.1,  t: 1.2, r: 1,  hot: false, staff: 'Bà Tám',   line: 'Ngồi xuống đây, uống cốc trà đã cháu!' },
  { id: 'banhmi', name: 'Bánh mì',  cost: 100,    g: 1.15,  t: 2.5, r: 4,     hot: true,  staff: 'Chú Ba',   line: 'Bánh mì nóng giòn, thêm pate không em?' },
  { id: 'caphe',  name: 'Cà phê',   cost: 2000,   g: 1.145, t: 4,   r: 28,    hot: false, staff: 'Anh Phin', line: 'Nâu đá hay bạc xỉu đây?' },
  { id: 'pho',    name: 'Phở bò',   cost: 3.5e4, g: 1.14,  t: 6,   r: 190,   hot: true,  staff: 'Cô Thìn',  line: 'Tái nạm một bát, nhiều hành nhé!' },
  { id: 'che',    name: 'Chè',      cost: 7e5, g: 1.135, t: 9,   r: 1600,  hot: false, staff: 'Bé Na',    line: 'Chè thập cẩm full topping ạ!' },
  { id: 'buncha', name: 'Bún chả',  cost: 1.4e7, g: 1.13,  t: 13,  r: 14000, hot: true,  staff: 'Bác Hiền', line: 'Quạt chả thơm cả phố luôn!' },
  { id: 'bia',    name: 'Bia hơi',  cost: 3e8,   g: 1.125, t: 18,  r: 1.35e5, hot: false, staff: 'Anh Dzô',  line: 'Một, hai, ba… dzô!' },
  { id: 'lau',    name: 'Lẩu',      cost: 5e9,   g: 1.12,  t: 25,  r: 1.4e6,   hot: true,  staff: 'Chị Hội',  line: 'Nồi này đủ mười người ăn!' },
];
STALLS.forEach(s => { s.staffCost = s.cost * (s.id === 'trada' ? 24 : 12); });

const UP_NAMES = {
  trada:  ['Đá sạch viên to', 'Kẹo lạc ăn kèm', 'Hướng dương rang', 'Trà ướp sen'],
  banhmi: ['Pate nhà làm', 'Lò than hoa', 'Tương ớt gia truyền', 'Trứng ốp hai lòng đỏ'],
  caphe:  ['Phin nhôm cổ', 'Sữa đặc nhiều', 'Kem trứng bông', 'Hạt rang mộc'],
  pho:    ['Quẩy giòn', 'Ninh xương 24 giờ', 'Hành trần nước béo', 'Bò tái lăn'],
  che:    ['Trân châu cốt dừa', 'Thạch lá nếp', 'Sầu riêng xịn', 'Đá bào như tuyết'],
  buncha: ['Quạt con cóc', 'Nem cua bể', 'Nước chấm bí truyền', 'Than hoa Hòa Bình'],
  bia:    ['Cốc thủy tinh bọt khí', 'Lạc luộc', 'Bom bia mát lạnh', 'Nem chua rán'],
  lau:    ['Bếp cồn mới', 'Rau thả ga', 'Nước dùng sa tế', 'Bò Mỹ cuộn hoa'],
};
const UP_TIER = [15, 600, 6e4, 2e7];
const UP_LEVEL = [5, 25, 60, 120];
const UPS = [];
STALLS.forEach((s, i) => UP_NAMES[s.id].forEach((n, k) =>
  UPS.push({ id: s.id + k, stall: i, name: n, cost: s.cost * UP_TIER[k], need: UP_LEVEL[k], mult: 2 })));
[['Biển hiệu đèn LED', 2500], ['Ghế nhựa Song Long', 1e5], ['Quét mã QR', 5e6], ['Lên app giao đồ ăn', 4e8], ['Bao cả ngõ gửi xe', 4e10],
 ['Lên sóng truyền hình', 6e12], ['Sao Michelin vỉa hè', 1e15], ['Phố đi bộ cuối tuần', 1e18]]
  .forEach(([n, c], k) => UPS.push({ id: 'all' + k, stall: -1, name: n, cost: c, need: 0, mult: 1.5 }));

const PERKS = [
  { id: 'cash',  name: 'Vốn mẹ cho',     desc: 'Bắt đầu phố mới với nhiều tiền hơn', max: 6, cost: n => 3 * 2 ** n },
  { id: 'staff', name: 'Người nhà',      desc: 'Giữ lại thêm 1 nhân viên khi chuyển phố', max: 8, cost: n => 4 + 4 * n },
  { id: 'pot',   name: 'Nồi gia truyền', desc: 'Mọi quán thu nhập ×1,5', max: 10, cost: n => 8 * 2.5 ** n | 0 },
  { id: 'rush',  name: 'Loa kẹo kéo',    desc: 'Giờ cao điểm dài thêm 4 giây', max: 5, cost: n => 4 * 2 ** n },
  { id: 'hail',  name: 'Dẻo mồm',        desc: 'Mời khách được thêm 100% tiền', max: 8, cost: n => 3 * 2 ** n },
  { id: 'luck',  name: 'Hữu duyên',      desc: 'Sự kiện đến nhanh hơn 12%', max: 4, cost: n => 6 * 2 ** n },
  { id: 'sleep', name: 'Ngủ vẫn có tiền', desc: 'Thêm 4 giờ thu nhập khi tắt game', max: 4, cost: n => 4 * 2 ** n },
  { id: 'deal',  name: 'Mối ruột chợ đầu mối', desc: 'Nâng cấp quán rẻ hơn 10%', max: 6, cost: n => 5 * 2 ** n },
];

const CITIES = ['Hà Nội', 'Huế', 'Đà Nẵng', 'Đà Lạt', 'Sài Gòn'];

const MISSIONS = [
  { k: 'serve', n: 5,        t: 'Chạm quán trà đá, bán 5 lượt', flat: 10 },
  { k: 'lv', s: 0, n: 5,     t: 'Nâng Trà đá lên cấp 5', flat: 25 },
  { k: 'hail', n: 5,         t: 'Mời 5 khách có bong bóng món ăn', flat: 40 },
  { k: 'lv', s: 1, n: 1,     t: 'Mở quán Bánh mì', flat: 50 },
  { k: 'staff', n: 1,        t: 'Thuê nhân viên đầu tiên', flat: 80 },
  { k: 'lv', s: 0, n: 10,    t: 'Trà đá cấp 10 (nhà xây thêm tầng)', flat: 120 },
  { k: 'ups', n: 1,          t: 'Học 1 bí kíp', flat: 150 },
  { k: 'staff', n: 2,        t: 'Có 2 nhân viên', flat: 300 },
  { k: 'lv', s: 2, n: 1,     t: 'Mở quán Cà phê', flat: 500 },
  { k: 'rush', n: 1,         t: 'Mời khách tới khi có Giờ cao điểm', flat: 800 },
  { k: 'lv', s: 1, n: 25,    t: 'Bánh mì cấp 25 (bán nhanh gấp đôi)' },
  { k: 'lv', s: 3, n: 1,     t: 'Mở quán Phở bò' },
  { k: 'event', n: 2,        t: 'Tóm 2 sự kiện trên phố' },
  { k: 'lv', s: 2, n: 25,    t: 'Cà phê cấp 25' },
  { k: 'ups', n: 6,          t: 'Học 6 bí kíp' },
  { k: 'lv', s: 4, n: 1,     t: 'Mở quán Chè' },
  { k: 'hail', n: 80,        t: 'Mời tổng cộng 80 khách' },
  { k: 'lv', s: 3, n: 50,    t: 'Phở bò cấp 50' },
  { k: 'lv', s: 5, n: 1,     t: 'Mở quán Bún chả' },
  { k: 'rush', n: 5,         t: 'Đạt 5 lần Giờ cao điểm' },
  { k: 'staff', n: 6,        t: 'Có 6 nhân viên' },
  { k: 'lv', s: 6, n: 1,     t: 'Mở quán Bia hơi' },
  { k: 'lv', s: 7, n: 1,     t: 'Mở quán Lẩu' },
  { k: 'city', n: 1,         t: 'Chuyển sang phố mới' },
];
function mission(i) {
  if (i < MISSIONS.length) return MISSIONS[i];
  const j = i - MISSIONS.length, a = j >> 1;
  return j % 2 ? { k: 'hail', n: 200 + a * 120, t: `Mời tổng cộng ${200 + a * 120} khách` }
               : { k: 'best', n: 300 + a * 100, t: `Tổng cấp các quán đạt ${300 + a * 100}` };
}

const DAY = 200, METER_MAX = 100;

function fresh() {
  return { v: 1, cash: 0, run: 0, total: 0, lv: [1, 0, 0, 0, 0, 0, 0, 0], prog: Array(8).fill(0), busy: Array(8).fill(false),
    staff: Array(8).fill(false), ups: {}, stars: 0, starsAll: 0, perks: {}, city: 0, mis: 0,
    stat: { serve: 0, hail: 0, rush: 0, event: 0, best: 1 }, t: 20, meter: 0, buffs: [],
    weather: 'clear', wUntil: 95, nextEvent: 70, last: 0, sound: true };
}

// ---- hệ số ----
// Mốc tiền ×2: 10, 50, 150, rồi mỗi 50. Mốc nhanh ×2: 25, 100, 200.
const FAST = [25, 100, 200];
const isMile = l => l === 10 || l === 25 || (l >= 50 && l % 50 === 0);
const MILES = []; for (let l = 1; l <= 5000; l++) if (isMile(l)) MILES.push(l);
const milesPassed = l => { let n = 0; while (n < MILES.length && MILES[n] <= l) n++; return n; };
const nextMile = l => MILES[milesPassed(l)] || Infinity;
const mileFast = l => FAST.includes(l);
const fastN = l => FAST.filter(x => x <= l).length;
const perk = (S, id) => S.perks[id] || 0;

function weatherMult(S, i) {
  const hot = STALLS[i].hot;
  if (S.weather === 'rain') return hot ? 3 : 0.7;
  if (S.weather === 'sun') return hot ? 0.7 : 3;
  return 1;
}
function permMult(S, i) {
  let m = 2 ** (milesPassed(S.lv[i]) - fastN(S.lv[i]));
  for (const u of UPS) if (S.ups[u.id] && (u.stall === i || u.stall < 0)) m *= u.mult;
  return m * (1 + 0.03 * S.starsAll) * 1.5 ** perk(S, 'pot');
}
function buffMult(S, i) {
  let m = 1;
  for (const b of S.buffs) if (b.until > S.t && (b.stall < 0 || b.stall === i)) m *= b.mult;
  return m;
}
const cycle = (S, i) => STALLS[i].t / 2 ** fastN(S.lv[i]);
const baseRev = (S, i) => STALLS[i].r * STALLS[i].t * S.lv[i] * permMult(S, i);
const revenue = (S, i) => baseRev(S, i) * buffMult(S, i) * weatherMult(S, i);
// Thu nhập ổn định (không tính buff/thời tiết): dùng cho thưởng và lúc vắng mặt.
function steady(S) { let r = 0; for (let i = 0; i < 8; i++) if (S.staff[i] && S.lv[i]) r += baseRev(S, i) / cycle(S, i); return r; }
function rate(S) { let r = 0; for (let i = 0; i < 8; i++) if (S.staff[i] && S.lv[i]) r += revenue(S, i) / cycle(S, i); return r; }

// ---- giá ----
const priceAt = (S, i, l) => STALLS[i].cost * STALLS[i].g ** l * 0.9 ** perk(S, 'deal');
function bulk(S, i, n) { const g = STALLS[i].g; return priceAt(S, i, S.lv[i]) * (g ** n - 1) / (g - 1); }
function affordable(S, i) {
  const g = STALLS[i].g, p = priceAt(S, i, S.lv[i]);
  let n = Math.max(0, Math.floor(Math.log(S.cash * (g - 1) / p + 1) / Math.log(g)));
  while (n > 0 && bulk(S, i, n) > S.cash) n--;
  return n;
}
function plan(S, i, mode) {
  if (!S.lv[i]) return { n: 1, cost: bulk(S, i, 1) };
  let n = mode === 'max' ? Math.max(1, affordable(S, i)) : mode === 'mile' ? nextMile(S.lv[i]) - S.lv[i] : +mode;
  return { n, cost: bulk(S, i, n) };
}

// ---- hành động ----
function gain(S, x) { S.cash += x; S.run += x; S.total += x; }
const sumLv = S => S.lv.reduce((a, b) => a + b, 0);
function buy(S, i, mode) {
  const p = plan(S, i, mode); if (p.cost > S.cash) return null;
  const before = S.lv[i]; S.cash -= p.cost; S.lv[i] += p.n;
  S.stat.best = Math.max(S.stat.best, sumLv(S));
  const hit = MILES.filter(m => m > before && m <= S.lv[i]);
  return { n: p.n, opened: before === 0, miles: hit };
}
function hire(S, i) { const c = STALLS[i].staffCost; if (S.staff[i] || !S.lv[i] || S.cash < c) return false; S.cash -= c; S.staff[i] = true; return true; }
const upOpen = (S, u) => !S.ups[u.id] && (u.stall < 0 ? S.run * 4 >= u.cost : S.lv[u.stall] >= u.need);
function learn(S, id) { const u = UPS.find(x => x.id === id); if (!upOpen(S, u) || S.cash < u.cost) return false; S.cash -= u.cost; S.ups[id] = 1; return true; }
function serve(S, i) { if (!S.lv[i] || S.busy[i] || S.staff[i]) return false; S.busy[i] = true; return true; }

const hailGain = S => Math.max(1 + sumLv(S) * 0.4, steady(S) * 0.8) * (1 + perk(S, 'hail'));
const rushLen = S => 14 + 4 * perk(S, 'rush');
const inRush = S => S.buffs.some(b => b.id === 'rush' && b.until > S.t);
function hail(S) {
  const g = hailGain(S) * (inRush(S) ? 3 : 1); gain(S, g); S.stat.hail++;
  let rush = false;
  if (!inRush(S)) { S.meter += 5; if (S.meter >= METER_MAX) { S.meter = 0; rush = true; S.stat.rush++; addBuff(S, { id: 'rush', stall: -1, mult: 5, len: rushLen(S), label: 'Giờ cao điểm' }); } }
  return { gain: g, rush };
}
function addBuff(S, b) { S.buffs = S.buffs.filter(x => x.id !== b.id); S.buffs.push({ id: b.id, stall: b.stall, mult: b.mult, len: b.len, until: S.t + b.len, label: b.label }); }

const lump = (S, sec) => Math.max(20 + S.run * 0.02, steady(S) * sec);
const misNow = (S, m) => m.k === 'lv' ? S.lv[m.s] : m.k === 'staff' ? S.staff.filter(Boolean).length : m.k === 'ups' ? Object.keys(S.ups).length : m.k === 'city' ? S.city : S.stat[m.k];
const misReward = (S, m) => m.flat ? Math.max(m.flat, steady(S) * 20) : lump(S, 60);
function claim(S) { const m = mission(S.mis); if (misNow(S, m) < m.n) return 0; const r = misReward(S, m); gain(S, r); S.mis++; return r; }

// ---- chuyển phố ----
const STAR_BASE = 5e10;
const starsFor = run => Math.floor(10 * (run / STAR_BASE) ** 0.25);
const starNext = S => STAR_BASE * ((starsFor(S.run) + 1) / 10) ** 4;
function move(S) {
  const got = starsFor(S.run); if (got < 1) return 0;
  const f = fresh(), keep = perk(S, 'staff');
  S.stars += got; S.starsAll += got; S.city++;
  for (const k of ['run', 'lv', 'prog', 'busy', 'staff', 'ups', 'meter', 'buffs', 'weather']) S[k] = f[k];
  S.wUntil = S.t + 60; S.nextEvent = S.t + 45;
  for (let i = 0; i < keep; i++) S.staff[i] = true;
  S.cash = perk(S, 'cash') ? 100 * 12 ** (perk(S, 'cash') - 1) : 0;
  return got;
}
function buyPerk(S, id) {
  const p = PERKS.find(x => x.id === id), n = perk(S, id), c = p.cost(n);
  if (n >= p.max || S.stars < c) return false; S.stars -= c; S.perks[id] = n + 1; return true;
}

// ---- nhịp game ---- out: mảng nhận {i, n, amt} cho hiệu ứng
function step(S, dt, out, rnd = Math.random) {
  S.t += dt;
  for (let i = 0; i < 8; i++) {
    if (!S.lv[i] || !(S.staff[i] || S.busy[i])) continue;
    S.prog[i] += dt / cycle(S, i);
    if (S.prog[i] < 1) continue;
    const n = S.staff[i] ? Math.floor(S.prog[i]) : 1, amt = revenue(S, i) * n;
    S.prog[i] = S.staff[i] ? S.prog[i] - n : 0; S.busy[i] = false; S.stat.serve += n;
    gain(S, amt); if (out) out.push({ i, n, amt });
  }
  if (!inRush(S)) S.meter = Math.max(0, S.meter - dt * 1.2);
  if (S.buffs.length) S.buffs = S.buffs.filter(b => b.until > S.t);
  if (S.t > S.wUntil) {
    S.weather = S.weather !== 'clear' ? 'clear' : rnd() < 0.5 ? 'rain' : 'sun';
    S.wUntil = S.t + (S.weather === 'clear' ? 60 + rnd() * 40 : 35);
  }
}
const offlineCap = S => (4 + 4 * perk(S, 'sleep')) * 3600;
function offline(S, sec) { const s = Math.min(sec, offlineCap(S)), g = steady(S) * s; gain(S, g); return { sec: s, gain: g }; }

function load(raw) {
  const f = fresh(); if (!raw || typeof raw !== 'object' || raw.v !== 1) return f;
  for (const k in f) if (raw[k] === undefined || typeof raw[k] !== typeof f[k]) raw[k] = f[k];
  for (const k in f.stat) if (!Number.isFinite(raw.stat[k])) raw.stat[k] = f.stat[k];
  for (const k of ['cash', 'run', 'total', 't']) if (!Number.isFinite(raw[k])) raw[k] = f[k];
  return raw;
}

// Đơn vị gốc là nghìn đồng.
const SUF = ['K', ' Tr', ' Tỷ', ' NgTỷ', ' TrTỷ', ' TỷTỷ'];
function fmt(x) {
  if (!(x > 0)) return '0K';
  if (x < 1000) return (x < 10 && x % 1 > 0.05 ? x.toFixed(1).replace('.', ',') : Math.floor(x)) + 'K';
  let e = Math.floor(Math.log10(x) / 3), v = x / 1000 ** e;
  if (v >= 999.5) { v /= 1000; e++; }
  const j = e - SUF.length, s = SUF[e] || ' ' + String.fromCharCode(97 + (j / 26 | 0), 97 + j % 26);
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)).replace('.', ',') + s;
}
function dur(s) { s = Math.max(0, Math.ceil(s)); return s < 60 ? s + ' giây' : s < 3600 ? Math.floor(s / 60) + ' phút' : Math.floor(s / 3600) + ' giờ ' + Math.floor(s % 3600 / 60) + ' phút'; }

root.G = { STALLS, UPS, PERKS, CITIES, DAY, METER_MAX, mission, fresh, load, milesPassed, nextMile, mileFast, perk, weatherMult, buffMult, cycle, revenue, steady, rate,
  bulk, plan, buy, hire, upOpen, learn, serve, hail, hailGain, rushLen, inRush, addBuff, lump, misNow, misReward, claim, starsFor, starNext, move, buyPerk, step, offline, offlineCap, gain, fmt, dur };
if (typeof module !== 'undefined') module.exports = root.G;
})(typeof window !== 'undefined' ? window : globalThis);
