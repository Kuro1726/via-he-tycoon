// Con phố: vẽ canvas, khách đi đường, sự kiện. Toạ độ thế giới cao 640, GROUND là chân nhà.
const Scene = (() => {
'use strict';
const H = 640, GROUND = 430, CURB = 548, LOT = 250, X0 = 90, W = X0 * 2 + LOT * 8, INK = '#2a1a1f';
const CITY_WALLS = [
  ['#f4b83f', '#e98a63', '#79b8a4', '#f6d27a', '#86b3dc', '#e89aa6', '#b5c86f', '#dd9a4e'], // Hà Nội: vàng phố cổ
  ['#a987c9', '#e7c65a', '#c96f6f', '#8f9fd6', '#d8a3cf', '#8fbf9a', '#b98ad0', '#e09a55'], // Huế: tím, vàng cung đình
  ['#5fb6dc', '#fbf0d8', '#4fc1b5', '#ffcf70', '#9ad4ee', '#ff9d7a', '#73a9e0', '#f3e3b5'], // Đà Nẵng: biển
  ['#f3a6b8', '#a8cf9a', '#f7e3c8', '#c7a7dc', '#f7c98b', '#9cc7d8', '#ee8f98', '#d5dc9a'], // Đà Lạt: hoa
  ['#ff8552', '#3fbfa8', '#ffc53d', '#f2668b', '#4f9de8', '#a6d64f', '#b67be8', '#ff6f61'], // Sài Gòn: rực
];
let WALLS = CITY_WALLS[0];
const AWN = ['#2f8f6b', '#d9412e', '#7a4a2c', '#c8322b', '#e0578a', '#e2762a', '#2b72b8', '#b3202c'];
const SHIRTS = ['#e4572e', '#2e86ab', '#f2c14e', '#6a994e', '#a23b72', '#f7f3e8', '#3d5a80', '#ee8fa9', '#5f4bb6'];
const PANTS = ['#2f3e5c', '#4a3b35', '#6b7a8f', '#20262e'], SKIN = ['#f2c49b', '#e5ab7c', '#d6965f'];
const SKY = [ // giờ trong ngày: [mốc, đỉnh trời, chân trời, độ tối]
  [0, '#6fc3ee', '#d9f1ee', 0], [.42, '#5bb4ea', '#e4f3e2', 0], [.54, '#5667ae', '#ffab6b', .25], [.62, '#1c2350', '#6b4a7e', .72],
  [.86, '#141a40', '#3f3a6e', .75], [.94, '#7f88c8', '#ffc59b', .25], [1, '#6fc3ee', '#d9f1ee', 0]];
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let cv, c, S, dpr = 1, vw = 0, vh = 0, sc = 1, camX = 0, camTo = 0, clock = 0, on = {};
let peds = [], floats = [], bits = [], bikes = [], actors = [], drops = [], stools = null, pulse = Array(8).fill(0), lastFloat = Array(8).fill(-9), spawn = 0, bikeT = 2, cat = 0, shake = 0;

const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
const skyAt = p => { let i = 0; while (SKY[i + 1][0] < p) i++; const a = SKY[i], b = SKY[i + 1], t = (p - a[0]) / (b[0] - a[0]); return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t), dark: a[3] + (b[3] - a[3]) * t }; };

