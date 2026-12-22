// The stage: one canvas behind everything. It owns the room, the balls and how they move.
(function () {
  'use strict';
  var L = window.Look, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

  // A spring: follows its target and settles. k = how eager, c = how calm.
  function Spring(v, k, c) { this.v = v; this.t = v; this.s = 0; this.k = k || 90; this.c = c || 19.5; }
  // Without c it settles without overshooting: things here have weight, they don't bounce.
  Spring.prototype.to = function (t, k, c) { this.t = t; if (k) { this.k = k; this.c = c || 2.06 * Math.sqrt(k); } return this; };
  Spring.prototype.set = function (v) { this.v = this.t = v; this.s = 0; return this; };
  Spring.prototype.step = function (dt) { var n = Math.ceil(dt / 0.008), h = dt / n; for (var i = 0; i < n; i++) { this.s += ((this.t - this.v) * this.k - this.s * this.c) * h; this.v += this.s * h; } };
  Spring.prototype.busy = function (e) { return Math.abs(this.t - this.v) > (e || 0.3) || Math.abs(this.s) > (e || 0.3) * 6; };

  function Ball(look, seed) {
    this.x = new Spring(0); this.y = new Spring(0); this.r = new Spring(0); this.a = new Spring(0, 120, 22); this.f = new Spring(0, 80); // f = the floor this ball stands on
    this.sq = new Spring(0, 160, 26); this.dir = [0, 1]; this.look = look; this.next = null; this.mix = 0; this.seed = seed || 1.7; this.lean = [0, 0]; this.drop = null; this.shade = 1; this.breathe = 1;
  }
  Ball.prototype.place = function (x, y, r, a) { this.x.set(x); this.y.set(y); this.r.set(r); this.a.set(a == null ? 1 : a); return this; };
  Ball.prototype.go = function (x, y, r, a, k, c) { this.x.to(x, k || 80, c); this.y.to(y, k || 80, c); this.r.to(r, k || 80, c); if (a != null) this.a.to(a); return this; };
  // Change colours over time instead of switching.
  Ball.prototype.become = function (look, secs) { if (this.mix > 0.5 && this.next) { this.look = this.next; } this.next = look; this.mix = 0.0001; this.rate = 1 / (secs || 0.8); return this; };
  Ball.prototype.step = function (dt, still) {
    var all = [this.x, this.y, this.r, this.a, this.f]; if (still) all.forEach(function (q) { q.set(q.t); }); else all.forEach(function (q) { q.step(dt); });
    var vx = this.x.s, vy = this.y.s, sp = Math.sqrt(vx * vx + vy * vy);
    if (sp > 60) { this.dir = [vx / sp, vy / sp]; this.sq.to(clamp(sp / 24000, 0, 0.03)); } else this.sq.to(0);
    if (still) this.sq.set(0); else this.sq.step(dt);
    if (this.next && this.mix > 0) { this.mix += dt * this.rate; if (this.mix >= 1) { this.look = this.next; this.next = null; this.mix = 0; } }
  };
  Ball.prototype.busy = function () { return this.x.busy() || this.y.busy() || this.r.busy() || this.a.busy(0.01) || this.f.busy() || Math.abs(this.sq.v) > 0.004 || this.mix > 0; };

  function Stage(canvas) {
    var self = this; this.P = new window.Painter(canvas);
    if (!this.P.ok || /[?&]flat/.test(location.search)) { if (this.P.gl) { var c = canvas.cloneNode(false); canvas.replaceWith(c); canvas = c; } this.P = new window.FlatPainter(canvas); }
    this.ok = this.P.ok; this.t = 0;
    // A phone may take the graphics card away while the app is in the background, and give it back later.
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.ok = false; });
    canvas.addEventListener('webglcontextrestored', function () { try { self.P.init(); self.ok = true; self.size(); self.wake(); } catch (x) { /* stays as it was */ } });
    this.last = 0; this.dark = new Spring(0, 60, 16); this.floor = new Spring(500, 120, 22);
    this.day = new Ball(L.pearl(), 1.7); this.now = new Ball(L.pearl(), 2.6); this.loose = []; this.field = new window.Field(); this.fieldOn = false; this.fa = new Spring(0, 90, 19);
    this.roomLook = L.pearl(); this.cur = null; this.still = false; this.join = null; this.need = 60; this.pointer = null;
  }
  Stage.prototype.size = function () {
    var w = window.innerWidth, h = window.innerHeight, d = Math.min(window.devicePixelRatio || 1, this.maxDpr || 2.5);
    this.w = w; this.h = h; if (this.ok) this.P.size(w, h, d); this.wake();
  };
  Stage.prototype.wake = function (n) { this.need = Math.max(this.need, n || 40); if (!this.on) { this.on = true; this.last = 0; requestAnimationFrame(this.frame.bind(this)); } };
  Stage.prototype.setRoom = function (look, now) { this.roomLook = look.tone || look; this.goal = null; if (now) this.cur = null; this.wake(); };
  Stage.prototype.setDark = function (d, now) { this.dark.to(d ? 1 : 0); if (now) this.dark.set(d ? 1 : 0); this.goal = null; this.wake(); };
  // The room eases from one light to the next.
  Stage.prototype.roomStep = function (dt) {
    var self = this;
    if (!this.goal) {
      var mk = function (d) { var r = L.room(self.roomLook, d); while (r.lights.length < 4) r.lights.push({ lab: r.wall, w: 0, at: [[0.06, 0.10], [0.98, 0.36], [0.05, 0.80], [0.95, 0.98]][r.lights.length] }); return r; };
      this.goal = [mk(0), mk(1)];
    }
    var d = this.dark.v, mixV = function (a, b) { return a.map(function (x, i) { return x + (b[i] - x) * d; }); }, A = this.goal[0], B = this.goal[1];
    var g = { top: mixV(A.top, B.top), wall: mixV(A.wall, B.wall), floor: mixV(A.floor, B.floor), lights: A.lights.map(function (l, i) { return { lab: mixV(l.lab, B.lights[i].lab), w: l.w, at: l.at }; }) };
    if (!this.cur) { this.cur = g; return false; }
    var k = 1 - Math.exp(-dt * 5.5), off = 0, ez = function (a, b) { for (var i = 0; i < 3; i++) { off = Math.max(off, Math.abs(b[i] - a[i])); a[i] += (b[i] - a[i]) * k; } };
    ez(this.cur.top, g.top); ez(this.cur.wall, g.wall); ez(this.cur.floor, g.floor);
    this.cur.lights.forEach(function (l, i) { ez(l.lab, g.lights[i].lab); off = Math.max(off, Math.abs(g.lights[i].w - l.w) * 0.2); l.w += (g.lights[i].w - l.w) * k; });
    return off > 0.0012;
  };
  // The first picture is drawn at once, also in a window nobody is looking at yet. So the page never starts black.
  Stage.prototype.first = function () { if (this.t || !this.ok) return; this.roomStep(0.016); if (document.hidden) [this.day, this.now].forEach(function (b) { b.step(0, true); }); this.draw(); };
  // When you go somewhere else while a moment is still sinking in, it's simply done.
  Stage.prototype.endJoin = function () { var j = this.join; if (!j) return; this.join = null; this.day.drop = null; this.now.hide = false; this.now.a.set(0); if (!j.turn) this.day.become(j.look, 0.4); };
  // A moment sinks into the day and the day takes on its colour.
  Stage.prototype.joinDay = function (look, done, turn) { this.join = { look: look, done: done, tone: turn, t: 0, in: false }; this.wake(200); };
  Stage.prototype.frame = function (ms) {
    if (document.hidden) { this.on = false; return; }
    var raw = this.last ? ms - this.last : 0, dt = this.last ? clamp(raw / 1000, 0, 0.05) : 0.016; this.last = ms; this.pace(raw);
    // When nothing moves, the colours still drift, at a quarter of the speed of the screen.
    var calm = this.need <= 0; if (calm && this.touched != null && ms - this.touched > 120000) { this.on = false; return; } if (calm) { this.skip = (this.skip || 0) + dt; if (this.skip < 0.045) { requestAnimationFrame(this.frame.bind(this)); return; } dt = this.skip; this.skip = 0; }
    if (!this.still) this.t += dt;
    var busy = this.roomStep(dt), self = this, k = 1;
    [this.dark, this.floor, this.fa].forEach(function (q) { if (self.still) q.set(q.t); else q.step(dt); }); if (this.dark.busy(0.005) || this.floor.busy() || this.fa.busy(0.01)) busy = true;
    [this.day, this.now].concat(this.loose).forEach(function (b) { b.step(dt, self.still); if (b.busy()) busy = true; });
    if (this.join) { busy = true; this.joinStep(dt); }
    if (this.fieldOn || this.fa.v > 0.01) { if (this.field.step(dt)) busy = true; }
    if (this.tick) { if (this.tick(dt)) busy = true; }
    this.need = busy ? 30 : this.need - 1; this.draw();
    if (this.still && this.need < -5) { this.on = false; return; }
    requestAnimationFrame(this.frame.bind(this));
  };
  // If a phone can't keep up, the balls are drawn a little softer instead of stuttering. If that doesn't help, they go back to sharp.
  Stage.prototype.pace = function (raw) {
    if (this.need <= 0 || raw <= 0 || raw > 200 || this.settled) return; var n = this.beat = (this.beat || 0) + 1; this.slow = n === 1 ? raw : this.slow * 0.94 + raw * 0.06; if (n < 60) return;
    var now = Math.min(window.devicePixelRatio || 1, this.maxDpr || 2.5);
    if (this.tried && this.slow > this.tried * 0.85) { this.maxDpr = this.was; this.settled = true; this.size(); } else if (this.slow > 26 && now > 1.25) { this.tried = this.slow; this.was = this.maxDpr; this.maxDpr = Math.max(1.25, now * 0.72); this.size(); } else if (this.slow <= 26) this.tried = 0;
    this.beat = 0;
  };
  Stage.prototype.joinStep = function (dt) {
    var j = this.join, d = this.day, m = this.now; j.t += dt;
    var dx = m.x.v - d.x.v, dy = m.y.v - d.y.v, R = Math.max(d.r.v, 1), dist = Math.sqrt(dx * dx + dy * dy);
    if (j.t > 0.16 && !j.go) { j.go = true; m.x.to(d.x.t, 46); m.y.to(d.y.t, 46); }
    var near = dist < R + m.r.v * 1.5;
    if (near) {
      if (!j.in) { j.in = true; m.r.to(m.r.v * 0.6, 40); if (j.touch) j.touch(); }
      d.drop = { x: dx / R, y: dy / R, r: m.r.v / R, k: 0.40, look: m.look }; m.hide = true;
      if (dist < R * 0.55 && !j.turn) { j.turn = true; d.become(j.look, 1.4); this.setRoom(j.look); if (j.tone) j.tone(); }
      if (dist < R * 0.12 || j.t > 2.2) { d.drop = null; m.a.set(0); m.r.set(0); m.hide = false; this.join = null; if (!j.turn) { d.become(j.look, 0.8); this.setRoom(j.look); } if (j.done) j.done(); }
    }
  };
  Stage.prototype.draw = function () {
    if (!this.ok) return;
    var P = this.P, self = this, d = this.dark.v, f = this.floor.v, D = this.day, N = this.now, lead = N.a.v > 0.3 && N.r.v > 30 && !this.join ? N : D;
    var mean = lead.next ? lead.look.mean.map(function (v, i) { return v + (lead.next.mean[i] - v) * lead.mix; }) : lead.look.mean, ga = clamp(lead.a.v, 0, 1) * (lead.look.pearl && !lead.next ? 0.3 : 1);
    P.begin({ t: this.t, dark: d, room: this.cur || L.room(this.roomLook, d > 0.5), floor: f, soft: 0.085, glow: { x: lead.x.v, y: lead.y.v, r: Math.max(lead.r.v * 2.1, 1), a: ga * (0.08 + 0.17 * d), lab: [0.97 - 0.46 * d, mean[1] * (0.4 + 0.6 * d), mean[2] * (0.4 + 0.6 * d)] } });
    if (this.fa.v > 0.01) { this.field.alpha = clamp(this.fa.v, 0, 1); this.field.draw(P); }
    var show = function (b) {
      var a = clamp(b.a.v, 0, 1), r = b.r.v; if (a < 0.01 || r < 0.6 || b.hide) return;
      var br = self.still || !b.breathe ? 1 : 1 + 0.007 * Math.sin(self.t * 0.9 + b.seed), y = b.y.v, mm = b.next ? b.look.mean.map(function (v, i) { return v + (b.next.mean[i] - v) * b.mix; }) : b.look.mean;
      if (b.shade > 0) P.floorShade(b.x.v, (b.f.v || f) + 2, r, mm, Math.max(0, ((b.f.v || f) - y - r) / r), a * b.shade);
      P.ball({ x: b.x.v, y: y, r: r * br, look: b.look, to: b.next, mix: b.next ? b.mix * b.mix * (3 - 2 * b.mix) : 0, seed: b.seed, alpha: a, squash: [b.dir[0], b.dir[1], clamp(b.sq.v, -0.16, 0.2)], lean: b.lean, drop: b.drop }, false);
    };
    show(D); this.loose.forEach(show); show(N);
  };
  // A small still picture of a ball, for lists. Flat: only its colours, for the plus. It has the seed of the day's ball, so it can turn along with it.
  Stage.prototype.sprite = function (look, px, flat) {
    var key = (look.key || 'x') + '@' + px + (flat ? 'f' : ''); this.sp = this.sp || {}; if (this.sp[key]) return this.sp[key];
    if (!this.ok) return ''; if (this.P.flat) return (this.sp[key] = this.P.picture(look, px, !!flat));
    var gl = this.P.gl, P = this.P, keep = [P.W, P.H, P.dpr, P.w, P.h], tex = gl.createTexture(), fb = gl.createFramebuffer(), buf = new Uint8Array(px * px * 4);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, px, px, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    P.W = P.H = px; P.dpr = 1; P.dark = 0; P.roomLab = [0.96, 0, 0]; P.t = 0; P.small.look = null; P.now = null;
    P.ball({ x: px / 2, y: px / 2, r: flat ? px / 2 + 1 : px / 2 - 1.5, look: look, seed: flat ? this.day.seed : 1.1, still: true, flat: flat ? 1 : 0 }, true);
    gl.readPixels(0, 0, px, px, gl.RGBA, gl.UNSIGNED_BYTE, buf); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tex);
    P.W = keep[0]; P.H = keep[1]; P.dpr = keep[2]; P.small.look = null; P.now = null;
    var c = document.createElement('canvas'); c.width = c.height = px; var x = c.getContext('2d'), im = x.createImageData(px, px);
    for (var j = 0; j < px; j++) for (var i = 0; i < px; i++) { var s = ((px - 1 - j) * px + i) * 4, o = (j * px + i) * 4, a = buf[s + 3]; if (a) { im.data[o] = Math.min(255, buf[s] * 255 / a); im.data[o + 1] = Math.min(255, buf[s + 1] * 255 / a); im.data[o + 2] = Math.min(255, buf[s + 2] * 255 / a); im.data[o + 3] = a; } }
    x.putImageData(im, 0, 0); return (this.sp[key] = c.toDataURL());
  };
  Stage.Spring = Spring; Stage.Ball = Ball; window.Stage = Stage;
})();
