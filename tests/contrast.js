// Is every text easy to read in every room? Run: node tests/contrast.js
// WCAG asks for 4.5 to 1 (3 to 1 for large text and marks).
globalThis.window = globalThis; require('../src/js/look.js'); const L = Look;
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, over = (top, a, bot) => top.map((v, i) => v * a + bot[i] * (1 - a)), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const worst = {}; const note = (k, v, where) => { if (!worst[k] || v < worst[k][0]) worst[k] = [v, where]; };
for (const dark of [false, true]) for (let p = 0; p <= 100; p += 4) for (let e = 0; e <= 100; e += 4) for (const t of [0, 1]) {
  const l = L.look([[p, e, t]]), R = L.room(l, dark), set = (li, c) => L.toRgb([li, R.ink[0] * c, R.ink[1] * c]);
  const ink = dark ? set(0.955, 0.010) : set(0.245, 0.030), soft = dark ? set(0.755, 0.020) : set(0.470, 0.030), press = dark ? set(0.945, 0.014) : set(0.265, 0.042), onp = dark ? set(0.215, 0.022) : set(0.99, 0.003);
  const m = l.mean, c = Math.hypot(m[1], m[2]) || 0.001, k = Math.min(1.6, Math.max(1, 0.09 / c)), tint = L.toRgb([dark ? 0.72 : 0.57, m[1] * k, m[2] * k]), w = (dark ? 'dark ' : 'light ') + p + '/' + e;
  const chip = b => over([255, 255, 255], dark ? 0.09 : 0.62, b), D = dark ? 'dark: ' : 'light: ', sheet = hex(dark ? '#211e27' : '#fbfafc'), onsheet = hex(dark ? '#2f2b37' : '#efedf1');
  for (const n of ['top', 'wall', 'floor']) { const b = L.toRgb(R[n]); note(D + 'text on the room', cr(ink, b), w + ' ' + n); note(D + 'quiet text on the room', cr(soft, b), w + ' ' + n); note(D + 'text on a chip', cr(ink, chip(b)), w + ' ' + n); note(D + 'quiet text on a chip', cr(soft, chip(b)), w + ' ' + n); note(D + 'underline on the room', cr(tint, b), w + ' ' + n); note(D + 'dark button on the room', cr(press, b), w + ' ' + n); }
  note(D + 'text on the main button', cr(onp, press), w); note(D + 'text on the sheet', cr(ink, sheet), w); note(D + 'quiet text on the sheet', cr(soft, sheet), w); note(D + 'text on a sheet chip', cr(ink, onsheet), w); note(D + 'quiet text on a sheet chip', cr(soft, onsheet), w); note(D + 'underline on the sheet', cr(tint, sheet), w);
}
Object.keys(worst).forEach(k => console.log(worst[k][0].toFixed(2).padStart(6), k, '(worst at ' + worst[k][1] + ')'));
