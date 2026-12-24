// Is every text easy to read in every room? Run: node tests/contrast.js
// WCAG asks for 4.5 to 1 (3 to 1 for large text and marks).
globalThis.window = globalThis; require('../src/js/look.js'); const L = Look;
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, over = (top, a, bot) => top.map((v, i) => v * a + bot[i] * (1 - a)), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const worst = {}; const note = (k, v, where) => { if (!worst[k] || v < worst[k][0]) worst[k] = [v, where]; };
const check = (l, w) => { for (const dark of [false, true]) {
  const U = L.ui(l.tone || l, dark), R = L.room(l, dark), D = dark ? 'dark: ' : 'light: ', at = (dark ? 'dark ' : 'light ') + w, c = {}; for (const k of ['ink', 'soft', 'press', 'onPress', 'sheet', 'onSheet', 'chip', 'piece']) c[k] = L.toRgb(U[k]);
  const m = (l.tone || l).mean, s = Math.hypot(m[1], m[2]) || 0.001, k = Math.min(1.6, Math.max(1, 0.09 / s)), tint = l.pearl ? c.soft : L.toRgb([dark ? 0.72 : 0.57, m[1] * k, m[2] * k]);
  for (const n of ['tops', 'walls', 'floors']) for (let y = 0; y < R[n].length; y += l.sky ? 1 : 99) {
    const b = L.toRgb(R[n][y]), chip = over(c.chip, dark ? 0.09 : 0.62, b), bar = over(c.chip, dark ? 0.07 : 0.46, b), on = over(c.piece, dark ? 0.17 : 1, bar), p = at + ' ' + n, groove = over(dark ? [0, 0, 0] : c.ink, dark ? 0.3 : 0.09, b);
    note(D + 'text on the room', cr(c.ink, b), p); note(D + 'quiet text on the room', cr(c.soft, b), p); note(D + 'text on a chip', cr(c.ink, chip), p); note(D + 'quiet text on a chip', cr(c.soft, chip), p); note(D + 'quiet text on the bar', cr(c.soft, bar), p); note(D + 'text on the piece in the bar', cr(c.ink, on), p); note(D + 'quiet text in the switch', cr(L.toRgb(U.soft.map((v, i) => v * 0.6 + U.ink[i] * 0.4)), groove), p); note(D + 'text on the lit part of the switch', cr(c.ink, over(c.piece, dark ? 0.17 : 1, groove)), p);
    note(D + 'underline on the room', cr(tint, b), p); note(D + 'dark button on the room', cr(c.press, b), p);
  }
  note(D + 'text on the main button', cr(c.onPress, c.press), at); note(D + 'text on the sheet', cr(c.ink, c.sheet), at); note(D + 'quiet text on the sheet', cr(c.soft, c.sheet), at); note(D + 'text on a sheet chip', cr(c.ink, c.onSheet), at); note(D + 'quiet text on a sheet chip', cr(c.soft, c.onSheet), at); note(D + 'underline on the sheet', cr(tint, c.sheet), at);
  } };
// The sign on the plus, on every shade its disc has.
const sign = (l, w) => { const F = L.disc(l), s = F.light ? [255, 255, 255] : hex('#221d2c'); for (let i = 0; i < l.n * 3; i++) note('the sign on the plus', cr(s, L.toRgb([F.C[i * 4], F.C[i * 4 + 1], F.C[i * 4 + 2]])), w); };
for (let p = 0; p <= 100; p += 4) for (let e = 0; e <= 100; e += 4) for (const t of [0, 1]) { const l = L.look([[p, e, t]]), w = p + '/' + e + (t ? ' tense' : ''); check(l, w); sign(l, w); }
check(L.pearl(), 'no feeling');
// Days with several feelings: every pair, and every pair with a third in between. The words have the colour of the latest feeling, and scroll over the colours of all of them.
const FEEL = []; for (let p = 5; p <= 95; p += 15) for (let e = 5; e <= 95; e += 15) FEEL.push([L.look([[p, e, 0]]), p + '/' + e]);
let days = 0; FEEL.forEach(a => FEEL.forEach(b => { if (a === b) return; [null, FEEL[(days * 7 + 3) % FEEL.length]].forEach(c => { const sky = c ? [[0, a], [0.2, a], [0.5, c], [0.8, b], [1, b]] : [[0, a], [0.25, a], [0.75, b], [1, b]]; days++; check({ tone: b[0], sky: sky.map(x => ({ at: x[0], look: x[1][0] })) }, sky.map(x => x[1][1]).join(' > ')); }); }));
console.log(days + ' days with several feelings');
let bad = 0; Object.keys(worst).forEach(k => { const need = /underline|dark button|sign/.test(k) ? 3 : 4.5; if (worst[k][0] < need) bad++; console.log(worst[k][0].toFixed(2).padStart(6), k, '(worst at ' + worst[k][1] + ')' + (worst[k][0] < need ? '  TOO WEAK, needs ' + need : '')); });
process.exitCode = bad ? 1 : 0;