// ---- nét vẽ cơ bản ----
const fs = (g, fill, lw = 2.5) => { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
const box = (g, x, y, w, h, r, fill, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(g, fill, lw); };
const ell = (g, x, y, a, b, fill, lw) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); fs(g, fill, lw); };
const poly = (g, p, fill, lw) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); fs(g, fill, lw); };
const line = (g, p, col = INK, lw = 2.5) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
const txt = (g, s, x, y, size, fill, font = 'Baloo 2', stroke, lw = 4) => { g.font = `700 ${size}px "${font}", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (stroke) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };

// ---- món ăn, vẽ trong ô ±22 ----
const FOOD = [
  g => { poly(g, [-13, -16, 13, -16, 9, 19, -9, 19], '#d9ecd9'); poly(g, [-11.5, -7, 11.5, -7, 8.5, 17, -8.5, 17], '#c98a2b', 0); g.save(); g.rotate(.3); box(g, -7, -6, 9, 9, 2, '#f3e2b8', 1.5); g.restore(); box(g, 0, 3, 8, 8, 2, '#eccf8f', 1.5); line(g, [4, -24, -2, 8], '#e4372b', 3); },
  g => { g.save(); g.rotate(-.35); ell(g, 0, 3, 23, 11, '#c9762b'); ell(g, 0, 0, 22, 8, '#6fae4a', 1.5); line(g, [-15, 0, -7, -3, 0, 1, 8, -3, 15, 0], '#e8472f', 3.5); g.beginPath(); g.ellipse(0, -2, 23, 11, 0, Math.PI, TAU); g.closePath(); fs(g, '#eda84c'); line(g, [-10, -10, -6, -5], '#b8651f', 2); line(g, [-1, -12, 3, -6], '#b8651f', 2); line(g, [9, -11, 12, -6], '#b8651f', 2); g.restore(); },
  g => { poly(g, [-13, -2, 13, -2, 10, 20, -10, 20], '#efe2cf'); poly(g, [-11, 7, 11, 7, 9.5, 18.5, -9.5, 18.5], '#4a2413', 0); poly(g, [-10.5, 13, 10.5, 13, 9.5, 18.5, -9.5, 18.5], '#f3dfb4', 0); box(g, -17, -6, 34, 5, 2, '#cfd6da'); box(g, -10, -20, 20, 14, 2, '#e6ebee'); box(g, -12, -24, 24, 5, 2, '#b9c2c8'); },
  g => { g.beginPath(); g.arc(0, 0, 21, 0, Math.PI); g.closePath(); fs(g, '#f8f4ea'); line(g, [-16, 7, 16, 7], '#2b72b8', 3); ell(g, 0, 0, 21, 8, '#e7b565'); line(g, [-13, 0, -6, -3, 0, 1, 7, -3, 13, 1], '#fff6dc', 3); ell(g, -5, 1, 5, 3, '#b7584a', 1.2); ell(g, 6, -1, 5, 3, '#a94b40', 1.2); ell(g, 0, -4, 2.5, 1.5, '#4d9b3c', 0); ell(g, 9, 3, 2.5, 1.5, '#4d9b3c', 0); line(g, [6, -2, 19, -21], '#a3672f', 3); line(g, [10, -1, 23, -18], '#a3672f', 3); },
  g => { poly(g, [-15, -10, 15, -10, 8, 14, -8, 14], '#fbe9ee'); poly(g, [-14, -8, 14, -8, 12, 0, -12, 0], '#fffaf0', 0); poly(g, [-12, 0, 12, 0, 10, 7, -10, 7], '#6fb04c', 0); poly(g, [-10, 7, 10, 7, 8, 13, -8, 13], '#8c2742', 0); box(g, -9, 14, 18, 6, 3, '#e7c6d0'); g.beginPath(); g.arc(0, -10, 13, Math.PI, TAU); g.closePath(); fs(g, '#ffffff'); ell(g, -4, -16, 3, 3, '#e4372b', 1.5); ell(g, 5, -14, 3, 3, '#f2b02c', 1.5); },
  g => { box(g, -23, 2, 46, 14, 6, '#5a4038'); for (let i = 0; i < 3; i++) { ell(g, -13 + i * 13, 0, 7, 5.5, '#8d4a26', 2); line(g, [-17 + i * 13, -1, -10 + i * 13, 1], '#4a2413', 1.8); } line(g, [-24, -4, 24, -4], '#b8862f', 3); ell(g, -10, 11, 3, 2, '#ff8a2b', 0); ell(g, 2, 12, 3, 2, '#ffb52b', 0); ell(g, 13, 11, 3, 2, '#ff8a2b', 0); },
  g => { box(g, 9, -7, 12, 18, 5, null, 5); box(g, -14, -12, 25, 32, 3, '#f2b02c'); for (let i = 0; i < 3; i++) line(g, [-7 + i * 7, -5, -7 + i * 7, 15], '#ffd873', 3); ell(g, -9, -13, 8, 6, '#fffdf3'); ell(g, 7, -13, 8, 6, '#fffdf3'); ell(g, -1, -16, 9, 7, '#fffdf3'); box(g, -12, -13, 21, 6, 2, '#fffdf3', 0); },
  g => { box(g, -12, 13, 24, 8, 2, '#48525c'); ell(g, 0, 12, 7, 3, '#4aa8ff', 0); g.beginPath(); g.moveTo(-20, -4); g.quadraticCurveTo(-18, 14, 0, 14); g.quadraticCurveTo(18, 14, 20, -4); g.closePath(); fs(g, '#c6ced4'); ell(g, 0, -4, 21, 8, '#d8371f'); ell(g, -8, -5, 5, 3, '#f7ead0', 1.3); ell(g, 5, -7, 5, 3, '#58a63f', 1.3); ell(g, 8, -2, 4, 2.5, '#f2b02c', 1.3); ell(g, -2, -1, 4, 2.5, '#f29a9a', 1.3); box(g, -26, -6, 6, 5, 2, '#48525c'); box(g, 20, -6, 6, 5, 2, '#48525c'); },
];
const food = (g, i, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; FOOD[i](g); g.restore(); };

// ---- người ---- (x, y) là chân; walk: pha bước, -1 = ngồi
function person(g, p, x, y, walk, face = 1, mood) {
  g.save(); g.translate(x, y); g.scale(face * .92, .92); g.lineCap = g.lineJoin = 'round';
  const sit = walk === -1, up = sit ? 14 : 24 + Math.abs(Math.sin(walk)) * 2.5, k = sit ? 0 : Math.sin(walk) * 8;
  if (sit) { line(g, [-3, -14, 11, -13, 12, 0], p.pants, 8); }
  else { line(g, [-4, -up, -4 + k, -1], p.pants, 8); line(g, [4, -up, 4 - k, -1], p.pants, 8); }
  if (p.dress) poly(g, [-9, -up - 24, 9, -up - 24, 13, -up + 6, -13, -up + 6], p.shirt); else box(g, -11, -up - 27, 22, 29, 8, p.shirt);
  if (p.vest) { box(g, -11, -up - 16, 22, 6, 0, '#ffe14d', 1.5); }
  if (p.apron) box(g, -8, -up - 16, 16, 18, 3, '#fff7e4', 2);
  const arm = p.arm || 0;
  line(g, [8, -up - 20, 13 + arm * 3, -up - 10 - arm * 12], p.shirt, 7); ell(g, 14 + arm * 4, -up - 8 - arm * 15, 4, 4, p.skin, 1.8);
  const hy = -up - 40;
  if (p.long) box(g, -15, hy - 9, 26, 28, 9, p.hair);
  ell(g, 0, hy, 14, 14.5, p.skin);
  g.beginPath(); g.arc(-1, hy - 2, 14.5, Math.PI * .95, TAU * .97); g.quadraticCurveTo(4, hy - 8, -13, hy - 1); g.closePath(); fs(g, p.hair, 2);
  ell(g, 4, hy + 1, 1.9, 2.5, INK, 0); ell(g, 10, hy + 1, 1.7, 2.5, INK, 0); ell(g, 1.5, hy + 6, 3, 1.8, 'rgba(232,90,80,.45)', 0);
  g.beginPath(); if (mood === 'sad') g.arc(7, hy + 10, 3.5, Math.PI * 1.15, Math.PI * 1.85); else g.arc(7, hy + 5, 3.8, .2, Math.PI * .85); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  if (p.hat === 'non') { poly(g, [-23, hy - 5, 0, hy - 25, 23, hy - 5], '#f1dca0'); line(g, [-14, hy - 11, 14, hy - 11], '#c9a75e', 1.5); line(g, [-8, hy - 17, 8, hy - 17], '#c9a75e', 1.5); }
  if (p.hat === 'cap') { g.beginPath(); g.arc(0, hy - 4, 15, Math.PI, TAU); g.closePath(); fs(g, p.hatC); box(g, 8, hy - 8, 15, 5, 2, p.hatC, 2); }
  if (p.hat === 'chef') { box(g, -10, hy - 24, 20, 14, 5, '#fff', 2); ell(g, 0, hy - 25, 13, 7, '#fff', 2); }
  if (p.umb) { line(g, [14, -up - 18, 14, hy - 34], INK, 3); g.beginPath(); g.arc(6, hy - 26, 32, Math.PI, TAU); g.closePath(); fs(g, p.umb); }
  g.restore();
}
const look = () => { const long = Math.random() < .5; return { shirt: pick(SHIRTS), pants: pick(PANTS), skin: pick(SKIN), hair: pick(['#2b1c1c', '#3f2a20', '#1e1a22', '#6b4226']), long, dress: long && Math.random() < .35, hat: pick([0, 0, 0, 'non', 'cap']), hatC: pick(SHIRTS), umbC: pick(SHIRTS) }; };
const COOKS = AWN.map((a, i) => ({ shirt: ['#7b4fa0', '#f2c14e', '#2f4858', '#e4572e', '#ffd1dc', '#5d8a3a', '#f7f3e8', '#7f1d2d'][i], pants: PANTS[i % 4], skin: SKIN[i % 3], hair: i === 0 ? '#c9c4c4' : '#2b1c1c', long: [1, 0, 0, 1, 1, 0, 0, 1][i], apron: true, hat: ['non', 'cap', 0, 'chef', 0, 'cap', 'cap', 'chef'][i], hatC: AWN[i] }));

// ---- cảnh nền theo thành phố ----
function landmark(g, city, dark) {
  const f = dark > .4 ? '#3a4275' : '#9cc4cf', d = dark > .4 ? '#303765' : '#86b3c1', b = GROUND - 215;
  g.save(); g.fillStyle = f;
  if (city === 0) { // Tháp Rùa
    g.beginPath(); g.ellipse(420, b + 60, 150, 26, 0, 0, TAU); g.fill(); g.fillStyle = d; for (const [w, y, h] of [[110, 0, 70], [84, -52, 54], [54, -92, 42]]) { g.fillRect(420 - w / 2, b + y, w, h); } poly(g, [382, b - 92, 420, b - 122, 458, b - 92], d, 0);
    g.fillStyle = f; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(388 + k * 32, b + 42, 9, Math.PI, TAU); g.rect(379 + k * 32, b + 42, 18, 28); g.fill(); }
    for (let k = 0; k < 7; k++) { ell(g, 900 + k * 60, b + 40, 60, 60 + k % 3 * 20, f, 0); }
  } else if (city === 1) { // cầu Trường Tiền
    g.strokeStyle = d; g.lineWidth = 9; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(200 + k * 190, b + 60, 92, Math.PI, TAU); g.stroke(); for (let j = -2; j < 3; j++) line(g, [200 + k * 190 + j * 32, b + 60, 200 + k * 190 + j * 32, b - 20 + j * j * 10], d, 4); } g.fillStyle = d; g.fillRect(90, b + 54, 1180, 14);
  } else if (city === 2) { // cầu Rồng
    g.strokeStyle = d; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(100, b + 40); for (let k = 0; k < 4; k++) g.quadraticCurveTo(200 + k * 200, b - 170, 300 + k * 200, b + 30); g.lineTo(960, b - 70); g.stroke(); ell(g, 985, b - 80, 42, 25, d, 0); poly(g, [960, b - 98, 930, b - 140, 985, b - 104], d, 0); poly(g, [1015, b - 92, 1060, b - 84, 1015, b - 68], d, 0); g.fillStyle = f; g.fillRect(0, b + 50, 1500, 14);
  } else if (city === 3) { // đồi thông
    for (let k = 0; k < 7; k++) ell(g, k * 230, b + 100, 210, 130 + k % 3 * 40, k % 2 ? f : d, 0); for (let k = 0; k < 24; k++) { const x = 30 + k * 62, y = b + 6 - (k * 37 % 5) * 12; poly(g, [x - 17, y + 40, x, y - 34, x + 17, y + 40], d, 0); }
  } else { // cao ốc
    for (let k = 0; k < 20; k++) { const h = 90 + k * 53 % 130; g.fillStyle = k % 2 ? f : d; g.fillRect(k * 72, b + 90 - h, 62, h + 40); } g.fillStyle = d; for (const [w, h] of [[84, 170], [64, 240], [44, 300], [22, 345]]) g.fillRect(520 - w / 2, b + 90 - h, w, h); g.fillRect(518, b - 295, 4, 45);
  }
  g.restore();
}

function floorRow(g, i, k, x, w, y, dark) { // một tầng lầu
  const wall = WALLS[i], h = 62; box(g, x, y - h, w, h, 0, k % 2 ? mix(wall, '#ffffff', .14) : wall); g.fillStyle = 'rgba(42,26,31,.10)'; g.fillRect(x + w - 16, y - h + 1, 15, h - 2);
  const lit = dark > .35, style = (i * 3 + k) % 4;
  for (let j = 0; j < 3; j++) {
    const wx = x + 24 + j * 70, glow = lit && (i + j * 2 + k) % 3; const wd = 42;
    box(g, wx, y - 52, wd, 38, style === 1 ? [18, 18, 0, 0] : 2, glow ? '#ffe08a' : lit ? '#2b2f52' : '#a9d5de');
    if (style !== 2) { box(g, wx - 9, y - 52, 11, 38, 1, '#2d7a63', 2); box(g, wx + wd - 2, y - 52, 11, 38, 1, '#2d7a63', 2); for (let q = 0; q < 4; q++) { line(g, [wx - 6, y - 45 + q * 8, wx - 1, y - 45 + q * 8], '#1c5443', 1.5); line(g, [wx + wd + 1, y - 45 + q * 8, wx + wd + 6, y - 45 + q * 8], '#1c5443', 1.5); } }
    else { line(g, [wx + wd / 2, y - 52, wx + wd / 2, y - 14], INK, 2); line(g, [wx, y - 34, wx + wd, y - 34], INK, 2); }
  }
  if (style === 0 || style === 3) { for (let q = 0; q < 19; q++) line(g, [x + 14 + q * 11.6, y - 17, x + 14 + q * 11.6, y - 2], '#33404a', 2); line(g, [x + 8, y - 17, x + w - 8, y - 17], '#33404a', 4); for (let q = 0; q < 2; q++) { const px = x + 52 + q * 128; ell(g, px - 6, y - 23, 7, 7, '#5fa04a', 1.5); ell(g, px + 6, y - 24, 8, 8, '#76b957', 1.5); ell(g, px, y - 29, 3, 3, '#e83e6b', 0); box(g, px - 8, y - 19, 16, 11, 2, '#c05a33', 1.8); } }
  if (style === 2) { const sw = still ? 0 : Math.sin(clock * 2 + i + k) * 2; line(g, [x + 14, y - 58, x + w - 14, y - 58], '#555', 1.5); ['#e4572e', '#f7f3e8', '#2e86ab'].forEach((q, n) => poly(g, [x + 78 + n * 24, y - 58, x + 96 + n * 24, y - 58, x + 95 + n * 24 + sw, y - 36, x + 79 + n * 24 + sw, y - 36], q, 1.6)); }
}

function lot(g, i, dark) {
  const s = G.STALLS[i], lv = S.lv[i], x = X0 + i * LOT, w = LOT - 12, open = lv > 0, y0 = GROUND - 122;
  const nf = open ? Math.min(4, 1 + G.milesPassed(lv)) : 1; // mỗi mốc thêm một tầng
  for (let k = 0; k < nf; k++) floorRow(g, i, k, x, w, y0 - k * 62, dark);
  const ry = y0 - nf * 62; // mái
  box(g, x - 5, ry - 10, w + 10, 12, 2, mix(WALLS[i], '#ffffff', .35));
  if (i % 3 === 0) poly(g, [x + 60, ry - 10, x + w / 2, ry - 40, x + w - 60, ry - 10], WALLS[i]); else if (i % 3 === 1) { box(g, x + 150, ry - 44, 46, 34, 8, '#c9d3d8'); line(g, [x + 156, ry - 10, x + 156, ry - 18], INK, 3); } else { line(g, [x + 50, ry - 10, x + 50, ry - 52], '#555', 3); line(g, [x + 32, ry - 48, x + 68, ry - 48], '#555', 2.5); line(g, [x + 38, ry - 38, x + 62, ry - 38], '#555', 2.5); }
  if (nf >= 4) { const f = still ? 0 : Math.sin(clock * 4 + i) * 4; line(g, [x + 200, ry - 10, x + 200, ry - 66], '#7a5a3a', 4); poly(g, [x + 201, ry - 66, x + 240, ry - 63 + f, x + 238, ry - 38 + f, x + 201, ry - 41], '#da251d', 2); txt(g, '★', x + 220, ry - 51 + f, 17, '#ffdf2b'); }
  box(g, x, y0, w, 122, 0, open ? mix(WALLS[i], '#5b3a2e', .25) : '#a89c93');
  if (!open) { // mặt bằng cho thuê
    box(g, x + 16, y0 + 24, w - 32, 98, 2, '#8d979c'); for (let q = 1; q < 9; q++) line(g, [x + 18, y0 + 24 + q * 11, x + w - 18, y0 + 24 + q * 11], '#717c82', 2);
    g.save(); g.translate(x + w / 2, y0 + 66); g.rotate(-.04); box(g, -72, -28, 144, 60, 4, '#fff8e3'); txt(g, 'MỞ QUÁN', 0, -13, 15, '#c22a1e'); txt(g, s.name, 0, 5, 19, INK, 'Lobster'); txt(g, G.fmt(G.bulk(S, i, 1)), 0, 22, 14, S.cash >= G.bulk(S, i, 1) ? '#1d7a4f' : '#7a5b50'); g.restore();
    if (S.cash >= G.bulk(S, i, 1)) arrow(g, x + w / 2, y0 + 20); return;
  }
  box(g, x + 14, y0 + 22, w - 28, 100, 2, dark > .35 ? '#7d4a27' : '#5e3a2c'); // lòng quán
  for (let q = 0; q < 2; q++) { line(g, [x + 24, y0 + 54 + q * 24, x + 74, y0 + 54 + q * 24], '#d09a5c', 4); for (let j = 0; j < 4; j++) box(g, x + 26 + j * 12, y0 + 42 + q * 24, 8, 11, 2, SHIRTS[(i + j + q) % 9], 1.4); }
  box(g, x + 178, y0 + 40, 34, 42, 2, '#ffe9b5', 2); line(g, [x + 183, y0 + 50, x + 207, y0 + 50], '#c22a1e', 3); for (let j = 0; j < 3; j++) line(g, [x + 183, y0 + 59 + j * 7, x + 204, y0 + 59 + j * 7], '#8a6a55', 2);
  const busy = S.staff[i] || S.busy[i], bob = busy && !still ? Math.sin(clock * 9 + i) * 2 : 0;
  person(g, { ...COOKS[i], arm: busy ? .5 + Math.sin(clock * 9 + i) * .5 : 0 }, x + 118, GROUND + 6 + bob, 0, 1);
  box(g, x + 40, GROUND - 34, 152, 46, 5, AWN[i]); box(g, x + 34, GROUND - 40, 164, 10, 3, '#f6e3bd'); for (let q = 0; q < 6; q++) line(g, [x + 56 + q * 24, GROUND - 26, x + 56 + q * 24, GROUND + 8], 'rgba(255,255,255,.28)', 5);
  const pu = pulse[i]; food(g, i, x + 74, GROUND - 58 - pu * 9, 1.12 + pu * .25); food(g, i, x + 168, GROUND - 54, .8);
  if (s.hot && busy && !still) for (let q = 0; q < 3; q++) { const a = (clock * .5 + q / 3) % 1; g.globalAlpha = (1 - a) * .5; ell(g, x + 74 + Math.sin(a * 6 + q) * 7, GROUND - 78 - a * 46, 5 + a * 8, 5 + a * 8, '#fff', 0); g.globalAlpha = 1; }
  // mái bạt
  const ay = y0 + 4, n = 9, cw = (w + 16) / n; for (let q = 0; q < n; q++) { const ax = x - 8 + q * cw; g.beginPath(); g.moveTo(x + 6 + q * (w - 12) / n, ay); g.lineTo(x + 6 + (q + 1) * (w - 12) / n, ay); g.lineTo(ax + cw, ay + 28); g.arc(ax + cw / 2, ay + 28, cw / 2, 0, Math.PI); g.closePath(); fs(g, q % 2 ? '#fff6e2' : AWN[i], 2.2); }
  // biển hiệu
  box(g, x + 38, ay - 38, w - 76, 40, 5, i % 2 ? '#fff3cf' : '#b8241c', 3); txt(g, s.name, x + w / 2, ay - 17, 27, i % 2 ? '#b8241c' : '#ffe27a', 'Lobster'); if (dark > .35) for (let q = 0; q < 9; q++) ell(g, x + 46 + q * (w - 92) / 8, ay - 37, 2.6, 2.6, (q + (clock * 3 | 0)) % 2 ? '#fff2a8' : '#ff9d3c', 0);
  const p = Math.min(1, S.prog[i]), fast = S.staff[i] && G.cycle(S, i) < .5; // thanh tiến độ
  box(g, x + 50, GROUND - 16, 132, 13, 6, '#3a2529', 2.4); if (p > 0 || fast) box(g, x + 52, GROUND - 14, Math.max(9, 128 * (fast ? 1 : p)), 9, 4.5, fast ? '#ffd23f' : '#7fd35a', 0);
  if (!S.staff[i] && !S.busy[i]) arrow(g, x + 74, GROUND - 92);
}
function arrow(g, x, y) { const b = still ? 0 : Math.abs(Math.sin(clock * 4)) * 9; poly(g, [x - 8, y - 30 - b, x + 8, y - 30 - b, x + 8, y - 16 - b, x + 17, y - 16 - b, x, y - b, x - 17, y - 16 - b, x - 8, y - 16 - b], '#ffd23f'); }

const seatXY = (i, n) => [X0 + i * LOT + 40 + (n >> 1) * 76 + (n % 2 ? 44 : 0), 502 + ((n >> 1) % 2) * 6];
const seatN = i => S.lv[i] ? S.lv[i] < 10 ? 2 : S.lv[i] < 25 ? 4 : 6 : 0;
function stool(g, x, y, col) { line(g, [x - 7, y - 11, x - 9, y], col, 4); line(g, [x + 7, y - 11, x + 9, y], col, 4); box(g, x - 11, y - 16, 22, 7, 3, col, 2); }
function table(g, i, n) { const [x, y] = seatXY(i, n * 2), t = x + 22; box(g, t - 3, y - 18, 6, 18, 1, '#2b72b8', 2); box(g, t - 14, y - 24, 28, 8, 3, '#3f8bd0', 2.2); food(g, i, t, y - 34, .42); }

function tree(g, x) { line(g, [x, GROUND + 26, x + 3, GROUND - 60, x - 4, GROUND - 210], '#6b4a35', 11); line(g, [x, GROUND - 150, x + 20, GROUND - 196], '#6b4a35', 6); const s = still ? 0 : Math.sin(clock + x) * 3; for (const [a, b, r] of [[-22, -214, 27], [22, -209, 26], [0, -236, 31]]) ell(g, x + a + s, GROUND + b, r, r * .84, '#4d9450'); for (const [a, b, r] of [[-20, -221, 15], [5, -246, 17], [25, -216, 12]]) ell(g, x + a + s, GROUND + b, r, r * .7, '#6cb35e', 0); box(g, x - 20, GROUND + 22, 40, 10, 3, '#c9b39a', 2); }
function pole(g, x) { box(g, x - 5, GROUND - 330, 10, 352, 1, '#a7a39a'); box(g, x - 40, GROUND - 306, 80, 7, 1, '#7f7a70', 2); box(g, x - 13, GROUND - 268, 26, 34, 3, '#8b949b', 2); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + 13, GROUND - 246 + k * 4, 15 + k * 3, 19, .3, 0, TAU); g.lineWidth = 1.7; g.strokeStyle = '#2a2328'; g.stroke(); } }

function bike(g, b) { // xe máy
  g.save(); g.translate(b.x, b.y); g.scale(b.d, 1); g.lineCap = g.lineJoin = 'round'; const j = still ? 0 : Math.sin(clock * 22 + b.x * .1);
  ell(g, 0, 2, 44, 5, 'rgba(20,10,20,.22)', 0); for (const wx of [-26, 27]) { ell(g, wx, -10, 12, 12, '#2c2c34'); ell(g, wx, -10, 5, 5, '#c9ced3', 1.5); }
  g.translate(0, j); g.beginPath(); g.moveTo(-36, -28); g.lineTo(-8, -30); g.lineTo(-2, -14); g.lineTo(12, -14); g.lineTo(20, -42); g.lineTo(27, -40); g.lineTo(24, -10); g.lineTo(-20, -9); g.closePath(); fs(g, b.col); box(g, -34, -34, 30, 8, 4, '#33282c', 2); line(g, [20, -44, 12, -49], INK, 4); ell(g, 27, -36, 4, 5, '#fff4b8', 2);
  if (b.box) box(g, -52, -66, 30, 32, 3, '#22a45a'); person(g, b.p, -10, -20, -1, 1); g.restore();
}
function truck(g, a) { g.save(); g.translate(a.x, a.y); g.lineJoin = 'round'; ell(g, 0, 2, 92, 7, 'rgba(20,10,20,.25)', 0); box(g, -86, -66, 112, 52, 4, '#2f6fb5'); box(g, -80, -84, 100, 20, 3, null, 3); box(g, 28, -74, 48, 60, [6, 16, 4, 4], '#3f86cf'); box(g, 44, -66, 26, 24, 4, '#cfe9f2'); txt(g, 'TRẬT TỰ PHỐ', -30, -40, 15, '#fff'); for (const w of [-56, 48]) { ell(g, w, -12, 15, 15, '#2c2c34'); ell(g, w, -12, 6, 6, '#c9ced3', 2); } const f = clock * 6 | 0; box(g, 42, -84, 14, 10, 3, f % 2 ? '#ff3b30' : '#8d2a24', 2); poly(g, [60, -82, 80, -92, 80, -72], '#e9e4d6', 2); g.restore(); }
function reviewer(g, a) { const w = a.x * .09; person(g, { shirt: '#ff4f8b', pants: '#20262e', skin: SKIN[0], hair: '#e9c46a', long: true, arm: 1 }, a.x, a.y, w, a.d); g.save(); g.translate(a.x + a.d * 27, a.y - 78); ell(g, 0, 0, 13, 13, null, 7); g.lineWidth = 4; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.stroke(); box(g, -5, -8, 10, 17, 2, '#222', 2); g.restore(); tag(g, a.x, a.y - 116, 'Reviewer! Chạm đi', '#ff4f8b'); }
function vendor(g, a) { const w = a.x * .08, s = still ? 0 : Math.sin(w * 2) * 3; person(g, { shirt: '#8a4b9b', pants: '#20262e', skin: SKIN[1], hair: '#2b1c1c', long: true, hat: 'non' }, a.x, a.y, w, a.d); line(g, [a.x - 46, a.y - 48 + s, a.x, a.y - 56, a.x + 46, a.y - 48 - s], '#a3672f', 5); for (const k of [-1, 1]) { const bx = a.x + k * 46, by = a.y - 14 - k * s; line(g, [bx, by - 34, bx - 16, by - 6], INK, 1.8); line(g, [bx, by - 34, bx + 16, by - 6], INK, 1.8); ell(g, bx - 6, by - 9, 7, 7, '#e4572e', 1.8); ell(g, bx + 6, by - 9, 7, 7, '#f2b02c', 1.8); g.beginPath(); g.arc(bx, by - 6, 19, 0, Math.PI); g.closePath(); fs(g, '#d8a758'); } tag(g, a.x, a.y - 112, 'Gánh quà! Chạm đi', '#1d7a4f'); }
function tag(g, x, y, s, col) { const b = still ? 0 : Math.sin(clock * 5) * 3; g.font = '700 16px "Baloo 2", system-ui'; const w = g.measureText(s).width + 22; box(g, x - w / 2, y - 14 + b, w, 27, 9, col); txt(g, s, x, y + 1 + b, 16, '#fff'); }

// ---- mô phỏng khách ----
const viewW = () => vw / sc, inView = (x, m = 80) => x > camX - m && x < camX + viewW() + m;
function addPed(anywhere) { const d = Math.random() < .5 ? 1 : -1, x = anywhere ? camX + Math.random() * viewW() : d > 0 ? camX - 40 : camX + viewW() + 40; peds.push({ ...look(), x, y: rand(522, 543), d, v: rand(34, 62), w: Math.random() * 6, st: 'walk', want: Math.random() < .62 }); }
function nearestStall(x) { let b = -1, bd = 1e9; for (let i = 0; i < 8; i++) if (S.lv[i]) { const q = Math.abs(X0 + i * LOT + 118 - x); if (q < bd) { bd = q; b = i; } } return b; }
function freeSeat(i) { const u = peds.filter(p => p.stall === i).map(p => p.seat); for (let n = 0; n < seatN(i); n++) if (!u.includes(n)) return n; return -1; }
function send(p, i, run) { p.stall = i; p.seat = freeSeat(i); p.st = 'go'; p.run = run; p.want = false; }
function movePeds(dt) {
  const rush = G.inRush(S), cap = Math.min(30, 6 + viewW() / 75) * (rush ? 1.7 : 1); spawn -= dt;
  if (spawn < 0 && peds.filter(p => p.st === 'walk').length < cap) { addPed(); spawn = rush ? .16 : .5; }
  for (const p of peds) {
    if (p.st === 'walk') {
      p.x += p.d * p.v * dt; p.w += dt * p.v * .16; if (!inView(p.x, 140)) p.dead = true;
      if (Math.random() < dt * (rush ? .5 : .05)) { const i = nearestStall(p.x); if (i >= 0 && Math.abs(X0 + i * LOT + 118 - p.x) < 130 && freeSeat(i) >= 0) send(p, i, rush); }
    } else if (p.st === 'go') {
      const [tx, ty] = p.seat >= 0 ? seatXY(p.stall, p.seat) : [X0 + p.stall * LOT + 100, 486], dx = tx - p.x, dy = ty - p.y, q = Math.hypot(dx, dy), v = (p.run ? 210 : 80) * dt;
      if (q <= v) { p.x = tx; p.y = ty; p.st = p.seat >= 0 ? 'sit' : 'buy'; p.t = p.seat >= 0 ? rand(4, 10) : .7; } else { p.d = dx > 0 ? 1 : -1; p.x += dx / q * v; p.y += dy / q * v; p.w += dt * (p.run ? 19 : 10); }
    } else if ((p.t -= dt) < 0) { p.st = 'walk'; p.stall = p.seat = -1; p.y = rand(522, 543); p.d = Math.random() < .5 ? 1 : -1; p.happy = 1; }
  }
  peds = peds.filter(p => !p.dead);
}
function float(x, y, s, col = '#fff', size = 24) { floats.push({ x, y, s, col, size, t: 0 }); if (floats.length > 40) floats.shift(); }
function burst(x, y, n, cols = ['#ffd23f', '#ffb000']) { if (still) return; for (let i = 0; i < n && bits.length < 240; i++) bits.push({ x, y, vx: rand(-170, 170), vy: rand(-330, -90), t: rand(.5, 1), c: pick(cols), r: rand(3, 6.5) }); }

function update(dt) {
  clock += dt; camX += (camTo - camX) * Math.min(1, dt * 12); shake = Math.max(0, shake - dt); cat = Math.max(0, cat - dt);
  movePeds(dt); for (let i = 0; i < 8; i++) pulse[i] = Math.max(0, pulse[i] - dt * 4);
  floats = floats.filter(f => (f.t += dt) < 1.2); bits = bits.filter(b => { b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; return (b.t -= dt) > 0; });
  bikeT -= dt; if (bikeT < 0 && bikes.length < 6) { const d = Math.random() < .5 ? 1 : -1; bikes.push({ x: d > 0 ? camX - 90 : camX + viewW() + 90, y: d > 0 ? 626 : 590, d, v: rand(120, 210), col: pick(SHIRTS), p: { ...look(), dress: false, hat: 'cap' }, box: Math.random() < .3 }); bikeT = rand(1.2, 3.4); }
  for (const b of bikes) b.x += b.d * b.v * dt; bikes = bikes.filter(b => inView(b.x, 200));
  for (const a of actors) { a.t -= dt; if (a.kind === 'truck') a.x += (camX + viewW() * .72 - a.x) * Math.min(1, dt * 1.4) * (a.t > 0 ? 1 : 0) + (a.t <= 0 ? 320 * dt : 0); else { a.x += a.d * 46 * dt; if (a.x < camX + 60) a.d = 1; if (a.x > camX + viewW() - 60) a.d = -1; } if (a.t <= 0 && a.kind !== 'truck') { a.dead = true; on.miss(a.kind); } if (a.kind === 'truck' && a.t <= 0 && !inView(a.x, 160)) a.dead = true; }
  actors = actors.filter(a => !a.dead);
  if (stools && (stools.t -= dt) <= 0) { const left = stools.a.length; stools = null; if (left) { shake = .4; on.patrol(false); } }
  if (S.weather === 'rain' && !still) { while (drops.length < 130) drops.push([Math.random(), Math.random(), rand(.9, 1.5)]); for (const d of drops) { d[1] += d[2] * dt * 1.5; if (d[1] > 1) { d[1] -= 1; d[0] = Math.random(); } } } else drops.length = 0;
}

function draw() {
  WALLS = CITY_WALLS[S.city % 5];
  const g = c, sky = skyAt(S.t % G.DAY / G.DAY), rain = S.weather === 'rain', sun = S.weather === 'sun', dark = sky.dark, vW = viewW();
  g.setTransform(dpr * sc, 0, 0, dpr * sc, 0, dpr * (vh - H * sc)); if (shake && !still) g.translate(rand(-5, 5), rand(-3, 3));
  const top = -(vh / sc - H); let gr = g.createLinearGradient(0, top, 0, GROUND); gr.addColorStop(0, rain ? mix2(sky.top, '#59657a', .55) : sky.top); gr.addColorStop(1, rain ? mix2(sky.low, '#8d9aa6', .5) : sky.low); g.fillStyle = gr; g.fillRect(-10, top - 10, vW + 20, H - top + 20);
  const day = S.t % G.DAY / G.DAY; if (dark > .4) { g.fillStyle = '#fff'; for (let k = 0; k < 40; k++) { g.globalAlpha = .4 + .5 * Math.abs(Math.sin(clock + k)); g.fillRect((k * 173 % 1000) / 1000 * vW, top + (k * 71 % 100) / 100 * (GROUND - top) * .55, 2.4, 2.4); } g.globalAlpha = 1; ell(g, vW * .8, top + 80, 27, 27, '#fff3c4', 0); }
  else if (!rain) { const sx = vW * (.12 + day * 1.4), r = sun ? 44 : 32; g.globalAlpha = .3; ell(g, sx, top + 84, r * (sun ? 2 : 1.5), r * (sun ? 2 : 1.5), '#ffe98a', 0); g.globalAlpha = 1; ell(g, sx, top + 84, r, r, '#ffd84a', 0); }
  for (let k = 0; k < 6; k++) { const cx = ((k * 260 + clock * (6 + k % 3 * 3)) % (vW + 300)) - 150, cy = top + 50 + k * 47 % 150; g.globalAlpha = dark > .4 ? .16 : .85; g.fillStyle = rain ? '#76828f' : '#fff'; g.beginPath(); g.ellipse(cx, cy, 46, 17, 0, 0, TAU); g.ellipse(cx - 18, cy - 12, 22, 17, 0, 0, TAU); g.ellipse(cx + 14, cy - 15, 26, 21, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  g.save(); g.translate(-camX * .3, 0); landmark(g, S.city % 5, dark); g.restore();
  g.save(); g.translate(-camX, 0);
  g.fillStyle = '#cdb79f'; g.fillRect(camX - 10, GROUND - 2, vW + 20, CURB - GROUND); g.strokeStyle = 'rgba(90,60,50,.17)'; g.lineWidth = 2; for (let y = GROUND + 28; y < CURB; y += 28) { g.beginPath(); g.moveTo(camX - 10, y); g.lineTo(camX + vW + 10, y); g.stroke(); } for (let x = Math.floor(camX / 46) * 46; x < camX + vW + 100; x += 46) { g.beginPath(); g.moveTo(x, GROUND); g.lineTo(x - 26, CURB); g.stroke(); }
  g.fillStyle = '#5d5a66'; g.fillRect(camX - 10, CURB, vW + 20, 120); g.fillStyle = '#efe6d6'; g.fillRect(camX - 10, CURB - 2, vW + 20, 9); g.fillStyle = '#cf3f32'; for (let x = Math.floor(camX / 80) * 80; x < camX + vW; x += 80) g.fillRect(x, CURB - 2, 40, 9); g.fillStyle = '#f0d886'; for (let x = Math.floor(camX / 90) * 90; x < camX + vW; x += 90) g.fillRect(x, 603, 46, 4);
  for (const ex of [-LOT + X0, W - X0]) if (inView(ex + 120, 200)) { box(g, ex, GROUND - 170, LOT - 12, 170, 0, '#d8b88a'); for (let q = 0; q < 3; q++) box(g, ex + 24 + q * 70, GROUND - 130, 42, 60, 2, '#8a6a55'); }
  for (let i = 0; i < 8; i++) if (inView(X0 + i * LOT + 120, 170)) lot(g, i, dark);
  for (let i = 0; i <= 8; i += 2) if (inView(X0 + i * LOT - 6, 360)) { const x = X0 + i * LOT - 6; if (i < 8) for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x - 34 + k * 16, GROUND - 304); g.quadraticCurveTo(x + LOT, GROUND - 262 + k * 9, x + LOT * 2 - 34 + k * 16, GROUND - 304); g.lineWidth = 2; g.strokeStyle = '#2a2328'; g.stroke(); } pole(g, x); }
  for (let i = 1; i < 8; i += 2) if (inView(X0 + i * LOT - 6)) tree(g, X0 + i * LOT - 6);
  const q = []; // sắp theo y
  for (let i = 0; i < 8; i++) if (inView(X0 + i * LOT + 120, 170)) for (let n = 0; n < seatN(i); n += 2) { const y = seatXY(i, n)[1]; q.push([y - .6, () => { stool(g, ...seatXY(i, n), '#e23b2e'); stool(g, ...seatXY(i, n + 1), '#e23b2e'); }], [y + .4, () => table(g, i, n / 2)]); }
  for (const p of peds) if (inView(p.x)) q.push([p.y, () => {
    p.umb = rain && p.st === 'walk' ? p.umbC : 0; if (p.st !== 'sit') ell(g, p.x, p.y + 1, 15, 4, 'rgba(30,15,20,.2)', 0);
    person(g, p, p.x, p.st === 'sit' ? p.y - 4 : p.y, p.st === 'sit' ? -1 : p.st === 'buy' ? 0 : p.w, p.st === 'sit' ? (p.seat % 2 ? -1 : 1) : p.d);
    if (p.st === 'walk' && p.want) { const b = still ? 0 : Math.sin(clock * 5 + p.w * .1) * 2.5, bx = p.x + 4, by = p.y - 98 + b; poly(g, [bx - 6, by + 15, bx + 6, by + 15, bx - 3, by + 26], '#fff'); ell(g, bx, by, 20, 18, '#fff'); if (p.f === undefined) p.f = Math.max(0, nearestStall(p.x)); food(g, p.f, bx, by, .56); }
    if (p.happy > 0) { p.happy -= .012; g.globalAlpha = Math.max(0, p.happy); txt(g, '♥', p.x, p.y - 92 - (1 - p.happy) * 18, 24, '#e8375a', 'Baloo 2', '#fff'); g.globalAlpha = 1; } }]);
  for (const a of actors) if (a.kind !== 'truck') q.push([a.y, () => (a.kind === 'reviewer' ? reviewer : vendor)(g, a)]);
  { const x = X0 + 3 * LOT - 46, y = 540; if (inView(x)) q.push([y, () => { const t = still ? 0 : Math.sin(clock * (cat ? 12 : 2)) * 6; line(g, [x - 16, y - 8, x - 28, y - 14 - t, x - 26, y - 24 - t], '#e8913a', 6); ell(g, x, y - 9, 19, 10, '#e8913a'); ell(g, x + 16, y - 18 - (cat ? 5 : 0), 10, 9, '#e8913a'); poly(g, [x + 8, y - 24, x + 9, y - 34, x + 16, y - 27], '#e8913a', 2); poly(g, [x + 18, y - 27, x + 25, y - 33, x + 25, y - 22], '#e8913a', 2); line(g, [x + 13, y - 18, x + 17, y - 18], INK, 2); line(g, [x + 20, y - 18, x + 24, y - 18], INK, 2); if (cat) txt(g, 'Meo~', x + 26, y - 50, 18, '#fff', 'Baloo 2', INK); }]); }
  q.sort((a, b) => a[0] - b[0]); for (const f of q) f[1]();
  for (const b of bikes.sort((a, b) => a.y - b.y)) bike(g, b); for (const a of actors) if (a.kind === 'truck') truck(g, a);
  if (stools) for (const s of stools.a) { const b = still ? 0 : Math.abs(Math.sin(clock * 7 + s.x)) * 7; ell(g, s.x, s.y, 26, 8, 'rgba(255,230,60,.75)', 2); g.save(); g.translate(s.x, s.y - b); g.scale(1.7, 1.7); stool(g, 0, 0, '#ff5a3c'); g.restore(); txt(g, '!', s.x, s.y - 48 - b, 30, '#ffdf2b', 'Baloo 2', INK, 6); }
  if (dark > .05) { // màn đêm rồi rọi đèn
    g.globalCompositeOperation = 'multiply'; g.fillStyle = mix('#ffffff', '#5a62a8', dark); g.fillRect(camX - 10, top - 10, vW + 20, H - top + 20); g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => { const e = g.createRadialGradient(x, y, 0, x, y, r); e.addColorStop(0, `rgba(255,190,90,${a * dark})`); e.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = e; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (let i = 0; i < 8; i++) if (S.lv[i] && inView(X0 + i * LOT + 120, 220)) { glow(X0 + i * LOT + 119, GROUND - 30, 175, .62); glow(X0 + i * LOT + 119, GROUND - 138, 95, .4); } for (const b of bikes) glow(b.x + b.d * 62, b.y - 30, 58, .5); if (dark > .4) glow(camX + vW * .8, top + 80, 80, .8); g.globalCompositeOperation = 'source-over'; }
  if (G.inRush(S)) for (let x = Math.floor(camX / 62) * 62; x < camX + vW + 62; x += 62) { const y = 178 + Math.sin(x) * 8 + (still ? 0 : Math.sin(clock * 3 + x) * 4); line(g, [x - 31, 152, x, y - 20], '#6b1d1d', 2); line(g, [x, y - 20, x + 31, 152], '#6b1d1d', 2); ell(g, x, y, 17, 20, '#ee3a2c'); box(g, x - 8, y - 23, 16, 6, 2, '#ffd23f', 2); box(g, x - 8, y + 17, 16, 6, 2, '#ffd23f', 2); line(g, [x, y + 23, x, y + 37], '#ffd23f', 3); }
  for (const b of bits) { g.globalAlpha = Math.min(1, b.t * 3); ell(g, b.x, b.y, b.r, b.r, b.c, 1.5); } g.globalAlpha = 1;
  for (const f of floats) { g.globalAlpha = Math.min(1, (1.2 - f.t) * 3); txt(g, f.s, f.x, f.y - f.t * 54, f.size * (f.t < .12 ? .6 + f.t * 4 : 1.08), f.col, 'Baloo 2', INK, 5); } g.globalAlpha = 1;
  g.restore();
  if (rain) { g.strokeStyle = 'rgba(214,232,250,.6)'; g.lineWidth = 2; g.beginPath(); for (const d of drops) { const x = d[0] * (vW + 60), y = top + d[1] * (H - top); g.moveTo(x, y); g.lineTo(x - 6, y + 20); } g.stroke(); }
  if (sun) { g.fillStyle = 'rgba(255,205,70,.13)'; g.fillRect(-10, top - 10, vW + 20, H - top + 20); }
}
function mix2(rgb, hex, t) { const a = rgb.match(/\d+/g).map(Number), b = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`; }

