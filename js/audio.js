// Âm thanh tổng hợp bằng WebAudio, không cần file.
const Snd = (() => {
  let ac, out, on = true, last = {};
  const boot = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createGain(); out.gain.value = .22; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return true; };
  function note(f, at = 0, len = .12, type = 'triangle', vol = .5, to) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .03);
  }
  const P = [523, 587, 659, 784, 880, 1047, 1175, 1319]; let step = 0;
  const FX = {
    coin: () => { note(1150, 0, .06, 'square', .1); note(1720, .05, .1, 'square', .1); },
    hail: () => { note(P[step = (step + 1) % 8], 0, .16, 'triangle', .6); note(P[step] * 2, .03, .1, 'sine', .25); },
    buy: () => { note(330, 0, .07, 'square', .16, 520); note(660, .06, .09, 'triangle', .4); },
    open: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .08, .24, 'triangle', .5)),
    mile: () => [659, 784, 988, 1319].forEach((f, i) => note(f, i * .07, .22, 'square', .16)),
    rush: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => note(f, i * .09, .26, 'sawtooth', .2)),
    siren: () => { for (let i = 0; i < 4; i++) note(i % 2 ? 620 : 880, i * .2, .2, 'square', .16); },
    pop: () => note(420, 0, .09, 'sine', .7, 900), bad: () => { note(220, 0, .3, 'sawtooth', .25, 110); },
    meow: () => { note(620, 0, .16, 'sawtooth', .16, 980); note(960, .15, .3, 'sawtooth', .14, 500); },
    no: () => note(180, 0, .08, 'square', .14),
  };
  return { play(k, gap = 0) { if (!on || !boot()) return; const n = performance.now(); if (n - (last[k] || -1e9) < gap) return; last[k] = n; FX[k](); }, set(v) { on = v; } };
})();
