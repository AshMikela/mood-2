// Colours. Every mood keeps its own three shades; two moods sit side by side and are never averaged.
// Colours are written in OKLCH: lightness, strength, hue.
(function () {
  'use strict';

  // p = unpleasant to pleasant, e = less to more energy (0 to 100). at = its side of the ball. room = hue and strength of its light.
  var MOODS = [
    { name: 'in between', p: 50, e: 50, at: 20, room: [310, 0.011], cols: [[0.66, 0.075, 305], [0.73, 0.070, 340], [0.60, 0.085, 280]] },
    { name: 'angry', p: 10, e: 88, at: 200, room: [22, 0.016], cols: [[0.55, 0.195, 28], [0.64, 0.175, 42], [0.44, 0.165, 14]] },
    { name: 'lots of energy', p: 48, e: 92, at: 45, room: [56, 0.020], cols: [[0.71, 0.160, 55], [0.79, 0.140, 74], [0.62, 0.165, 36]] },
    { name: 'happy', p: 86, e: 84, at: 250, room: [84, 0.019], cols: [[0.83, 0.135, 84], [0.74, 0.140, 62], [0.89, 0.095, 96]] },
    { name: 'good', p: 90, e: 46, at: 95, room: [44, 0.017], cols: [[0.77, 0.105, 50], [0.69, 0.115, 12], [0.84, 0.085, 74]] },
    { name: 'calm', p: 76, e: 18, at: 300, room: [196, 0.017], cols: [[0.60, 0.090, 195], [0.66, 0.095, 228], [0.75, 0.085, 172]] },
    { name: 'tired', p: 44, e: 8, at: 145, room: [254, 0.016], cols: [[0.48, 0.095, 257], [0.59, 0.080, 280], [0.50, 0.070, 228]] },
    { name: 'sad', p: 10, e: 26, at: 350, room: [282, 0.016], cols: [[0.38, 0.145, 280], [0.46, 0.150, 300], [0.34, 0.120, 264]] }
  ];
  var TAU = Math.PI * 2, RAD = Math.PI / 180;

  function lab(L, C, h) { return [L, C * Math.cos(h * RAD), C * Math.sin(h * RAD)]; }

  // How much of each mood there is at one place on the map. Adds up to 1 and never jumps.
  function weights(p, e) {
    var out = [], sum = 0, rest = 0, i;
    for (i = 0; i < MOODS.length; i++) {
      var dx = p - MOODS[i].p, dy = e - MOODS[i].e, d = Math.sqrt(dx * dx + dy * dy) * (i === 0 ? 1.8 : 1);
      out.push(1 / Math.pow(d + 3, 3)); sum += out[i];
    }
    for (i = 0; i < out.length; i++) { out[i] = Math.max(0, out[i] / sum - 0.06); rest += out[i]; }
    return out.map(function (w) { return w / rest; });
  }

  // What the painter needs for one ball. pts = one moment or many: [[p, e, tense], ...].
  // even = true spreads the moods evenly around the ball (for a whole day); otherwise each keeps its own side, so nothing jumps while you drag.
  function look(pts, even) {
    var W = MOODS.map(function () { return 0; }), tense = 0, energy = 0, i, k;
    pts.forEach(function (q) {
      weights(q[0], q[1]).forEach(function (w, j) { W[j] += w / pts.length; });
      tense += (q[2] || 0) / pts.length; energy += q[1] / 100 / pts.length;
    });
    var ms = W.map(function (w, j) { return { i: j, w: w }; }).sort(function (a, b) { return b.w - a.w; });
    var cut = Math.max(pts.length > 1 ? 0.06 : 0.03, ms[4] ? ms[4].w : 0);
    ms = ms.slice(0, 4).map(function (m) { return { i: m.i, w: Math.max(0, m.w - cut) }; }).filter(function (m) { return m.w > 0; });
    var s = ms.reduce(function (a, m) { return a + m.w; }, 0);
    ms.forEach(function (m) { m.w /= s; });
    if (!even) ms.sort(function (a, b) { return a.i - b.i; });
    var L = blank(), mean = [0, 0, 0], rooms = [], n = ms.length;
    ms.forEach(function (m, a) {
      var M = MOODS[m.i], warm = m.i === 1 || m.i === 2, big = Math.pow(m.w, 1.5);
      var ang = even ? (-2.2 + a * TAU / n) : M.at * RAD, tilt = 0.98 * (1 - big);
      var mx = Math.cos(ang) * Math.sin(tilt), my = Math.sin(ang) * Math.sin(tilt), mz = Math.cos(tilt), sp = 0.62 + 0.43 * big;
      L.M.set([mx, my, mz, Math.pow(m.w, 1.2)], a * 4);
      for (k = 0; k < 3; k++) {
        var c = M.cols[k], v = lab(c[0], c[1], c[2] - (warm ? 18 * tense : 0)), b = ang + k * TAU / 3;
        var x = mx + Math.cos(b) * sp, y = my + Math.sin(b) * sp, z = mz - 0.35 * big + 0.15 * (k - 1), l = Math.sqrt(x * x + y * y + z * z) || 1;
        L.C.set([v[0], v[1], v[2], 0], (a * 3 + k) * 4); L.D.set([x / l, y / l, z / l, 0], (a * 3 + k) * 4);
        for (var q = 0; q < 3; q++) mean[q] += m.w * v[q] * (k === 0 ? 0.6 : 0.2);
      }
      rooms.push({ h: M.room[0] - (warm ? 14 * tense : 0), c: M.room[1], w: m.w });
    });
    L.n = n; L.mean = mean; L.tense = tense; L.energy = energy; L.rooms = rooms; L.top = MOODS[ms.slice().sort(function (a, b) { return b.w - a.w; })[0].i].name;
    return L;
  }
  function blank() { return { C: new Float32Array(48), D: new Float32Array(48), M: new Float32Array(16), n: 1, mean: [0.9, 0, 0], tense: 0, energy: 0.5, rooms: [], pearl: 0 }; }

  // A moment that has no feeling yet, or something you did without naming one: mother-of-pearl.
  function pearl() {
    var L = blank(), cols = [[0.885, 0.010, 320], [0.845, 0.018, 252], [0.905, 0.014, 70]];
    L.M.set([0, 0, 1, 1]);
    cols.forEach(function (c, k) {
      var v = lab(c[0], c[1], c[2]), b = -2.2 + k * TAU / 3, x = Math.cos(b), y = Math.sin(b), l = Math.sqrt(x * x + y * y + 0.3);
      L.C.set([v[0], v[1], v[2], 0], k * 4); L.D.set([x / l, y / l, 0.55 / l, 0], k * 4);
    });
    L.mean = lab(0.74, 0.012, 290); L.rooms = [{ h: 285, c: 0.007, w: 1 }]; L.pearl = 1; L.energy = 0.4; L.top = 'pearl';
    return L;
  }

  // ---------- What the screens take on ----------
  // The feeling colours the screens a little: the wall and the floor, the buttons, the words. The full colour stays in the ball and in the light around it.
  // Two feelings next to each other give one shade, and of two opposite ones the stronger counts. Only right in the middle between them the room stays plain, so it never turns muddy.
  function shade(L) {
    var A = [0, 0], C = 0, W = 0; L.rooms.forEach(function (m) { var w = m.w * m.w * m.w; W += w; C += w * m.c; A[0] += w * m.c * Math.cos(m.h * RAD); A[1] += w * m.c * Math.sin(m.h * RAD); });
    var same = Math.max(0, Math.min(1, (Math.sqrt(A[0] * A[0] + A[1] * A[1]) / C - 0.2) / 0.5)); return { h: (Math.atan2(A[1], A[0]) / RAD + 360) % 360, c: C / W * same * same * (3 - 2 * same) };
  }
  // Yellow gets green when it's dark. Its dark shades are brown.
  function deep(h) { return h > 58 && h < 130 ? 58 + (h - 58) * 0.2 : h; }
  // Two feelings far apart meet by way of rose, violet and blue and get a little paler there, the same as inside the balls. So they never meet in grey or in green.
  function turn(h) { h = (h % 360 + 360) % 360; return h > 130 ? h - 360 : h; }
  function between(a, b, k) {
    var x = (1 - k) * a.c + 1e-6, y = k * b.c + 1e-6, far = Math.max(0, Math.min(1, (Math.abs(turn(a.h) - turn(b.h)) - 74) / 52));
    return { h: (turn(a.h) * x + turn(b.h) * y) / (x + y), c: (a.c + (b.c - a.c) * k) * (1 - 1.2 * far * k * (1 - k)) };
  }
  // The wall and the floor. A day with several feelings runs from top to bottom: look.sky = [{ at: 0 to 1, look }, ...], the first feeling at the top, the latest at the bottom.
  // tops, walls and floors hold the colours at nine heights. With one feeling all nine are the same.
  var N = 9;
  function room(L, dark) {
    var one = L.tone || L, R = plain(shade(one), dark, 0), y, i, s = L.sky && L.sky.map(function (p) { return { at: p.at, q: shade(p.look) }; }); R.tops = []; R.walls = []; R.floors = []; R.many = 0;
    if (s) s.forEach(function (a) { s.forEach(function (b) { var p = lab(0, a.q.c, a.q.h), q = lab(0, b.q.c, b.q.h); R.many = Math.max(R.many, Math.min(1, Math.hypot(p[1] - q[1], p[2] - q[2]) / 0.016)); }); });
    for (y = 0; y < N; y++) {
      var r = R; if (s) { var v = y / (N - 1); for (i = 1; i < s.length - 1 && s[i].at < v; i++); var a = s[i - 1], b = s[i], k = Math.max(0, Math.min(1, (v - a.at) / Math.max(b.at - a.at, 1e-6))); r = plain(between(a.q, b.q, k * k * (3 - 2 * k)), dark, R.many); }
      R.tops.push(r.top); R.walls.push(r.wall); R.floors.push(r.floor);
    }
    if (s) { R.top = R.tops[0]; R.wall = R.walls[(N - 1) / 2]; R.floor = R.floors[N - 1]; } return R;
  }
  // many = 1: the colour is as strong at the top as at the bottom, because up there it's a feeling of its own.
  function plain(q, dark, many) {
    var h = q.h, c = q.c, own = Math.min(1, c / 0.012), felt = Math.max(0, Math.min(1, (c - 0.007) / 0.008));
    var way = function (h) { var a = lab(1, 1, 300), b = lab(1, 1, h); return [a[1] * (1 - own) + b[1] * own, a[2] * (1 - own) + b[2] * own]; }, R = { felt: felt, ink: way(deep(h)), hue: way(h) };
    if (dark) {
      var D = c * (1.05 + 1.55 * felt), mx = function (l, k) { var b = lab(1, 0.012, 300), f = lab(1, D, deep(h)); return [l, b[1] * (1 - k) + f[1] * k, b[2] * (1 - k) + f[2] * k]; };
      R.top = mx(0.175 + 0.017 * many, 0.5 + 0.42 * many); R.wall = mx(0.205 + 0.007 * many, 0.6 + 0.36 * many); R.floor = mx(0.240, 0.7 + 0.16 * many); return R;
    }
    var sun = Math.max(0, Math.cos((h - 88) * RAD)) * Math.min(1, c / 0.014), base = lab(1, 0.0085, 296), rose = Math.max(0, Math.cos((h - 8) * RAD)), E = c * (1 + (0.78 - 0.16 * rose) * felt); // pink looks stronger than it is, so it gets a little less
    var li = function (l, k) { var f = lab(1, E, h), q = (0.45 + 0.55 * k) * (1 - own); return [l, base[1] * q + f[1] * k, base[2] * q + f[2] * k]; };
    R.top = li(0.966 - 0.008 * many + 0.006 * sun, 0.45 + 0.38 * many); R.wall = li(0.944 + 0.016 * sun, Math.min(1, 0.72 + 0.1 * sun + 0.18 * many)); R.floor = li(0.893 + 0.034 * sun, 1 + 0.12 * sun); return R;
  }
  // Words, buttons and sheets: shades of the same colour, always equally light or dark, so they stay easy to read in every room.
  function ui(L, dark) {
    var R = room(L, dark), k = R.felt, d = function (l, c) { return [l, R.ink[0] * c, R.ink[1] * c]; }, s = function (l, c) { return [l, R.hue[0] * c, R.hue[1] * c]; };
    return dark
      ? { room: R, ink: s(0.955, 0.010 + 0.004 * k), soft: s(0.755, 0.020 + 0.014 * k), press: s(0.945 - 0.020 * k, 0.014 + 0.028 * k), onPress: d(0.215, 0.022 + 0.020 * k), sheet: d(0.245, 0.017 + 0.008 * k), onSheet: d(0.300, 0.020 + 0.014 * k), chip: s(1 - 0.03 * k, 0.045 * k), piece: s(1 - 0.02 * k, 0.03 * k) }
      : { room: R, ink: d(0.245, 0.030 + 0.012 * k), soft: d(0.470, 0.030 + 0.022 * k), press: d(0.265 + 0.045 * k, 0.042 + 0.045 * k), onPress: s(0.990, 0.003 + 0.005 * k), sheet: s(0.987, 0.003 + 0.003 * k), onSheet: s(0.948, 0.005 + 0.014 * k), chip: s(1 - 0.008 * k, 0.010 * k), piece: s(1 - 0.003 * k, 0.004 * k) };
  }
  // The plus is a flat disc in the colours of a ball. They sit closer together in lightness than in the ball itself, so the sign stands out on all of them: a light one on deep colours, a dark one on light ones.
  function disc(L) {
    var D = Object.assign({}, L, { C: new Float32Array(L.C), M: new Float32Array(L.M), key: (L.key || 'x') + '-disc', light: L.mean[0] < 0.62 }), i, j, l, m = L.mean[0];
    for (i = 0; i < L.n * 3; i++) { j = i * 4; l = m + (D.C[j] - m) * 0.8; D.C[j] = D.light ? Math.min(l, 0.575) : Math.max(l, 0.64); D.C[j + 1] *= 0.95; D.C[j + 2] *= 0.95; }
    for (i = 0; i < L.n; i++) for (j = 0; j < 3; j++) D.M[i * 4 + j] *= 0.7;
    return D;
  }

  // OKLab to sRGB, 0 to 255. Too strong a colour is softened until the screen can show it, never shifted.
  function toRgb(c) {
    var conv = function (L, a, b) {
      var l = L + 0.3963377774 * a + 0.2158037573 * b, m = L - 0.1055613458 * a - 0.0638541728 * b, s = L - 0.0894841775 * a - 1.2914855480 * b;
      l = l * l * l; m = m * m * m; s = s * s * s;
      return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
    };
    var ok = function (v) { return v.every(function (x) { return x >= -0.001 && x <= 1.001; }); }, v = conv(c[0], c[1], c[2]);
    if (!ok(v)) {
      var lo = 0, hi = 1;
      for (var n = 0; n < 16; n++) { var t = (lo + hi) / 2; if (ok(conv(c[0], c[1] * t, c[2] * t))) lo = t; else hi = t; }
      v = conv(c[0], c[1] * lo, c[2] * lo);
    }
    return v.map(function (x) { x = Math.max(0, Math.min(1, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); });
  }
  function css(c, a) { return 'rgb(' + toRgb(c).join(' ') + (a == null ? '' : ' / ' + a) + ')'; }

  window.Look = { MOODS: MOODS, weights: weights, look: look, pearl: pearl, room: room, ui: ui, disc: disc, lab: lab, toRgb: toRgb, css: css };
})();