// ---- thao tác ----
const clampCam = x => Math.max(0, Math.min(Math.max(0, W - viewW()), x));
function doHail(p) { const i = nearestStall(p.x); send(p, i, true); on.hail(p.x, p.y - 80); }
function tap(px, py) {
  const x = px / sc + camX, y = (py - (vh - H * sc)) / sc, near = (a, dx, r) => Math.hypot(x - a.x, y - (a.y - dx)) < r;
  if (stools) { const s = stools.a.find(s => near(s, 18, 40)); if (s) { stools.a = stools.a.filter(o => o !== s); burst(s.x, s.y - 20, 8, ['#ff5a3c', '#ffd23f']); on.stool(stools.a.length); if (!stools.a.length) { stools = null; for (const a of actors) if (a.kind === 'truck') a.t = 0; on.patrol(true, x, y); } return; } }
  const a = actors.find(a => a.kind !== 'truck' && near(a, 55, 72)); if (a) { a.dead = true; burst(a.x, a.y - 60, 26, ['#ff4f8b', '#ffd23f', '#5bc0eb']); on.actor(a.kind, a.x, a.y); return; }
  const p = peds.filter(p => p.st === 'walk' && p.want && near(p, 58, 54)).sort((m, n) => Math.abs(m.x - x) - Math.abs(n.x - x))[0]; if (p) return doHail(p);
  if (Math.hypot(x - (X0 + 3 * LOT - 40), y - 525) < 32) { cat = 1.6; on.cat(); return; }
  const i = Math.floor((x - X0) / LOT); if (i >= 0 && i < 8 && y > -40 && y < 515) on.stall(i, X0 + i * LOT + 119, GROUND - 70);
}
function init(canvas, state, handlers) {
  cv = canvas; c = cv.getContext('2d'); S = state; on = handlers; const fit = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); vw = r.width; vh = r.height; cv.width = vw * dpr; cv.height = vh * dpr; sc = Math.max(vh / 760, Math.min(vh / H, vw / 560)); sc = Math.max(sc, vw / W); camTo = clampCam(camTo); };
  new ResizeObserver(fit).observe(cv); fit(); for (let i = 0; i < 9; i++) addPed(true);
  let dn = null; cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); dn = { x: e.clientX, cam: camTo, mv: 0, px: e.clientX - r.left, py: e.clientY - r.top }; cv.setPointerCapture?.(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!dn) return; const d = e.clientX - dn.x; dn.mv = Math.max(dn.mv, Math.abs(d)); if (dn.mv > 9) camTo = camX = clampCam(dn.cam - d / sc); });
  cv.addEventListener('pointerup', () => { if (dn && dn.mv <= 9) tap(dn.px, dn.py); dn = null; }); cv.addEventListener('pointercancel', () => dn = null);
  cv.addEventListener('wheel', e => { e.preventDefault(); camTo = clampCam(camTo + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / sc); }, { passive: false });
}
return { init, update, draw, food, tap, setState: s => { S = s; peds = []; actors = []; floats = []; bits = []; stools = null; camTo = 0; for (let i = 0; i < 9; i++) addPed(true); },
  sold(i, amt) { pulse[i] = 1; if (clock - lastFloat[i] > .75 && inView(X0 + i * LOT + 119, 0)) { lastFloat[i] = clock; float(X0 + i * LOT + 74, GROUND - 92, '+' + G.fmt(amt), '#ffe45c'); burst(X0 + i * LOT + 74, GROUND - 70, 3); return true; } },
  float, burst, focus(i) { camTo = clampCam(X0 + i * LOT + 119 - viewW() / 2); }, pan(d) { camTo = clampCam(camTo + d); },
  celebrate(i) { this.focus(i); burst(X0 + i * LOT + 119, GROUND - 170, 44, ['#ff4f8b', '#ffd23f', '#5bc0eb', '#7fd35a']); },
  spawnActor(kind) { const d = Math.random() < .5 ? 1 : -1; actors.push({ kind, x: d > 0 ? camX + 30 : camX + viewW() - 30, y: 538, d, t: 16 }); },
  startPatrol(sec) { actors.push({ kind: 'truck', x: camX - 100, y: 618, t: sec, d: 1 }); const a = [], v = viewW(), n = 8; for (let i = 0; i < n; i++) a.push({ x: camX + v * (.07 + .86 * (i + .5) / n) + rand(-8, 8), y: i % 2 ? 536 : 480 }); stools = { a, t: sec }; },
  hailNearest() { const m = camX + viewW() / 2, p = peds.filter(p => p.st === 'walk' && p.want && inView(p.x, 0)).sort((a, b) => Math.abs(a.x - m) - Math.abs(b.x - m))[0]; if (p) doHail(p); },
  get patrol() { return stools; }, get busyStreet() { return actors.length > 0 || !!stools; }, center: () => [camX + viewW() / 2, 300],
  debug: () => ({ camX, sc, vw, vh, H, peds, actors, stools }) };
})();
