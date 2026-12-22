// Many small balls, always in order: a calendar of days, or rows of moments. They glide from one to the other.
// A day is made of its moments, so when a day opens, its moments come out of it.
(function () {
  'use strict';
  function Field() { this.days = []; this.b = []; this.twins = []; this.mode = 'days'; this.awake = 0; this.alpha = 1; }
  // days: [{id, look, seed}]   moments: [{id, day, look, seed}]
  Field.prototype.fill = function (days, moments) {
    var mk = function (it) { return { id: it.id, day: it.day, look: it.look, seed: it.seed, x: 0, y: 0, r: 0, a: 0, tx: 0, ty: 0, tr: 0, ta: 0, vx: 0, vy: 0, wait: 0, roll: it.seed * 6 }; };
    this.days = days.map(mk); this.b = moments.map(mk); this.twins = []; this.awake = 30;
  };
  var set = function (b, x, y, r, a, wait, now) { b.tx = x; b.ty = y; b.tr = r; b.ta = a; b.wait = now ? 0 : wait || 0; if (now) { b.x = x; b.y = y; b.r = r; b.a = a; b.vx = b.vy = 0; } };
  // at: day id -> {x, y}. r = size of a day.
  Field.prototype.toDays = function (at, r, now) {
    var first = this.mode !== 'days'; this.mode = 'days'; this.twins = this.twins.filter(function (b) { return b.a > 0.05; }); this.b.concat(this.twins).forEach(function (b, i) { var c = at[b.day]; if (!c) { set(b, b.x, b.y, 1, 0, 0, now); return; } set(b, c.x, c.y, r * 0.42, 0, 0, now); b.late = 0.34 + (i % 9) * 0.02; });
    this.days.forEach(function (d) { var c = at[d.id]; if (c) { if (!d.r) { d.x = c.x; d.y = c.y; } if (first && !now) { d.x = c.x; d.y = c.y; d.r = r * 0.7; } set(d, c.x, c.y, r, 1, first ? 0.22 : 0, now); } }); this.awake = 60;
  };
  // rows: [{ids: [...]}] already sorted. Returns where each row starts and how many lines it takes.
  Field.prototype.toRows = function (rows, o, now) {
    var by = {}, out = [], y = o.top, n = 0, from = this.mode, self = this; this.mode = 'rows'; this.twins = this.twins.filter(function (b) { return b.a > 0.05; }); this.twins.forEach(function (b) { set(b, b.x, b.y, 2, 0, 0, now); });
    this.b.forEach(function (b) { by[b.id] = b; b.hit = false; });
    var d = o.d, per = Math.floor(o.width / d + 0.01);
    rows.forEach(function (g) {
      var lines = Math.max(1, Math.ceil(g.ids.length / per)); out.push({ y: y, lines: lines, d: d });
      g.ids.forEach(function (id, i) { var b = by[id]; if (!b) return; if (b.hit) { b = Object.assign({}, b); self.twins.push(b); } b.hit = true; set(b, o.left + d / 2 + (i % per) * d, y + o.label + d / 2 + Math.floor(i / per) * d, d * 0.36, 1, (from === 'days' ? 0.05 : 0) + 0.006 * n++, now); });
      y += o.label + lines * d + o.gap;
    });
    this.b.forEach(function (b) { if (!b.hit) { set(b, b.x, b.y, Math.max(b.r * 0.6, 2), 0, 0, now); } });
    this.days.forEach(function (b) { set(b, b.x, b.y, b.r * 0.8, 0, 0, now); }); this.awake = 60; return out;
  };
  Field.prototype.step = function (dt) {
    var busy = false, q = Math.min(dt, 0.034), self = this, k = 62, c = 2.08 * Math.sqrt(k);
    var go = function (b) {
      var fade = b.ta > b.a ? 9 : 7; if (b.ta === 0 && b.late > 0 && self.mode === 'days') { b.late -= q; } else b.a += (b.ta - b.a) * Math.min(1, q * fade);
      if (b.wait > 0) { b.wait -= q; busy = true; return; }
      var ox = b.x; for (var i = 0; i < 3; i++) { var h = q / 3; b.vx += ((b.tx - b.x) * k - b.vx * c) * h; b.vy += ((b.ty - b.y) * k - b.vy * c) * h; b.x += b.vx * h; b.y += b.vy * h; }
      b.r += (b.tr - b.r) * Math.min(1, q * 5.5); b.roll += (b.x - ox) / Math.max(b.r, 6);
      if (Math.abs(b.tx - b.x) + Math.abs(b.ty - b.y) > 0.2 || Math.abs(b.vx) + Math.abs(b.vy) > 2 || Math.abs(b.ta - b.a) > 0.01 || Math.abs(b.tr - b.r) > 0.1) busy = true;
    };
    this.days.forEach(go); this.b.forEach(go); this.twins.forEach(go);
    if (busy) this.awake = 8; else this.awake--; return this.awake > 0;
  };
  Field.prototype.at = function (x, y, slack) { var best = null, bd = 1e9; (this.mode === 'days' ? this.days : this.b.concat(this.twins)).forEach(function (b) { if (b.ta < 0.5) return; var d = Math.hypot(b.x - x, b.y - y) - b.r; if (d < (slack || 6) && d < bd) { bd = d; best = b; } }); return best; };
  Field.prototype.draw = function (P) {
    var al = this.alpha, self = this, list = this.b.concat(this.twins, this.days).filter(function (b) { return b.a * al > 0.012 && b.r > 0.5; });
    list.forEach(function (b) { P.backShade(b.x, b.y, b.r, b.look.mean, 0.62 * al * b.a); });
    var dim = this.pick != null;
    list.forEach(function (b) { P.ball({ x: b.x, y: b.y, r: b.r, look: b.look, seed: b.seed, roll: b.roll, alpha: b.a * al * (dim && b.id !== self.pick ? 0.42 : 1), still: true }, true); });
  };
  window.Field = Field;
})();
