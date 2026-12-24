// The screens. Each one is a small function that returns its HTML; the spheres on the canvas follow the places marked with data-ball.
(function () {
  'use strict';
  var L = window.Look, C = window.Content, N = window.Notes, D = window.Diary, K = window.Store, S;
  var root = document.documentElement, ui = { view: '', tab: 'days' }, data, draft = null;
  var $ = function (s, r) { return (!r && s.charAt(0) === '#' && document.querySelector('.view:not(.out) ' + s)) || (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var now = Date.now, today = function () { return D.dayKey(now()); }, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), night = window.matchMedia('(prefers-color-scheme: dark)'), wide = window.matchMedia('(min-width: 940px), (min-width: 600px) and (max-height: 500px)');

  // What to call the thing you're holding.
  var DEV = /iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'tablet' : /Android|iPhone|iPod/i.test(navigator.userAgent) ? 'phone' : 'computer', BROWSER = /iPad|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'Safari' : 'Chrome';

  // ---------- Keeping things ----------
  // The diary stays in this browser, on this phone. How it's kept and checked is in store.js.
  var box; try { box = window.localStorage; } catch (e) { box = null; }
  var keep = K.Keep(box);
  function save() {
    if (!data.since) data.since = today();
    var d = keep.save(data), first = !ui.kept;
    // Today says so itself, see one(). On all other pages it's a short message.
    if (!d) { ui.unsaved = true; setTimeout(function () { if (ui.unsaved && ui.view !== 'today') toast('Couldn’t save. ' + why()); }, 400); return false; }
    ui.unsaved = false; ui.kept = true; if (d !== data) D.data = data = d;
    // Asks the browser to keep the diary, also when the phone runs low on space.
    if (first && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* it decides for itself */ });
    return true;
  }
  function why() { return keep.state === 'newer' ? 'There’s a newer version. Close the app and open it again.' : keep.state === 'nostore' ? 'This browser can’t keep a diary. Try ' + BROWSER + ', not in a private tab.' : 'Is this ' + DEV + '’s storage full?'; }
  function load() { data = D.data = keep.open(); ui.zone = new Date().getTimezoneOffset(); }
  // While this window was asleep, another one may have saved something, or the phone may have travelled.
  function fresh() {
    // Something that couldn't be saved yet is only here. Reading the diary again would lose it.
    if (ui.unsaved || draft || $('#panel').open || ui.joining || S.join || !/^(today|me|day|page|know)$/.test(ui.view) || (!keep.moved() && ui.zone === new Date().getTimezoneOffset())) return; load();
    if (keep.state === 'new') go('welcome'); else go(ui.view, Object.assign({}, ui.o, { keepBack: true, join: null, from: null }));
  }
  // A sentence you were in the middle of is still there when you come back, also when the phone has closed the app. After more than two hours it's about back then, not about now.
  // Words of your own that are in it, or only half typed, come along: they aren't in the diary before you save.
  function park() {
    if (!ui.left) ui.left = now(); if (!draft || !draft.moved) { unparked(); return; } var o = $('#opts #own'), of = function (k) { return data.mine[k].filter(function (x) { return draft[k].indexOf(x.id) >= 0 || (k === 'did' && draft.will === x.id); }); };
    try { box.setItem(K.DRAFT, JSON.stringify({ t: ui.left, draft: draft, mine: { about: of('about'), did: of('did') }, typed: o ? o.value : '' })); ui.parked = true; } catch (e) { /* then it's gone */ }
  }
  // Only this window's own one is taken away. Another window may have left one too.
  function unparked() { if (!ui.parked) return; ui.parked = false; try { box.removeItem(K.DRAFT); } catch (e) { /* nothing there */ } }
  function unpark() {
    var p = null; try { p = JSON.parse(box.getItem(K.DRAFT)); box.removeItem(K.DRAFT); } catch (e) { p = null; } if (!p || !p.draft || !late(p.t, p.draft)) return false; var was = now() - p.t > 72e5 && !p.draft.id;
    ['about', 'did'].forEach(function (k) { var l = p.mine && p.mine[k]; if (!Array.isArray(l) || !Array.isArray(p.draft[k])) return; l.slice(0, 6).forEach(function (w) { if (!w || typeof w.label !== 'string' || data.mine[k].some(function (x) { return x.id === w.id; })) return; var id = K.own(data, k, w.label, w.base === true); p.draft[k] = p.draft[k].map(function (x) { return x === w.id ? id : x; }); if (k === 'did' && p.draft.will === w.id) p.draft.will = id; }); });
    var m = Object.assign({ id: 'draft', at: K.wall(now()) }, p.draft, { id: 'draft', at: K.wall(now()), word: p.draft.word || 'Calm', tried: p.draft.will }), c = K.clean({ v: 2, mine: data.mine, moments: [m] }), q = c && c.data.moments[0]; if (!q || (p.draft.id && !byId(p.draft.id))) return false;
    start({ id: p.draft.id && byId(p.draft.id) ? p.draft.id : null, p: q.p, e: q.e, moved: true, word: p.draft.word ? q.word : '', about: q.about, did: q.did, will: p.draft.id || !(was || p.draft.ts) ? q.tried || null : null, past: p.draft.past === true, after: q.after, note: q.note, noting: !!q.note, slot: '', ts: typeof p.draft.ts === 'number' && now() - p.draft.ts < 1728e5 ? p.draft.ts : was ? p.t : null });
    if (!draft.word) { draft.tense = nearest(1)[0][3]; draft.slot = 'about'; } var half = draft.word && typeof p.typed === 'string' ? p.typed.slice(0, 60) : ''; if (half) draft.slot = 'about'; go(draft.word ? 'say' : 'check', { keepBack: true }); if (half) { options(true); $('#own').value = half; } return true;
  }
  // Can an open sentence from back then still be used? Only for today and yesterday, and only when it already has its feeling.
  function late(t, d) { return typeof t === 'number' && t <= now() && (now() - t < 72e5 || (!!d.word && D.dayKey(t) >= D.addDays(today(), -1))); }
  function rejoin() {
    var t = ui.left; ui.left = 0; unparked(); if (!draft || !t || now() - t < 72e5) return; if (!late(t, draft)) { shut(); ui.from = null; A.cancel(); return; }
    if (!draft.id && !draft.ts) { draft.ts = t; if (ui.view === 'say') { $('#when').textContent = whenLabel(); sentence(); options(); } }
  }
  function byId(id) { return data.moments.filter(function (m) { return m.id === id; })[0]; }

  // ---------- Words for dates ----------
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dateText(key, short) { var p = key.split('-'); return (short ? DAYS[D.weekday(key)].slice(0, 3) : DAYS[D.weekday(key)]) + ' ' + (+p[2]) + ' ' + (short ? MONTHS[p[1] - 1].slice(0, 3) : MONTHS[p[1] - 1]); }
  function dayName(key) { return key === today() ? 'Today' : key === D.addDays(today(), -1) ? 'Yesterday' : dateText(key); }
  function whenText(ts) { var k = D.dayKey(ts), h = new Date(ts).getHours(); return k === today() ? 'At ' + D.clock(ts) : h >= 21 || h < 4 ? 'Last night at ' + D.clock(ts) : 'Yesterday at ' + D.clock(ts); }
  function times(n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; }

  // ---------- Looks ----------
  var LK = {}, lid = 0, PEARL = L.pearl(); PEARL.id = 0; PEARL.key = 'pearl';
  function lookAt(p, e, t) { p = Math.round(p); e = Math.round(e); var k = p + '.' + e + '.' + (t ? 1 : 0); if (!LK[k]) { LK[k] = L.look([[p, e, t ? 1 : 0]]); LK[k].id = ++lid; LK[k].key = k; } return LK[k]; }
  function lookOf(m) { return lookAt(m.p, m.e, D.wordOf(m.word).tense); }
  function mixLook(ms) {
    if (!ms.length) return PEARL; if (ms.length === 1) return lookOf(ms[0]);
    var pts = ms.map(function (m) { return [Math.round(m.p), Math.round(m.e), D.wordOf(m.word).tense]; }), k = 'd' + pts.join('|');
    if (!LK[k]) { LK[k] = L.look(pts, true); LK[k].id = ++lid; LK[k].key = k; LK[k].sky = sky(ms); LK[k].tone = LK[k].sky ? LK[k].sky[LK[k].sky.length - 1].look : lookOf(ms[ms.length - 1]); } return LK[k];
  }
  // The background runs through the day: the first feeling at the top, the latest at the bottom, each with about as much room as it had. Three at most: the first, the latest and the longest between them.
  // Over several days it's the two that came up most, the first of them at the bottom. Words, buttons and the plus take on the colour at the bottom, because that's where they are.
  function sky(ms) {
    var end = ms[ms.length - 1], run = [], n = 0, put = function (l, r) { var z = l[l.length - 1]; if (z && z.k === r.k) { z.n += r.n; z.m = r.m; } else l.push(r); return l; };
    if (!end.at || D.of(ms[0]) === D.of(end)) ms.forEach(function (m) { put(run, { k: D.fam(m), n: 1, m: m }); });
    else { var c = {}; ms.forEach(function (m, i) { var k = D.fam(m), r = c[k] || (c[k] = { k: k, n: 0 }); r.n++; r.m = m; r.i = i; }); run = Object.keys(c).map(function (k) { return c[k]; }).sort(function (a, b) { return b.n - a.n || b.i - a.i; }).slice(0, 2).reverse(); }
    while (run.length > 3) { var x = 1; for (var i = 2; i < run.length - 1; i++) if (run[i].n < run[x].n) x = i; run.splice(x, 1); run = run.reduce(put, []); }
    if (run.length < 2) return null; run.forEach(function (r) { n += r.n; }); var w = run.map(function (r) { return Math.max(0.24, r.n / n); }), all = w.reduce(function (a, b) { return a + b; }), y = 0, out = [{ at: 0, look: lookOf(run[0].m) }];
    run.forEach(function (r, i) { var h = w[i] / all; out.push({ at: y + h / 2, look: lookOf(r.m) }); y += h; }); out.push({ at: 1, look: lookOf(run[run.length - 1].m) }); return out;
  }
  function groupLook(f) { var w = C.FEEL.filter(function (x) { return x[4] === f; })[0]; return lookAt(w[1], w[2], w[3]); }
  function seed(id) { var h = 7; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 9973; }); return h / 9973 * 5 + 0.3; }
  function pic(look, px) { return '<img src="' + S.sprite(look, Math.round(px * Math.min(3, window.devicePixelRatio || 1))) + '" width="' + px + '" height="' + px + '" alt="">'; }
  // A sentence with your own words standing out. With open they're underlined, and pressing one shows everything about that feeling, reason or action.
  function html(parts, open) { return parts.map(function (p, i) { var t = esc(i ? p.t : D.cap(p.t)); return !p.k ? t : open && p.id ? '<span class="k" role="link" tabindex="0" data-do="page" data-kind="' + p.k + '" data-id="' + esc(p.id) + '">' + t + '</span>' : '<span class="w">' + t + '</span>'; }).join(''); }
  function hue(look) { var m = look.mean, c = Math.hypot(m[1], m[2]) || 0.001, k = Math.min(1.6, Math.max(1, 0.09 / c)); return look.pearl ? 'var(--soft)' : L.css([root.classList.contains('dark') ? 0.72 : 0.57, m[1] * k, m[2] * k]); }
  function hex(lab) { var c = L.toRgb(lab); return '#' + c.map(function (v) { return ('0' + Math.round(clamp(v, 0, 255)).toString(16)).slice(-2); }).join(''); }
  // Words and buttons are dark shades of the room's own colour, always equally dark, so they stay easy to read.
  function tint(look) {
    var dk = root.classList.contains('dark'), W = L.room(look, dk), U, set; look = look.tone || look; U = L.ui(look, dk); set = function (n, c, a) { root.style.setProperty(n, L.css(c, a)); };
    set('--ink', U.ink); set('--soft', U.soft); set('--press', U.press); set('--on-press', U.onPress); set('--sheet', U.sheet); set('--on-sheet', U.onSheet); set('--ground', W.floor);
    set('--chip', U.chip, dk ? 0.09 : 0.62); set('--chip-press', U.chip, dk ? 0.17 : 0.92); set('--in-room', U.chip, dk ? 0.07 : 0.46); set('--on-dock', U.piece, dk ? 0.17 : 1);
    root.style.setProperty('--tint', hue(look)); root.style.setProperty('--roof', hex(W.top)); $('meta[name=theme-color]').content = hex(W.top);
  }

  // ---------- Moving between screens ----------
  var V = {}, AFTER = {}, trail = [];
  // Which of the two at the bottom is lit: Today shows how the day has felt, Me shows everything. The first page, with the big sphere, is neither of them.
  function lit(view, o) { return view === 'me' ? 'me' : view === 'day' && o.key === today() ? 'today' : ''; }
  function go(view, o) {
    if (view !== 'today') S.endJoin(); if (view !== 'check') ui.finger = null;
    var old = $('#views .view:not(.out)'), v = V[view](o || {}), el = document.createElement('main'); o = o || {};
    if (view === 'today' || view === 'me' || o.tab) trail = []; else if (!o.keepBack && ui.view && ui.view !== view) trail.push({ view: ui.view, o: ui.o });
    ui.view = view; ui.o = o; ui.day = today(); ui.writing = false; ui.at = performance.now(); root.dataset.view = view;
    // What a finger still rests on stays until it lets go: some phones stop telling where the finger is otherwise.
    if (old) { var gone = function () { if (ui.finger) setTimeout(gone, 170); else old.remove(); }; old.classList.add('out'); old.inert = true; setTimeout(gone, calm.matches ? 0 : 170); }
    el.className = 'view v-' + view + ' ' + (v.cls || ''); el.innerHTML = v.html; $('#views').appendChild(el); el.addEventListener('scroll', function () { if ($('[data-ball]', el)) place(true); }, { passive: true });
    var n = $('#nav'), at = lit(view, o), on = at || view === 'today'; n.classList.toggle('off', !on); n.inert = !on; $$('.tab', n).forEach(function (b) { if (b.dataset.do === at) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (AFTER[view]) AFTER[view](el, o); if (view !== 'today') plus(); dot(); place();
    var h = $('h1', el); if (h && ui.started) { h.tabIndex = -1; h.focus({ preventScroll: true }); } ui.started = true; guard();
  }
  function back() { var b = trail.pop() || { view: 'today' }; go(b.view, Object.assign({}, b.o, { keepBack: true, join: null, from: null })); }
  // The phone's own Back button does what Back, Cancel or Close does on the screen.
  function leave() { var x = $('.view:not(.out) .bar .link'); if (ui.view === 'me' || ui.view === 'safe') A.home(); else if (ui.view !== 'today' && ui.view !== 'welcome' && x && A[x.dataset.do]) A[x.dataset.do](x); }
  function guard() { if (ui.guard || !ui.live || ui.finger || ((ui.view === 'today' || ui.view === 'welcome') && !$('#panel').open)) return; try { history.pushState({ mood: 1 }, ''); ui.guard = true; } catch (e) { /* then the phone's Back leaves the page */ } }
  function dot() { var b = $('#nav .tab[data-do=me]'), q = ui.view !== 'me' && !ui.seen && (D.question(data, now()) || D.still(data, now())); b.classList.toggle('new', !!q); $('.vh', b).textContent = q ? ', something new' : ''; }
  function swap(sel, inner) { var el = $('#views .view:not(.out) ' + sel); if (!el) return; el.innerHTML = '<div class="swap">' + inner + '</div>'; setTimeout(place, 0); }
  function tell(t) { $('#tell').textContent = ''; setTimeout(function () { $('#tell').textContent = t; }, 60); }
  function buzz(n) { try { if (navigator.vibrate && !calm.matches) navigator.vibrate(n || 8); } catch (e) { /* not every phone can */ } }
  function toast(t, act, label) { var x = $('#toast'); x.innerHTML = '<span>' + esc(t) + '</span>' + (act ? '<button data-do="' + act + '">' + label + '</button>' : ''); x.classList.add('on'); clearTimeout(ui.tt); ui.tt = setTimeout(function () { x.classList.remove('on'); }, 5200); }

  // ---------- Spheres follow the page ----------
  function spot(name) {
    var el = $('#views .view:not(.out) [data-ball=' + name + ']'); if (!el) return null;
    var r = el.getBoundingClientRect(), o = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 - 8 };
    if (el.classList.contains('orb')) { o.r = Math.max(56, Math.min(r.width * 0.335, r.height / 2 - 26, 156)); o.y -= 6; el.style.setProperty('--r', o.r + 'px'); el.style.setProperty('--cy', (o.y - r.top) + 'px'); }
    return o;
  }
  function place(quick) {
    var h = spot('hero'), d = S.day, v = ui.view;
    if (h) {
      if (quick === true) { d.x.set(h.x); d.y.set(h.y); d.r.set(h.r); d.f.set(h.y + h.r + 2); d.a.to(1); }
      else { if (d.a.v < 0.02) { d.x.set(h.x); d.y.set(h.y); d.r.set(h.r * 0.94); d.f.set(h.y + h.r + 2); } d.go(h.x, h.y, h.r, 1, 58); d.f.to(h.y + h.r + 2, 58); }
      S.floor.to(h.y + h.r + 2, 58); if (quick === true) S.floor.set(h.y + h.r + 2);
    } else if (v !== 'me') { d.a.to(0, 160); d.r.to(d.r.v * 0.92, 60); }
    if (v !== 'check' && v !== 'say' && !S.join && !(ui.joining && v === 'today') && S.now.a.t > 0) { S.now.a.to(0, 160); }
    if (v !== 'me' && v !== 'week') S.fa.to(0, 190); S.wake();
  }
  function hero(look, secs) { if (S.day.look !== look && S.day.next !== look) { if (S.day.a.v < 0.02) { S.day.look = look; S.day.next = null; S.day.mix = 0; } else S.day.become(look, secs || 0.8); } }
  function room(look) { S.setRoom(look); tint(look); }
  function dayLook() { return mixLook(D.onDay(data, today())); }
  // The plus: a flat disc in the day's colours that turns along with the big ball. Before the first moment of a day it's as dark as the main button.
  function plus(look) {
    look = look || dayLook(); look = look.tone || look; var b = $('.plus'), d = $('.disc'), k = look.pearl ? '' : look.key; if (b.dataset.look === k) return;
    var F = look.pearl ? null : L.disc(look), src = F && S.sprite(F, Math.round(64 * Math.min(3, window.devicePixelRatio || 1)), true), old = $$('img', d); b.dataset.look = src ? k : ''; b.classList.toggle('lit', !!src && F.light); b.classList.toggle('dim', !!src && !F.light);
    if (src) { d.insertAdjacentHTML('beforeend', '<img src="' + src + '" alt="">'); d.lastChild.pace = 0.10 + 0.16 * look.tense; } old.forEach(function (x) { if (!src) x.classList.add('gone'); setTimeout(function () { x.remove(); }, calm.matches ? 0 : 900); });
  }
  function shade() { var h = new Date(now()).getHours(), l = data.set.look, d = l === 'dark' || (l === 'auto' && (h >= 19 || h < 7)) || (l === 'phone' && night.matches); if (root.classList.contains('dark') !== d) { root.classList.toggle('dark', d); S.setDark(d, !ui.started); if (ui.started) tint(S.roomLook); } }

  function bar(l, r) { return '<header class="bar">' + (l || '<span></span>') + (r || '<span></span>') + '</header>'; }
  var BACK = '<button class="link" data-do="back">Back</button>', HELP = '<button class="link" data-do="help">Need help now?</button>';

  // ---------- Today ----------
  V.today = function () {
    var t = today(), ms = D.onDay(data, t);
    return { cls: 'nav', html: bar('<button class="link" data-do="day" data-key="' + t + '"><span>' + DAYS[D.weekday(t)] + ' ' + (+t.slice(8)) + '</span><span class="vh">, open today</span></button>', HELP) +
      '<button class="orb" data-ball="hero" data-do="plus" aria-label="Add how you are"><span class="hold"></span></button>' +
      '<div class="below"><h1 class="me big" id="line">' + esc(D.line(ms, true) || 'How are you?') + '</h1><div id="one" aria-live="polite"></div></div>' };
  };
  AFTER.today = function (el, o) {
    var ms = D.onDay(data, today()), look = mixLook(ms); if (S.fa.t) { S.fa.to(0); }
    ui.joining = false;
    if (o.join && S.now.r.v > 4) {
      ui.joining = true;
      var line = $('#line', el); line.style.opacity = 0; if (S.day.a.v < 0.02) { var before = mixLook(ms.filter(function (m) { return m.id !== o.join; })); S.day.look = before; S.day.next = null; S.day.mix = 0; }
      S.now.r.to(Math.min(S.now.r.v, 48), 40);
      setTimeout(function () {
        if (ui.view !== 'today') { ui.joining = false; S.now.a.to(0, 160); return; }
        var shown = false, tone = function () { tint(look); plus(look); }, show = function () { if (shown || !line.isConnected) return; shown = true; ui.joining = false; tone(); line.style.opacity = ''; line.classList.add('swap'); buzz(14); setTimeout(function () { if (ui.view === 'today') swap('#one', one()); }, 520); };
        if (calm.matches) { S.now.a.set(0); hero(look, 0.01); room(look); show(); return; }
        S.joinDay(look, show, tone); setTimeout(show, 2600);
      }, 260);
    } else { hero(look); room(look); plus(look); $('#one', el).innerHTML = '<div class="swap" style="animation-delay:.12s">' + one() + '</div>'; }
  };
  function oneKey() { var o = D.one(data, now(), ui); return today() + (o ? o.type + (o.m ? o.m.id + o.m.did.length : '') + (o.know ? o.know.id : '') : ''); }
  // Over to the new version. Not twice in ten minutes: while one goes online, the address can hand out the old and the new one by turns.
  function renew() { var t = Date.now(); try { if (t - sessionStorage.getItem('mood-2-new') < 6e5) return false; sessionStorage.setItem('mood-2-new', t); } catch (e) { return false; } ui.going = true; location.reload(); return true; }
  function later() {
    shade(); fresh(); if ($('#panel').open || draft || ui.joining || S.join || !/^(today|me|day)$/.test(ui.view)) return;
    if (ui.renew && ui.view === 'today' && !ui.unsaved && renew()) return;
    // A new day starts with the sphere, not with the list of the day before.
    if (ui.day !== today() && ui.view === 'day' && ui.o.key === ui.day) go('today', { keepBack: true });
    else if (ui.day !== today()) go(ui.view, Object.assign({}, ui.o, { keepBack: true, join: null, from: null, at: null })); else if (ui.view === 'today' && ui.oneIs !== oneKey()) swap('#one', one());
  }
  function one() {
    var o = D.one(data, now(), ui), m = o && o.m, out = '', un = ui.unsaved ? '<p class="q">Your last change isn’t saved. ' + why() + '</p><div class="chips"><button class="chip" data-do="again">Try again</button></div>' : ''; ui.oneIs = oneKey();
    // The way to help comes before everything else, also before a full storage.
    if (o && o.type === 'care') return '<p class="q">You don’t have to get through it alone. Is there someone you could call or sit with?</p><div class="chips"><button class="chip" data-do="numbers">Numbers to call</button><button class="chip aside" data-do="cared" data-id="' + (m ? m.id : '') + '">Not now</button></div>' + (un ? '<div style="margin-top:26px">' + un + '</div>' : '');
    if (un) return un;
    if (ui.note) return '<p class="q">' + ui.note + '</p><div class="chips"><button class="chip" data-do="noted">Okay</button></div>';
    // What you wanted more of is a line for the morning, but not right after a hard moment.
    if (!o) { var last = D.onDay(data, today()).pop(); return wish() && new Date(now()).getHours() < 12 && !(last && D.hard(last)) ? '<p class="soft">This week you wanted more of this: ' + esc(wish().t) + '.</p>' : !last ? '<p class="soft">Tap the sphere when you want to add a moment.</p>' : ''; }
    if (o.type === 'quiet') return '<p class="soft">It’s saved. “Need help now?” is always at the top.</p>';
    if (o.type === 'fresh' && o.plan) return '<p class="q">You wanted to try something here: <span style="font-weight:520">' + esc(D.now(o.plan.did, 'I')) + '.</span></p><div class="chips"><button class="chip" data-do="planyes" data-id="' + m.id + '">I’ll do it</button><button class="chip" data-do="letbe">Not this time</button></div>';
    if (o.type === 'now') return howFor(m) ? '<button class="tip" data-do="how" data-id="' + m.id + '"><span class="small">Now you’ll ' + esc(D.now(m.tried, 'you')) + '</span>How to do it, and why it works</button>' : o.know ? card(o.know) : '<p class="soft">Okay. You can say how it went later.</p>';
    if (o.type === 'know') return card(o.know);
    if (o.type === 'open') {
      if (D.trying(m)) return '<p class="q">' + whenText(m.ts) + ' you felt ' + esc(D.wordOf(m.word).say) + '. You wanted to ' + esc(D.now(m.tried, 'you')) + '. Did you?</p><div class="chips"><button class="chip" data-do="did" data-id="' + m.id + '" data-v="' + m.tried + '">Yes</button><button class="chip" data-do="untried" data-id="' + m.id + '">No</button></div>';
      if (!m.did.length) {
        out = '<p class="q">' + whenText(m.ts) + ' ' + html(D.feelParts(m.word, 'you', true).concat(D.aboutParts(m.about, 'you', m.word)), true).replace(/^You/, 'you') + ', and you…</p><div class="chips">';
        D.done(data, m).filter(function (id) { return !(ui.no && ui.no.id === m.id && ui.no.v === id); }).slice(0, 3).forEach(function (id) { out += '<button class="chip" data-do="did" data-id="' + m.id + '" data-v="' + id + '">' + esc(D.past(id, 'you')) + '</button>'; });
        return out + '<button class="chip aside" data-do="moredid" data-id="' + m.id + '">More</button><button class="chip aside" data-do="close" data-id="' + m.id + '">Skip</button></div>';
      }
      // From yesterday it also says what it was about, because by now that's easy to mix up.
      var then = D.of(m) === today() ? ' you ' : ' ' + html(D.feelParts(m.word, 'you', true).concat(D.aboutParts(m.about, 'you', m.word)), true).replace(/^You/, 'you') + ', and you ';
      return '<p class="q">' + whenText(m.ts) + then + D.join(m.did.map(function (d) { return esc(D.past(d, 'you')); })) + '. After that, you felt…</p><div class="chips">' + ['lighter', 'same', 'heavier'].map(function (a) { return '<button class="chip" data-do="after" data-id="' + m.id + '" data-v="' + a + '">' + C.AFTER[a][0] + '</button>'; }).join('') + '<button class="chip aside" data-do="close" data-id="' + m.id + '">Skip</button></div>';
    }
    if (o.type === 'evening') return '<p class="q">Look back at today? It takes half a minute.</p><div class="chips"><button class="chip" data-do="evening">Look back</button><button class="chip aside" data-do="noevening">Not today</button></div>';
    if (o.type === 'week') return '<p class="q">Your week is complete. Want to see it?</p><div class="chips"><button class="chip" data-do="week">Show my week</button><button class="chip aside" data-do="noweek">Not now</button></div>';
    if (o.type === 'two') return '<p class="q">The last two weeks look heavy. Two short questions, the ones doctors ask too?</p><div class="chips"><button class="chip" data-do="two">Ask me</button><button class="chip aside" data-do="notwo">Not now</button></div>';
    if (o.type === 'save') return '<p class="q">Your diary is only on this ' + DEV + '. Save a copy somewhere safe?</p><div class="chips"><button class="chip" data-do="backup">Save a backup</button><button class="chip aside" data-do="nobackup">Not now</button></div>';
    return '';
  }

  function helpText(hp, m) { return hp.m === 1 ? 'Once, when you felt ' + helpedBy(hp, m) + ', you ' + esc(D.past(hp.did, 'you')) + ', and you felt better.' : 'When you felt ' + helpedBy(hp, m) + ' before, you ' + esc(D.past(hp.did, 'you')) + '. You felt better ' + (hp.n < hp.m ? hp.n + ' of ' + hp.m : hp.m === 2 ? 'both' : 'all ' + hp.m) + ' times.'; }
  function helpedBy(hp, m) { return esc(hp.name) + (hp.about ? esc(D.aboutParts([hp.about], 'you', m.word).map(function (p) { return p.t; }).join('')) : ''); }
  // Worrying words, wherever they were written: they're saved like everything else, and then the question comes.
  function worried(m) { data.care = { at: now() }; ui.fresh = null; if (m) { m.asked = true; delete m.cared; } }
  function more(m, was) { return D.alarms(m).some(function (x) { return was.indexOf(x) < 0; }); }
  function late22() { var h = new Date(now()).getHours(); return h >= 22 || h < 4; }

  // A short answer in the place of the question. If it couldn't be saved, it says that instead.
  function answer(t) { swap('#one', ui.unsaved ? one() : '<p class="soft">' + t + '</p>'); }
  function wish() { return data.next && data.next.until >= today() ? data.next : null; }

  // ---------- Check-in, first step ----------
  // One ball takes the place of the other, and nothing jumps.
  function takeOver(a, b) { ['look', 'next', 'mix', 'rate'].forEach(function (k) { a[k] = b[k]; }); a.lean = b.lean.slice(); a.place(b.x.v, b.y.v, b.r.v, b.a.v); a.f.set(b.f.v); b.a.set(0); }
  // What you press is what you move: the day's sphere, the plus or the ball next to your sentence. With a finger on it (f) it can be moved at once. With the keyboard or a screen reader it waits in the middle.
  function choose(b, f) {
    var d = S.day, n = S.now, plus = !!b && b.classList.contains('plus');
    if (ui.view !== 'say' && ui.view !== 'check') { ui.from = { view: ui.view, o: ui.o }; if (plus) $('.disc').style.opacity = 0; else if (d.a.v > 0.3) { takeOver(n, d); n.become(PEARL, 0.5); } }
    S.lean = [0, 0]; ui.finger = f || null; go('check', { keepBack: true });
  }
  V.check = function () {
    return { html: bar('<button class="link" data-do="cancel">Cancel</button>') + '<div class="head"><h1 class="h">How are you?</h1></div>' +
      '<div class="pad" id="pad" tabindex="0" role="application" aria-label="Drag the sphere, or use the arrow keys. Left is not good, right is good, up is more energy, down is less energy.">' + [['t', 'More energy'], ['b', 'Less energy'], ['l', 'Not good'], ['r', 'Good']].map(function (x) { return '<span class="ax ' + x[0] + '" aria-hidden="true">' + x[1] + '</span>'; }).join('') + '</div>' +
      '<div class="vh"><label>From not good to good<input type="range" id="rp" min="0" max="100" tabindex="-1"></label><label>From less to more energy<input type="range" id="re" min="0" max="100" tabindex="-1"></label></div>' +
      '<div class="wordbox"><p class="hint"' + (draft.moved ? ' hidden' : '') + ' id="hint">Drag the sphere to match how you feel.</p><div class="words' + (draft.moved ? '' : ' wait') + '" id="words"></div></div><div class="foot" style="padding-top:11px;text-align:center"><button class="chip aside" data-do="allwords">' + (draft.moved ? 'More words' : 'Choose a word instead') + '</button></div>' };
  };
  function padBox() { var r = $('#pad').getBoundingClientRect(), b = clamp(Math.min(r.width * 0.165, r.height * 0.17), 42, 74); return { l: r.left + b * 0.8, r: r.right - b * 0.8, t: r.top + 40 + b, b: r.bottom - b - 50, ball: b, floor: r.bottom - 50 }; }
  // The ball lies where the feeling is. Right after you've picked it up, it's simply where your finger is.
  function padPlace(k) { var b = padBox(), n = S.now, f = ui.finger, held = f && !f.on, x = held ? f.x : b.l + (b.r - b.l) * draft.p / 100, y = held ? f.y : b.b - (b.b - b.t) * draft.e / 100; n.go(x, y, b.ball, 1, held ? 150 : k || 60); n.f.to((held ? Math.max(b.floor, y + b.ball) : b.floor) + 2, 60); S.floor.to(b.floor + 2, 60); S.wake(); edges(x, y, b.ball); }
  // A label steps back when the sphere comes close to it.
  function edges(x, y, r) { $$('#pad .ax').forEach(function (a) { var q = a.getBoundingClientRect(), dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom); a.style.opacity = clamp((Math.hypot(dx, dy) - r - 2) / 22, 0, 1); }); }
  AFTER.check = function (el) {
    var pad = $('#pad', el), n = S.now, p = $('.plus').getBoundingClientRect();
    // The plus lifts off, loses the day's colour on the way and becomes the ball for a new moment.
    if (n.a.v < 0.05) { var from = dayLook(), to = draft.moved ? lookAt(draft.p, draft.e, draft.tense) : PEARL; n.look = from.tone || from; n.next = null; n.mix = 0; n.place(p.left + p.width / 2, p.top + p.height / 2, p.width / 2, 1); n.f.set(p.bottom); if (n.look !== to) n.become(to, 0.5); }
    room(draft.moved ? lookAt(draft.p, draft.e, draft.tense) : PEARL); padPlace(46); words(true);
    var f = ui.finger, on = f ? f.id : null, take = function (id) { try { pad.setPointerCapture(id); } catch (x) { /* the window listeners do it */ } }, move = function (e) { var b = padBox(); setMood(clamp((e.clientX - b.l) / (b.r - b.l), 0, 1) * 100, clamp((b.b - e.clientY) / (b.b - b.t), 0, 1) * 100); };
    pad.addEventListener('pointerdown', function (e) { if (e.button || !e.isPrimary) return; on = e.pointerId; take(on); move(e); });
    // The finger that pressed the sphere or the plus is still there. Coming up from the plus, it first has to reach the field. A tap doesn't move anything.
    if (f) { take(on); f.low = f.y > pad.getBoundingClientRect().bottom; pad.style.cursor = 'grabbing'; el.classList.toggle('low', f.low); }
    var mv = function (e) {
      if (!pad.isConnected) { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); return; } if (e.pointerId !== on) return;
      if (ui.finger && !f.on) { f.far = f.far || Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 8; f.x = e.clientX; f.y = e.clientY; if (!f.far || (f.low && f.y > padBox().b)) { padPlace(); return; } f.on = true; el.classList.remove('low'); } move(e);
    }, up = function (e) {
      if (e.pointerId !== on) return; on = null; if (!ui.finger || !pad.isConnected) return; ui.finger = null; pad.style.cursor = ''; el.classList.remove('low'); setTimeout(function () { ui.held = false; }, 400);
      // The phone needed the finger for something else, before anything was chosen: then it's as if nothing had been pressed.
      if (e.type === 'pointercancel' && !f.on) { if (draft.word) go('say', { keepBack: true }); else A.cancel(); return; } if (!f.on) padPlace(); guard();
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    pad.addEventListener('keydown', function (e) { var d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key]; if (d) { e.preventDefault(); setMood(clamp(draft.p + d[0], 0, 100), clamp(draft.e + d[1], 0, 100)); } });
    $('#rp', el).value = draft.p; $('#re', el).value = draft.e; $('#rp', el).oninput = $('#re', el).oninput = function () { setMood(+$('#rp').value, +$('#re').value); };
  };
  function setMood(p, e) {
    var first = !draft.moved; draft.p = p; draft.e = e; draft.moved = true; draft.tense = nearest(1)[0][3]; var l = L.look([[p, e, draft.soft = (draft.soft == null ? draft.tense : draft.soft + (draft.tense - draft.soft) * 0.12)]]), n = S.now; l.id = 0; l.key = 'live';
    if (first) { n.become(l, 0.5); $('#words').classList.remove('wait'); $('#hint').hidden = true; $('.foot [data-do=allwords]').textContent = 'More words'; } else if (n.next) n.next = l; else n.look = l;
    room(l); padPlace(150); words();
  }
  function nearest(k) { return C.FEEL.map(function (w) { return [w, Math.hypot((draft.p - w[1]), (draft.e - w[2]) * 0.9)]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, k).map(function (x) { return x[0]; }); }
  // The six closest words. A word that stays in the list keeps its place, so the buttons don't jump around.
  function words(all) {
    var w = nearest(6).map(function (x) { return x[0]; }), box = $('#words'), cur = ui.words || []; if (all || cur.length !== 6) cur = w.slice();
    var add = w.filter(function (x) { return cur.indexOf(x) < 0; }); cur = cur.map(function (x) { return w.indexOf(x) >= 0 ? x : add.shift(); });
    cur.forEach(function (x, i) { var b = box.children[i]; if (!b) { b = document.createElement('button'); b.className = 'chip'; b.dataset.do = 'word'; box.appendChild(b); } if (b.dataset.v !== x) { b.dataset.v = x; b.textContent = x; } }); ui.words = cur;
  }

  // ---------- Check-in, the sentence ----------
  V.say = function () {
    return { html: bar('<button class="link" data-do="' + (draft.id ? 'cancel' : 'backcheck') + '">' + (draft.id ? 'Cancel' : 'Back') + '</button>', draft.id ? '<button class="link" data-do="remove">Delete</button>' : '<button class="link" data-do="when" id="when">' + whenLabel() + '</button>') +
      '<button class="mini left hold" data-ball="now" data-do="backcheck" aria-label="Move the sphere"></button><h1 class="me sent" id="sent"></h1><div class="opts" id="opts"></div><div class="foot"><button class="main" data-do="save">Save</button></div>' };
  };
  AFTER.say = function () { var s = spot('now'), n = S.now, l = lookAt(draft.p, draft.e, D.wordOf(draft.word).tense); if (n.a.v < 0.05) { n.look = l; n.next = null; n.mix = 0; n.place(s.x, s.y, s.r * 0.9, 0); } else if (n.look !== l) n.become(l, 0.5); room(l); sentence(); options(); };
  var realPlace = place; place = function (q) { realPlace(q); if (ui.view === 'say') { var s = spot('now'); if (s) { S.now.go(s.x, s.y, s.r, 1, 58); S.now.f.to(s.y + s.r + 2, 58); S.floor.to(s.y + s.r + 2, 58); if (q === true) { S.now.x.set(s.x); S.now.y.set(s.y); } } } if (ui.view === 'check') padPlace(); if (ui.view === 'week' && q === true && !ui.o.step) weekPlace(true); };
  function whenLabel() { return draft.ts ? whenText(draft.ts).replace('At ', 'Today at ') : 'Now'; }
  // The open line and the full stop after it stay together.
  function glue(h) { return h.replace(/(<span class="slot none[^>]*><\/span>)([.,])/g, '<span class="nb">$1$2</span>'); }
  // A feeling you have right now: nothing has been done about it yet, so the third part looks ahead. Something from before, or something you’ve already done, stays in the past.
  function ahead() { return !draft.ts && !draft.id && !draft.past && !draft.did.length; }
  // Only a feeling from right now can look ahead or back, so only there the switch stands above the answers.
  function bothWays() { return draft.slot === 'did' && !draft.ts && !draft.id; }
  // The other side of the switch: the same answer in the other tense. A costly habit is nothing to plan, so that one stays behind.
  function turned() { return ahead() ? { past: true, did: draft.will ? [draft.will] : [], will: null, how: '' } : { past: false, did: [], after: null, will: draft.did.filter(function (id) { return C.COSTS.indexOf(id) < 0 && D.offered('did', id); })[0] || null }; }
  function asMoment() { return Object.assign({}, draft, { id: 'draft', ts: draft.ts || now() }); }
  function sentence(mark) {
    var x = $('#sent'), mine = draft, text = said(mark), other = '', room; if (!x) return;
    var put = function (h) { x.innerHTML = glue(h); return x; }, long = function (h) { return put(h).textContent.length > 84; }, high = function (h) { return parseFloat(getComputedStyle(put(h)).height); };
    if (bothWays()) { draft = Object.assign({}, mine, turned()); other = said(); draft = mine; }
    // Both sides of the switch get letters of the same size and the same room, so the switch doesn’t jump away from the finger.
    x.style.minHeight = ''; x.classList.toggle('long', (other && long(other)) || long(text)); room = other ? high(other) : 0; if (high(text) < room) x.style.minHeight = room + 'px';
  }
  function said(mark) {
    var then = !!draft.ts || !!draft.id, f = D.feelParts(draft.word, 'I', then), hole = function (k, label) { return '<span class="slot none' + (draft.slot === k ? ' on' : '') + '" role="button" tabindex="0" data-do="slot" data-v="' + k + '" aria-label="' + label + '"></span>'; };
    var fill = function (k, t, label) { return '<span class="slot' + (draft.slot === k ? ' on' : '') + (mark === k ? ' new' : '') + '" role="button" tabindex="0" data-do="slot" data-v="' + k + '" aria-label="' + label + ': ' + esc(t) + '. Change">' + esc(t) + '</span>'; };
    var out = f.map(function (p) { return p.k ? fill('feel', p.t, 'The feeling') : esc(p.t); }).join(''), rest = draft.slot === 'did' || draft.did.length || draft.will, gap = draft.slot === 'about' && !draft.about.length;
    if (draft.about.length) out += D.aboutParts(draft.about, 'I', draft.word).map(function (p) { return p.k ? fill('about', p.t, 'What it\u2019s about') : esc(p.t); }).join('');
    else if (gap) out += ' ' + (D.wordOf(draft.word).fam === 'mixed' ? 'about' : D.hard(draft) ? D.link('', draft.word) : 'because of') + ' ' + hole('about', 'What is it about?');
    if (rest && ahead()) out += ', and now I’ll ' + (draft.will ? fill('did', D.now(draft.will, 'I'), 'What you’ll do') : hole('did', 'What will you do?'));
    else if (rest && draft.will && !draft.did.length && draft.slot !== 'did') out += ', and wanted to ' + fill('did', D.now(draft.will, 'I'), 'What you wanted to do');
    else if (rest) out += ', and I ' + (draft.did.length ? D.didParts(draft.did, 'I').map(function (p) { return p.k ? fill('did', p.t, 'What you did') : esc(p.t); }).join('') : hole('did', 'What did you do?'));
    return out + (gap && !rest ? '' : '.');
  }
  // The answers. What isn't one stands below them, outlined, in a row of its own.
  function aside(b) { b = b.filter(Boolean); return b.length ? '<div class="adds">' + b.map(function (x) { return '<button class="chip aside" data-do="' + x[0] + '"' + (x[2] ? ' data-v="' + x[2] + '"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>' : ''; }
  // As few rows of answers as possible. The order only changes when that saves a row, and then as little as possible. The first one stays first.
  function pack(box) {
    var l = $$('.chip', box), w = l.map(function (e) { return e.offsetWidth + 9; }), wide = box.clientWidth + 8, best = null; if (l.length < 3 || l.length > 8) return;
    (function put(i, rows) {
      if (best && rows.length > best.rows) return;
      if (i === l.length) { var o = [].concat.apply([], rows), off = o.reduce(function (s, x, at) { return s + Math.abs(x - at); }, 0); if (!best || rows.length < best.rows || off < best.off) best = { rows: rows.length, off: off, o: o }; return; }
      rows.forEach(function (r, k) { if (r.reduce(function (s, x) { return s + w[x]; }, w[i]) <= wide) put(i + 1, rows.map(function (x, j) { return j === k ? x.concat(i) : x; })); });
      put(i + 1, rows.concat([[i]]));
    })(0, []);
    if (best.off) best.o.forEach(function (i) { box.appendChild(l[i]); });
  }
  function options(more) {
    var k = draft.slot, f = D.wordOf(draft.word).fam, box = $('#opts'), both = bothWays(), out = '', list = [], label = {}, chosen = [], plan = k === 'did' && ahead(), act = plan ? D.now : D.past; if (!box) return;
    if (k === 'feel') { list = nearest(7).map(function (w) { label[w[0]] = w[0].toLowerCase(); return w[0]; }); chosen = [draft.word]; }
    if (k === 'about') { list = D.rank(data, 'about', f, C.REASONS[f]); if (!more) list = list.slice(0, 8); else C.ABOUT.forEach(function (a) { if (list.indexOf(a[0]) < 0) list.push(a[0]); }); list.forEach(function (id) { label[id] = D.aboutOf(id).chip; }); chosen = draft.about; }
    if (k === 'did') { list = plan ? D.next(data, asMoment(), late22()) : D.done(data, asMoment()); chosen = plan ? (draft.will ? [draft.will] : []) : draft.did; if (!plan && draft.will) list = [draft.will].concat(list.filter(function (id) { return id !== draft.will; })); list.forEach(function (id) { label[id] = act(id, 'I'); }); }
    if (k) {
      chosen.forEach(function (id) { if (list.indexOf(id) < 0) { list.unshift(id); label[id] = k === 'did' ? act(id, 'I') : k === 'about' ? D.aboutOf(id).chip : id.toLowerCase(); } });
      out = '<div class="chips">' + list.map(function (id) { return '<button class="chip" data-do="pick" data-v="' + esc(id) + '" aria-pressed="' + (chosen.indexOf(id) >= 0) + '">' + esc(label[id]) + '</button>'; }).join('') + '</div>' + (more && k === 'about' ? ownForm('about', 'Write your own reason') : '') +
        aside([!more && ['more', 'More'], plan && !D.light(draft) && ['helpme', 'Help me choose'], ((k === 'about' && !draft.about.length && !draft.did.length) || (k === 'did' && !draft.did.length && !(plan && draft.will))) && ['skip', 'Skip']]);
      if (plan) out += whyFirst(); else if (k === 'did' && !both && !draft.did.length) out += '<p class="small" style="margin-top:16px">You can also leave this open.</p>';
    } else {
      if (D.hard(draft) && (draft.ts || draft.id) && draft.did.length) out += '<p style="margin-bottom:10px">After that, I felt…</p><div class="chips">' + ['lighter', 'same', 'heavier'].map(function (a) { return '<button class="chip" data-do="dafter" data-v="' + a + '" aria-pressed="' + (draft.after === a) + '">' + C.AFTER[a][0] + '</button>'; }).join('') + '</div>';
      if (draft.noting || draft.note) out += '<label style="display:block;margin-top:14px"><span class="vh">A note for yourself</span><textarea id="note" rows="3" maxlength="280" placeholder="A note for yourself">' + esc(draft.note || '') + '</textarea></label>';
      out += aside([!draft.about.length && ['slot', 'Add a reason', 'about'], !draft.did.length && !draft.will && ['slot', ahead() ? 'Add what I’ll do' : 'Add what I did', 'did'], !draft.noting && !draft.note && ['note', 'Add a note']]);
    }
    out = '<div class="swap">' + out + '</div>';
    // The switch stays where it is. Only what's below it changes.
    if (both && $('.seg', box)) $('.swap', box).outerHTML = out;
    else box.innerHTML = (both ? '<div class="seg rise" role="group" aria-label="What you’ll do now, or what you did"><button data-do="notyet">What I’ll do</button><button data-do="past">What I did</button></div>' : '') + out;
    $$('.seg button', box).forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.do === 'notyet') === plan); }); if (k === 'did') pack($('.chips', box)); box.scrollTop = 0;
  }
  // Why the first choice comes first, when it’s from your own diary.
  function whyFirst() {
    var m = asMoment(), p = D.planFor(data, m), h = D.before(data, m, late22()), t = p && D.offered('did', p.did) ? 'Your plan: ' + html(D.planParts(p, 'you')).replace(/^When/, 'when') : h ? helpText(h, m) : '';
    return t ? '<p class="small" style="margin-top:16px">' + t + '</p>' : '';
  }
  function ownForm(kind, ph) { return '<div class="own" data-form="' + kind + '"><label class="vh" for="own">' + ph + '</label><input type="text" id="own" maxlength="60" autocomplete="off" autocapitalize="none" enterkeyhint="done" placeholder="' + ph + '"><button data-do="addown">Add</button></div>'; }
  function addOwn(kind, text, base) { return K.own(data, kind, text, base); }
  function start(o) { draft = Object.assign({ p: 50, e: 50, tense: 0, moved: false, word: '', about: [], did: [], will: null, past: false, after: null, note: '', ts: null, slot: 'about', id: null }, o || {}); ui.words = null; }

  // ---------- One day ----------
  // Only today and yesterday can be changed. A day that hasn't come yet means the phone's clock was wrong, so that can be put right too.
  function open(k) { return k >= D.addDays(today(), -1); }
  function item(m, can) { can = can || D.of(m) > today(); return '<li><' + (can ? 'button data-do="edit" data-id="' + m.id + '"' : 'div') + ' class="moment">' + pic(lookOf(m), 36) + '<span><span class="small">' + D.clock(m.ts) + '</span><span class="me">' + html(D.moment(m, 'I', true)) + '</span>' + (m.note ? '<span class="small note">' + esc(m.note) + '</span>' : '') + '</span></' + (can ? 'button' : 'div') + '></li>'; }
  V.day = function (o) {
    var k = o.key, is = k === today(), ms = D.onDay(data, k), d = D.day(data, k), can = open(k), near = can && k <= today(), did = d.acts.length || d.like.length, most = ms.some(D.heavy) ? null : D.mostly(ms), eve = near ? '<button class="link" data-do="evechange" data-key="' + k + '" aria-label="' + (did ? 'Change' : 'Add') + ' what else I did">' + (did ? 'Change' : 'Add') + '</button>' : '';
    return { cls: 'long' + (is ? ' nav' : ''), html: bar(BACK, is ? HELP : near && ms.length ? '<button class="link" data-do="addto" data-key="' + k + '">Add a moment</button>' : '') + (near ? '<button class="mini mid hold" data-ball="hero" data-do="addto" data-key="' + k + '" aria-label="Add how you ' + (is ? 'are' : 'were') + '"></button>' : '<div class="mini mid" data-ball="hero"></div>') + '<h1 class="h" style="margin-top:6px">' + dayName(k) + '</h1>' + (most ? '<p style="margin-top:4px">Mostly ' + esc(most.say) + ', ' + most.n + ' of ' + most.m + ' moments.</p>' : '') + '<p class="soft" style="margin:4px 0 16px">' + (ms.length ? esc(D.line(ms, false)) : D.any(data, k) ? 'No feelings saved.' : is ? 'Nothing saved yet.' : 'Nothing saved.') + '</p>' + (near && !ms.length ? '<button class="main" style="margin:6px 0 14px" data-do="addto" data-key="' + k + '">Add a moment</button>' : '') +
      '<ul class="moments">' + ms.map(function (m) { return item(m, can); }).join('') + '</ul>' +
      (did || eve ? '<div class="block" style="margin-top:18px"><div class="hd"><h2 class="h2">What else I did</h2>' + eve + '</div>' + (d.acts.length ? '<p>' + D.cap(D.join(d.acts.map(function (a) { return esc(D.past(a, 'I')); }))) + '.</p>' : did ? '' : '<p class="soft">Nothing added yet.</p>') + (d.like.length ? '<p class="small" style="margin-top:6px">I was glad I ' + D.join(d.like.map(function (a) { return esc(D.past(a, 'I')); })) + '.</p>' : '') + '</div>' : '') +
      (d.good ? '<div class="block" style="margin-top:18px"><h2 class="h2">Something good</h2>' + d.good.map(function (g) { return '<p>' + esc(g) + '</p>'; }).join('') + '</div>' : '') +
      (is ? '<div class="block" style="margin-top:18px"><button class="link strong" data-do="day" data-key="' + D.addDays(k, -1) + '">Open yesterday</button></div>' : '') };
  };
  AFTER.day = function (el, o) { var ms = D.onDay(data, o.key), l = mixLook(ms); if (o.from) { S.day.look = l; S.day.next = null; S.day.mix = 0; S.day.place(o.from.x, o.from.y, o.from.r, 1); S.day.f.set(o.from.y + o.from.r + 2); } hero(l, 0.6); room(l); };

  // ---------- Me ----------
  function monday() { var t = today(); return D.addDays(t, -((D.weekday(t) + 6) % 7)); }
  function fiveWeeks() { var a = [], m = D.addDays(monday(), -28); for (var i = 0; i < 35; i++) a.push(D.addDays(m, i)); return a; }
  // A young diary shows only the weeks it has.
  function born() { var a = data.moments.map(function (m) { return D.of(m); }).concat(Object.keys(data.days)).sort(); return a[0] || today(); }
  function age() { return Math.round((D.dayAt(today(), 12) - D.dayAt(born(), 12)) / D.DAY) + 1; }
  function shown() { var b = born(), l = fiveWeeks(); while (l.length > 7 && l[6] < b) l = l.slice(7); return l; }
  function meTitle() { var a = age(); return a <= 7 ? 'Your first week' : a <= 28 ? 'Your first ' + ['two', 'three', 'four'][Math.ceil(a / 7) - 2] + ' weeks' : 'The last five weeks'; }
  function young() { return age() < 29; }
  V.me = function () {
    var t = today(), b0 = born(), cells = shown().map(function (k, i) { var p = k.split('-'), d = i % 7 ? '' : '<span class="date">' + (!i || +p[2] < 8 ? MONTHS[p[1] - 1].slice(0, 3) + '<br>' : '') + (+p[2]) + '</span>'; return d + cell(k); }).join(''); function cell(k) { if (k < b0) return '<span class="cell"></span>'; if (k > t) return '<span class="cell none next"></span>'; var ms = D.onDay(data, k), any = D.any(data, k); return any ? '<button class="cell" data-do="day" data-key="' + k + '" aria-label="' + dateText(k) + ': ' + esc(D.line(ms, false) || 'no feelings saved') + '"></button>' : '<span class="cell none" data-key="' + k + '"></span>'; }
    return { cls: 'long nav', html: '<div class="meTop">' + bar('<button class="link" data-do="week">My week</button>', '<button class="link" data-do="settings">Settings</button>') + '<div class="title"><h1 class="h">' + meTitle() + '</h1><button class="link" id="allrows" data-do="allrows" hidden></button></div><div class="tabs">' + [['days', 'Days'], ['feel', 'Feelings'], ['about', 'Reasons'], ['did', 'Actions']].map(function (x) { return '<button data-do="tab" data-v="' + x[0] + '" aria-pressed="' + (ui.tab === x[0]) + '"><span>' + x[1] + '</span></button>'; }).join('') + '</div>' +
      '<div class="grid" id="grid"><div id="cal"><div class="week" aria-hidden="true"><span></span>' + 'MTWTFSS'.split('').map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="cells">' + cells + '</div></div><div id="rows"></div></div></div><section class="sheet" id="sheet">' + sheet() + '</section>' };
  };
  AFTER.me = function (el, o) {
    var g = $('#grid', el), w = g.clientWidth - 30, H = window.innerHeight, low = H < 800, head = low ? 18 : 22, n = shown().length / 7, ch = Math.min(w / 7, low ? clamp(H * 0.047, 26, 34) : Math.max(38, H * 0.055), 74); if (n < 3) ch = Math.min(w / 7, low ? 44 : 74); var gh = Math.max(head + n * ch, low ? 150 : n < 3 ? 216 : H < 836 ? 236 : 264); if (wide.matches) { gh = Math.max(150, H - g.getBoundingClientRect().top - $('#nav').offsetHeight - 18); ch = Math.min(w / 7, (gh - head) / n, 76); } var size = function () { el.style.setProperty('--ch', ch + 'px'); el.style.setProperty('--gh', gh + 'px'); }, an = $('.answers', el); size();
    // The answers stay above the bar. If they don't fit, the calendar gives way a little.
    if (an && !wide.matches) { var over = an.getBoundingClientRect().bottom + el.scrollTop + 14 - (H - $('#nav').offsetHeight); if (over > 0) { gh = Math.max(gh - over, head + n * 25.5, 140); ch = Math.min(ch, (gh - head) / n); size(); } }
    fill(); S.fieldOn = true; room(dayLook()); ui.seen = true; if (S.fa.v < 0.05 || S.field.mode !== (ui.tab === 'days' ? 'days' : 'rows')) S.fa.set(0); S.fa.to(1, 60); sort(true);
    var c = S.day.a.v > 0.3 && ui.tab === 'days' && ui.last ? $('.cell[data-key="' + ui.last + '"]', el) : null, d = S.day;
    if (c) { var r = c.getBoundingClientRect(); d.go(r.left + r.width / 2, r.top + r.height / 2, cellR(ch), 1, 70); d.f.to(r.bottom, 70); setTimeout(function () { if (ui.view === 'me') d.a.to(0, 90); }, 620); } else d.a.to(0, 160);
    S.floor.to(window.innerHeight * 0.92, 40); if (o.at) { var x = $(o.at, el); if (x) setTimeout(function () { x.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); }, 420); }
  };
  function cellR(ch) { return Math.min(ch * (ch < 34 ? 0.45 : 0.425), 31); }
  function fill() {
    var ks = fiveWeeks(), days = [], ms = []; ks.forEach(function (k) { var l = D.onDay(data, k), a = D.day(data, k).acts; if (D.any(data, k)) days.push({ id: k, look: mixLook(l), seed: seed(k) }); l.forEach(function (m) { ms.push({ id: m.id, day: k, look: lookOf(m), seed: seed(m.id) }); }); a.forEach(function (x) { ms.push({ id: 'a:' + x + ':' + k, day: k, look: mixLook(l), seed: seed(x + k) }); }); }); S.field.fill(days, ms);
  }
  function groups(tab) {
    var ks = fiveWeeks(), from = ks[0], ms = data.moments.filter(function (m) { return D.of(m) >= from; }).sort(function (a, b) { return a.ts - b.ts; }), c, out;
    c = D.count(ms, tab === 'feel' ? D.fam : function (m) { return tab === 'about' ? m.about : m.did; });
    out = Object.keys(c).filter(function (k) { return k !== 'none'; }).map(function (k) { return { id: k, ids: c[k].map(function (m) { return m.id; }) }; });
    if (tab === 'did') ks.forEach(function (k) { D.day(data, k).acts.forEach(function (a) { var g = out.filter(function (x) { return x.id === a; })[0]; if (!g) { g = { id: a, ids: [] }; out.push(g); } g.ids.push('a:' + a + ':' + k); }); });
    out.forEach(function (g) { g.name = D.cap(tab === 'feel' ? D.nameFor(c[g.id], g.id) : tab === 'about' ? D.fill(D.aboutOf(g.id).chip, 'I') : D.past(g.id, 'I')); }); return out.sort(function (a, b) { return b.ids.length - a.ids.length || (a.name < b.name ? -1 : 1); });
  }
  function sort(first) {
    var g = $('#grid'), box = g.getBoundingClientRect(), cal = $('#cal'), rows = $('#rows'), days = ui.tab === 'days', ch = parseFloat($('.v-me').style.getPropertyValue('--ch')) || 48; cal.style.visibility = days ? '' : 'hidden'; cal.style.opacity = days ? 1 : 0; cal.style.transition = 'opacity .3s'; rows.innerHTML = '';
    if (days) { var at = {}; $$('.cell[data-key]', g).forEach(function (c) { var r = c.getBoundingClientRect(); at[c.dataset.key] = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); S.field.toDays(at, cellR(ch), first || S.still); }
    else {
      var gs = groups(ui.tab), d = box.width / Math.max(12, Math.floor(box.width / 31)), o = { left: box.left, top: box.top + 2, width: box.width, label: 28, gap: 10, d: d }, per = Math.floor(box.width / d + 0.01), room4 = box.height + o.gap - 3, show = [], pos;
      gs.some(function (g) { var h = o.label + Math.ceil(g.ids.length / per) * d + o.gap; if (show.length && h > room4) return true; room4 -= h; show.push(g); return false; }); pos = S.field.toRows(show, o, first || S.still); var more = gs.length > show.length;
      rows.innerHTML = show.map(function (x, i) { var p = pos[i], h = o.label + p.lines * p.d + 6; return '<button class="row" data-do="page" data-kind="' + ui.tab + '" data-id="' + esc(x.id) + '" style="top:' + (p.y - box.top) + 'px;height:' + h + 'px"><span>' + esc(x.name) + '</span><span class="n">' + x.ids.length + '</span></button>'; }).join('');
      $('#allrows').hidden = !more; $('#allrows').textContent = 'See all ' + gs.length; if (!gs.length) rows.innerHTML = '<p class="soft" style="position:absolute;top:12px;left:0;right:0">Nothing here yet. Your moments line up here by ' + { feel: 'what you felt', about: 'what it was about', did: 'what you did' }[ui.tab] + '.</p>';
    }
    if (days) $('#allrows').hidden = true; S.wake();
  }
  // Where a sentence of your own is written. Pressing into the box opens it up. What you've typed stays there until you save it.
  var SIDES = [['hard', 'When it’s hard'], ['good', 'What lifts me'], ['like', 'What matters to me'], ['days', 'My days']], HINT = ['Write a sentence about yourself', 'I …'];
  function writeBox() {
    var t = ui.typed || '', on = !!t || ui.writing; ui.side = ui.side || 'hard';
    return '<div class="write' + (on ? ' on' : '') + '" id="write"><label class="vh" for="wtext">A sentence about yourself</label><textarea id="wtext" class="me" rows="1" maxlength="240" placeholder="' + HINT[on ? 1 : 0] + '">' + esc(t) + '</textarea><div class="where"><p class="small">Where does it belong?</p><div class="chips">' + SIDES.map(function (s) { return '<button class="chip" data-do="side" data-v="' + s[0] + '" aria-pressed="' + (ui.side === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div><button class="main" data-do="writesave">Save</button></div></div>';
  }
  function writing(on) { var b = $('#write'); ui.writing = on; if (!b || b.classList.contains('on') === on) return; b.classList.toggle('on', on); $('#wtext').placeholder = HINT[on ? 1 : 0]; if (on) setTimeout(reach, 80); }
  // The white sheet: one question, then your own words, then what you're changing.
  function sheet() {
    var q = D.question(data, now()), st = !q && D.still(data, now()), out = '<div class="ask" id="ask" style="--tint:' + hue(q ? askLook(q) : farLook()) + '">' + ask(q, st) + '</div>', on = data.lines.filter(function (l) { return !l.old; }), old = data.lines.filter(function (l) { return l.old; });
    out += '<div class="block" id="mine"><h2 class="h2">About me</h2>';
    if (!on.length) out += '<p class="soft">Sentences you recognise yourself in come here. You can also write one yourself.</p>';
    SIDES.forEach(function (s) { var l = on.filter(function (x) { return x.side === s[0]; }); if (l.length) out += '<h3>' + s[1] + '</h3><div class="lines">' + l.map(function (x) { return '<button class="me lineb' + (ui.said === x.id ? ' new' : '') + '" data-do="line" data-id="' + x.id + '">' + esc(D.plain(D.lineParts(x, 'I'))) + '</button>'; }).join('') + '</div>'; });
    if (old.length) out += '<h3>Used to be me</h3><div class="lines">' + old.map(function (x) { return '<button class="me lineb soft" data-do="line" data-id="' + x.id + '">' + esc(D.plain(D.lineParts(x, 'I'))) + '</button>'; }).join('') + '</div>';
    out += writeBox() + '</div>';
    var ps = data.plans.filter(function (p) { return p.state === 'on'; }), nx = wish();
    if (ps.length || nx) out += '<div class="block plan" id="plans"><h2 class="h2">What I’m changing</h2>' + ps.map(function (p) { var c = D.planCount(data, p); return  '<div class="lines"><button class="me lineb' + (ui.said === p.id ? ' new' : '') + '" data-do="planopt" data-id="' + p.id + '">' + esc(D.plain(D.planParts(p, 'I'))) + '</button></div><p class="small">' + doneText(c) + '</p>'; }).join('') + (nx ? '<p class="small" style="margin-top:14px">This week I want more of this: ' + esc(nx.t) + '.</p>' : '') + '</div>';
    var had = D.tips(data).slice(0, 3); out += '<div class="block" id="notes"><h2 class="h2">Good to know</h2>' + (had.length ? tipList(had.map(function (e) { return N.by[e.k]; }), had) : '<p class="soft">Short notes from research. When one fits how you feel, it comes up under the sphere and stays here.</p>') + '<button class="link strong" data-do="knowall">See all notes</button></div>';
    return out;
  }
  function doneText(c) { return c.n === 1 ? 'You did it once.' : c.n ? 'You’ve done it ' + times(c.n) + (c.ended > 1 ? ', and felt better ' + c.up + ' of ' + c.ended + ' times.' : '.') : 'It comes up the next time you feel this.'; }
  function farLook() { var f = far(); return f ? f.kind === 'memory' ? lookOf(f.m) : f.kind === 'feel' ? groupLook(f.id) : mixLook(f.hit.map(byId).filter(Boolean).slice(-5)) : PEARL; }
  function askSays(q) { var p = q.say('you'), a = p[0]; p[0] = { t: q.about && D.aboutOf(q.about).own && a.k ? D.fill(D.aboutOf(q.about).noun, 'you') : a.t.charAt(0).toLowerCase() + a.t.slice(1), k: a.k }; p[0].id = a.id; return [{ t: 'Lately, ' }].concat(p); }
  // The comparison behind a question, in words. It sits behind the spheres, for when you want to check.
  function askElse(q) {
    var a = q.rest[0], b = q.rest[1], of = a + ' of ' + b;
    return q.kind === 'habit' ? 'With other ' + (C.GROUP[q.fam].hard ? 'hard' : 'good') + ' feelings you did this ' + of + ' times.' : q.kind === 'after' ? 'After other things you ' + (q.good ? 'felt' : 'didn’t feel') + ' better ' + of + ' times.' :
      q.kind === 'like' ? 'You were glad about other things ' + of + ' times.' : 'At other times, ' + of + ' moments were ' + (q.good ? 'good.' : 'hard.');
  }
  function askLook(q) { return q.fam ? groupLook(q.fam) : mixLook(q.hit.map(byId).filter(Boolean).slice(-5)); }
  function bead(id) { var m = byId(id); return m ? lookOf(m) : mixLook(D.onDay(data, String(id).split(':')[2] || '')); }
  function beads(p) { var l = p.parts && p.m > 24 ? p.hit : p.all, u = p.parts ? ' moments' : ' times'; return '<button class="beads" data-do="proof" aria-label="' + p.n + ' of ' + p.m + u + '. Show them">' + l.map(function (id) { return pic(bead(id), 22).replace('<img', '<img' + (p.hit.indexOf(id) >= 0 ? '' : ' class="no"')); }).join('') + '<span>' + p.n + ' of ' + p.m + u + '</span></button>'; }
  function ask(q, st) {
    if (ui.word) { var w = ui.word; ui.word = null; return '<div class="swap"><p class="soft">' + w + '</p>' + (ui.before ? '<button class="link strong" data-do="unanswer">Undo</button>' : '') + '</div>'; }
    if (D.quiet(data, now())) return '<p class="soft">There’s nothing to answer right now.</p><button class="link strong" style="margin-top:2px" data-do="help">Need help now?</button>';
    if (q) {
      // Three answers of the same size: none of them is the right one.
      var e = q.kind === 'habit' && C.GROUP[q.fam].hard ? D.ends(data, q.hit) : { n: 0, m: 0 }, helps = e.m > 2 && e.n / e.m >= 0.6, fine = D.example(q.did) && (!q.about || q.kind !== 'about' || C.MORE.indexOf(q.about) >= 0 || D.aboutOf(q.about).own), late = C.LATER[q.did];
      var third = swapOf(q) && !(helps && fine) && (q.kind === 'habit' || (q.kind === 'after' && !q.good)) ? ['change', 'Change this habit'] : fine && (helps || q.side === 'good' || q.side === 'like') ? ['moreof', 'More of this'] : null; ui.q = q;
      return '<p class="small">Is this you?</p><p class="me">' + html(askSays(q), true) + '</p>' + beads(q) + (e.m > 2 ? '<p class="small cmp">You felt better ' + (late ? 'soon ' : '') + 'afterwards ' + e.n + ' of ' + e.m + ' times.' + (late ? ' ' + late : '') + '</p>' : '') +
        '<div class="answers"><button class="chip" data-do="isme">That’s me</button><button class="chip" data-do="notme">Not me</button>' + (third ? '<button class="chip" data-do="' + third[0] + '">' + third[1] + '</button>' : '') + '</div>';
    }
    if (st) { ui.st = st; return '<p class="small">This used to be you. Still true?</p><p class="me">' + html(D.lineParts(st.line, 'I'), true) + '</p><p class="small" style="margin-top:8px">Since you said yes: ' + st.n + ' of ' + st.m + ' times.</p><div class="answers"><button class="chip" data-do="stillme">Still me</button><button class="chip" data-do="notanymore">Not any more</button></div>'; }
    var f = far(), wait = age() < 15 ? 'When the same thing keeps coming back, you’ll find a question here.' : 'Nothing stands out clearly yet. When it does, you’ll find a question here.'; ui.q = f; if (!f) return '<p class="soft">' + (young() ? wait : 'No new question today.') + '</p>';
    var tail = young() && !Object.keys(data.answers).length ? '<p class="small cmp">' + wait + '</p>' : '';
    if (f.kind === 'memory' && f.good) return '<p class="small">From your diary</p><p class="me">' + onDay(f.m.ts) + ' ' + html(D.moment(f.m, 'you', true), true).replace(/^You/, 'you') + '</p><button class="beads one" data-do="day" data-key="' + D.of(f.m) + '">' + pic(lookOf(f.m), 22) + '<span>Open that day</span></button>' + tail;
    if (f.kind === 'memory') { var m = f.m; return '<p class="small">From your diary</p><p class="me">' + onDay(m.ts) + ' you ' + html([{ t: '' }].concat(D.didParts(m.did, 'you')), true) + ', and then you felt better.</p><button class="beads one" data-do="day" data-key="' + D.of(m) + '">' + pic(lookOf(m), 22) + '<span>Before that, ' + esc(D.plain(D.feelParts(m.word, 'you', true).concat(D.aboutParts(m.about, 'you', m.word))).replace(/^You/, 'you')) + '.</span></button>' + tail; }
    return '<p class="small">' + (young() ? 'So far' : 'Lately') + '</p><p class="me">' + html(f.parts, true) + '</p>' + beads(f) + tail;
  }
  // With no question waiting: one day a plain count, the next day a memory of something that helped.
  function far() { var c = D.soFar(data, now()), m = D.memory(data, now()), odd = Math.floor(D.dayAt(today(), 12) / D.DAY) % 2; return odd ? m || c : c || m; }
  function onDay(ts) { var k = D.dayKey(ts), n = Math.round((D.dayAt(today(), 12) - D.dayAt(k, 12)) / D.DAY); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? 'On ' + DAYS[D.weekday(k)] : 'On ' + (+k.slice(8)) + ' ' + MONTHS[+k.slice(5, 7) - 1]; }

  // ---------- A page about one feeling, reason or action ----------
  V.page = function (o) {
    var id = o.id, k = o.kind, from = fiveWeeks()[0], ms = data.moments.filter(function (m) { return D.of(m) >= from && (k === 'feel' ? D.fam(m) === id : (k === 'about' ? m.about : m.did).indexOf(id) >= 0); }).sort(function (a, b) { return b.ts - a.ts; }), acts = k === 'did' ? fiveWeeks().filter(function (d) { return D.day(data, d).acts.indexOf(id) >= 0; }) : [], n = ms.length + acts.length;
    var name = D.cap(k === 'feel' ? D.nameFor(ms, id) : k === 'about' ? D.fill(D.aboutOf(id).chip, 'I') : D.past(id, 'I')), facts = '';
    var block = function (t, c, nm, only) { var ks = D.most(c).filter(function (x) { return x !== 'none'; }).slice(0, 4); if (!ks.length) return; facts += '<section class="fact"><h2 class="h2">' + t + '</h2><div class="bars">' + ks.map(function (x) { return '<div class="barrow"><span>' + esc(D.cap(nm(x, c[x]))) + '</span><span class="beads">' + c[x].slice(0, 24).map(function (m) { return pic(lookOf(m), 15); }).join('') + '</span><span class="n">' + c[x].length + '</span></div>'; }).join('') + '</div></section>'; };
    if (k !== 'feel') block('How I felt', D.count(ms, D.fam), function (x, l) { return D.nameFor(l, x); });
    if (k !== 'about') block('What it was about', D.count(ms, function (m) { return m.about; }), function (x) { return D.fill(D.aboutOf(x).chip, 'I'); });
    if (k !== 'did') block('What I did', D.count(ms, function (m) { return m.did; }), function (x) { return D.past(x, 'I'); });
    var ended = ms.filter(function (m) { return m.after; }), up = ended.filter(function (m) { return m.after === 'lighter'; });
    if (k === 'did' && ended.length > 1) { var rest = data.moments.filter(function (m) { return m.after && D.of(m) >= from && m.did.indexOf(id) < 0; }), ru = rest.filter(function (m) { return m.after === 'lighter'; }); facts += '<section class="fact"><h2 class="h2">How I felt afterwards</h2><p>You felt better ' + up.length + ' of ' + ended.length + ' times.' + (rest.length ? ' After other things: ' + ru.length + ' of ' + rest.length + '.' : '') + '</p><p class="small" style="margin-top:4px">' + (C.LATER[id] ? C.LATER[id] + ' ' : '') + 'A hint, not proof. Many feelings ease by themselves.</p></section>'; }
    if (k === 'feel' && C.GROUP[id].hard && ended.length > 2) { var c = D.count(up, function (m) { return m.did; }), top = D.most(c).filter(D.example)[0]; facts += '<section class="fact"><h2 class="h2">How I felt afterwards</h2><p>You felt better ' + up.length + ' of ' + ended.length + ' times' + (top && c[top].length > 1 ? ', ' + c[top].length + ' of them after you ' + esc(D.past(top, 'you')) : '') + '.</p></section>'; }
    var able = k === 'did' ? fiveWeeks().filter(function (d) { return D.could(data, d).indexOf(id) >= 0; }) : []; if (able.length) { var lk = able.filter(function (d) { return D.day(data, d).like.indexOf(id) >= 0; }).length; if (lk) facts += '<section class="fact"><h2 class="h2">Glad I did it</h2><p>On ' + lk + ' of ' + able.length + (able.length === 1 ? ' day.' : ' days.') + '</p></section>'; }
    if (k === 'feel') { var had = D.tips(data), own = D.notesFor(id).own, first = had.map(function (e) { return N.by[e.k]; }).filter(function (x) { return own.indexOf(x) >= 0; }).concat(own).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 2); facts += '<section class="fact"><h2 class="h2">Good to know</h2>' + tipList(first, had) + '<button class="link strong" data-do="knowall" data-v="' + id + '">See all ' + own.length + '</button></section>'; }
    return { cls: 'long', html: bar(BACK) + '<div class="mini mid" data-ball="hero"></div><h1 class="h" style="margin-top:6px">' + esc(name) + '</h1><p class="soft">' + D.cap(times(n)) + (young() ? ' so far' : ' in five weeks') + '</p><div class="facts">' + facts + '</div>' + (ms.length ? '<div class="block" style="margin-top:28px"><h2 class="h2">Every time</h2><ul class="moments">' + ms.slice(0, o.all ? 99 : 8).map(function (m) { return item(m).replace('<span class="small">', '<span class="small">' + dateText(D.of(m), true) + ', '); }).join('') + '</ul>' + (ms.length > 8 && !o.all ? '<button class="link strong" data-do="pageall">Show all ' + ms.length + '</button>' : '') + '</div>' : '') +
      (acts.length ? '<div class="block" style="margin-top:28px"><h2 class="h2">Those days</h2><ul class="moments">' + acts.slice().reverse().slice(0, o.all ? 99 : 10).map(function (d) { var l = D.onDay(data, d); return '<li><button class="moment" data-do="day" data-key="' + d + '">' + pic(mixLook(l), 36) + '<span><span class="small">' + dateText(d) + '</span><span class="me">' + (esc(D.line(l, false)) || 'No feelings saved.') + '</span></span></button></li>'; }).join('') + '</ul></div>' : '') };
  };
  AFTER.page = function (el, o) { var ms = data.moments.filter(function (m) { return o.kind === 'feel' ? D.fam(m) === o.id : ((o.kind === 'about' ? m.about : m.did).indexOf(o.id) >= 0 || (o.kind === 'did' && D.day(data, D.of(m)).acts.indexOf(o.id) >= 0)); }).slice(-6), l = o.kind === 'feel' ? groupLook(o.id) : mixLook(ms); S.day.a.set(0); hero(l); room(l); };

  // ---------- A plan ----------
  // What the old habit gives you, and what could give the same. Resting when you’re tired is no habit to change.
  function swapOf(q) { return q.did === 'rest' && q.fam === 'tired' ? null : C.SWAP[q.did]; }
  function famOf(q) { return q.fam || D.most(D.count(q.all.map(byId).filter(Boolean), D.fam))[0]; }
  var RES = { Strong: 'Well tested', Moderate: 'Tested in some studies', Early: 'Only early studies' };
  V.plan = function (o) {
    var q = o.q, sw = swapOf(q), hard = C.GROUP[famOf(q)].hard, opts = (sw ? sw[1] : ['break', 'walk', 'talk']).slice();
    var own = (hard ? D.helpers(data, famOf(q), q.about || '', q.did) : []).slice(0, 3), rest = D.instead(data, famOf(q), q.about || '', opts, own.concat(q.did));
    var chip = function (id) { return '<button class="chip popt" aria-pressed="false" data-do="planpick" data-v="' + id + '">' + esc(D.now(id, 'I')) + '</button>'; }; ui.plan = { q: q, did: null, ask: sw ? sw[0] + (hard ? ' What could give you the same?' : ' What would you like to try instead?') : 'What would you like to do instead?' };
    return { cls: 'long', html: bar(BACK) + '<div class="mini left" data-ball="hero"></div><h1 class="me sent long tone" id="plansent"></h1><div id="planwhy" aria-live="polite"></div>' +
      '<div class="picks">' + (own.length ? '<h2 class="small">Helped you before</h2><div class="chips">' + own.map(chip).join('') + '</div>' : '') + '<h2 class="small">' + (own.length ? 'Worth a try' : 'Some ideas') + '</h2><div class="chips">' + rest.map(chip).join('') + '<button class="chip aside" id="planelse" aria-pressed="false" data-do="planown">Something else</button></div><div id="planown"></div></div>' +
      '<div class="foot stick"><button class="main" data-do="plansave" id="plansave" disabled>Make it my plan</button></div>' };
  };
  // Why it can work: first what your own diary says, then the research.
  function planWhy(id, f, a) {
    var r = D.yours(data, id, { fam: f, word: '', about: [] }), i = D.whyOf(id, f, a), k = N.by[{ savour: 'good-36', share: 'good-35', celebrate: 'good-35', talk: 'good-35' }[id]];
    return (C.GROUP[f].hard && r.m ? '<p>' + (r.near ? 'You' : 'With other feelings, you') + ' felt better ' + r.n + ' of ' + r.m + (r.m === 1 ? ' time' : ' times') + ' after this.</p>' : '') + (i ? '<p class="soft">' + esc(i.why) + '</p><p class="small">' + RES[i.evidence] + ': ' + esc(i.source) + '</p>' : k ? '<p class="soft">' + esc(k.say) + '</p><p class="small">' + RES[k.sure] + ': ' + esc(k.src.map(function (x) { return x[0]; }).join('; ')) + '</p>' : '');
  }
  AFTER.plan = function (el, o) { var l = groupLook(famOf(o.q)); S.day.a.set(0); hero(l); room(l); planText(); };
  function planText() {
    var p = ui.plan, f = famOf(p.q), nm = p.name = p.q.name || D.nameFor(p.q.all.map(byId).filter(function (m) { return m && D.fam(m) === f; }), f), parts = [{ t: 'When I feel ' }, { t: nm, k: 'feel' }].concat(D.aboutParts(p.q.about ? [p.q.about] : [], 'I', nm, f), [{ t: ', I’ll ' }]);
    $('#plansent').innerHTML = html(parts) + (p.did ? '<span class="w new">' + esc(D.now(p.did, 'I')) + '</span>.' : glue('<span class="slot none on"></span>.')); $('#plansave').disabled = !p.did;
    $$('.popt').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === p.did); }); var mine = !!p.did && !C.did[p.did]; $('#planelse').setAttribute('aria-pressed', mine); $('#planelse').classList.toggle('aside', !mine); if (p.did) $('#planown').innerHTML = ''; if (ui.planSaid === p.did && $('#planwhy').innerHTML) return; ui.planSaid = p.did;
    $('#planwhy').innerHTML = '<div class="swap">' + (p.did ? planWhy(p.did, f, p.q.about) || '<p class="soft">' + (C.did[p.did] ? '' : 'Your own idea. ') + 'It comes up the next time you feel this.</p>' : '<p class="soft">' + esc(p.ask) + '</p>') + '</div>';
    if (p.did && $('#plansent').getBoundingClientRect().top < 56) $('.view:not(.out)').scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  }

  // ---------- One idea ----------
  V.idea = function (o) {
    var m = whose(o.id); if (!o.can) return { cls: 'long', html: bar(BACK) + '<div class="mini left" data-ball="hero"></div><h1 class="h" style="font-size:30px">Can you do anything about it right now?</h1><div class="stack" style="margin-top:28px"><button class="other" data-do="can" data-v="y">Yes</button><button class="other" data-do="can" data-v="l">Not now</button><button class="other" data-do="can" data-v="n">It’s not in my hands</button></div>' };
    var i = o.idea;
    return { cls: 'long', html: bar(BACK) + '<div class="mini left" data-ball="hero"></div>' + (o.own ? '<p class="small">Your own plan</p>' : '') + '<h1 class="h" style="font-size:30px">' + esc(i.title) + '</h1><p class="soft">' + esc(i.time) + '</p>' + ideaHow(i, m) + '<div class="stack"><button class="main" data-do="try">I’ll try it</button><div class="pair"><button class="other" data-do="another">Another one</button>' + (m.id === 'draft' ? '<button class="other" data-do="back">No, thanks</button>' : '<button class="other" data-do="letbe">Let it be</button>') + '</div></div>' +
      '<div class="facts"><section class="fact"><h2 class="h2">Why it works</h2>' + ideaWhy(i) + '</section></div>' };
  };
  AFTER.idea = function (el, o) { var l = lookOf(whose(o.id)); hero(l); room(l); };
  // “Help me choose” comes before Save, so the moment is still the sentence you’re writing.
  function whose(id) { return id === 'draft' ? asMoment() : byId(id); }
  // How to do what you’ve picked, if there’s an idea from research for it that fits this feeling. The one you were shown comes first.
  function howFor(m) {
    var had = ui.how && ui.how.id === m.id ? ui.how.t : '', l = D.ideaOf(m.tried, m, D.night(m.ts));
    return l.filter(function (i) { return i.title === had; })[0] || l[0] || null;
  }
  // What your own diary says about an idea, then the steps.
  function ideaHow(i, m) { var r = D.yours(data, i.did, m), did = esc(D.past(i.did, 'you')), when = r.near ? 'when you felt ' + esc(r.name) : 'with other feelings'; return (r.m ? '<p style="margin-top:12px">' + (r.n ? 'For you: ' + when + ', you felt better ' + (r.m === 1 ? 'the one time you ' : r.n + ' of ' + r.m + ' times after you ') + did + '.' : when.charAt(0).toUpperCase() + when.slice(1) + ', you ' + did + ' ' + times(r.m) + ', and it didn’t help then.') + '</p>' : '') + '<ol class="steps">' + i.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' + (i.caution ? '<p class="small" style="margin-bottom:16px">' + esc(i.caution) + '</p>' : ''); }
  function ideaWhy(i) { return '<p>' + esc(i.why) + '</p><p class="small" style="margin-top:5px">' + RES[i.evidence] + ': ' + esc(i.source) + '</p>'; }
  function nextIdea(o) {
    // Late at night only quiet things, whatever the answer was.
    var m = Object.assign({}, whose(o.id), { ts: now() }), seen = o.seen || [], all = D.sorted(data, m, o.can, late22()), pool = all.filter(function (i) { return seen.indexOf(i.title) < 0; }), p = D.planFor(data, m), mine = p && !seen.length && all.filter(function (i) { return i.did === p.did; })[0];
    var i = mine || pool[0] || all[0]; return { id: o.id, can: o.can, idea: i, own: !!mine, seen: pool.length ? seen.concat(i.title) : [i.title], keepBack: true };
  }
  // ---------- Good to know ----------
  // On Today it's one sentence. Pressed, it says the rest: what you could do, what your own diary says, and how we know.
  function card(e) { return '<button class="tip" data-do="know" data-id="' + esc(e.id) + '"><span class="small">Good to know</span>' + esc(N.by[e.k].say) + '</button>'; }
  // had: the notes that came up for you. Those say when that was.
  function tipList(l, had) { return '<div class="lines">' + l.map(function (n) { var e = (had || []).filter(function (x) { return x.k === n.id; })[0]; return '<button class="tip" data-do="know" ' + (e ? 'data-id="' + esc(e.id) + '"' : 'data-v="' + n.id + '"') + '>' + esc(n.say) + '</button>'; }).join('') + '</div>'; }
  function tipPage(n, e, m) {
    var t = today(), near = !!m && open(D.of(m)), w = m && D.wordOf(m.word).say, own = m && D.lately(data, m), hp = m && D.hard(m) && D.helped(data, m), b = '', y = D.addDays(near ? D.of(m) : t, -1), up = n.go === 'lighter' && D.lighter(data, m || { ts: now() }), does = near && [].concat(n.idea || []).filter(function (x) { return D.tipFits(x, m, now()); })[0];
    if (does) b = '<button class="other" data-do="knowidea" data-id="' + m.id + '" data-v="' + esc(does) + '">' + esc(does) + '</button>'; else if (n.go === 'write' && near) b = '<button class="other" data-do="knowwrite" data-id="' + m.id + '">Write it down</button>'; else if (up) b = '<button class="other" data-do="day" data-key="' + D.of(up) + '">Show me a lighter moment</button>'; else if (n.go === 'yesterday' && D.any(data, y)) b = '<button class="other" data-do="day" data-key="' + y + '">' + (y === t ? 'Look at today' : y === D.addDays(t, -1) ? 'Look at yesterday' : 'Look at the day before') + '</button>';
    ui.tip = { k: n.id, id: e ? e.id : '' };
    return '<h2 class="h2">Good to know</h2>' + (m ? '<p class="small">' + (near ? whenText(m.ts) : 'On ' + dateText(D.of(m))) + ' ' + html(D.feelParts(m.word, 'you', true).concat(D.aboutParts(m.about, 'you', m.word))).replace(/^You/, 'you') + '.</p>' : '') + '<p class="tipsay">' + esc(n.say) + '</p>' + (n.more ? '<p>' + esc(n.more) + '</p>' : '') +
      '<h3>What you could do</h3><p>' + esc(n.act) + '</p>' + (n.care ? '<p class="small" style="margin-top:6px">' + esc(n.care) + '</p>' : '') + (b ? '<div class="stack" style="margin-top:12px">' + b + '</div>' : '') +
      (own || hp ? '<h3>From your diary</h3>' + (own ? '<p>You’ve felt ' + esc(own.name) + ' ' + times(own.n) + (age() < 57 ? ' so far' : ' in eight weeks') + (own.m > 1 ? ', ' + (own.m === own.n ? 'each time' : own.m + ' of them') + esc(D.aboutParts([own.about], 'you', m.word).map(function (p) { return p.t; }).join('')) : '') + '.</p>' : '') + (hp ? '<p' + (own ? ' style="margin-top:6px"' : '') + '>' + helpText(hp, m) + '</p>' : '') : '') +
      '<h3>How we know</h3><p class="soft">' + esc(n.why) + '</p><p class="small" style="margin-top:6px">' + RES[n.sure] + ': ' + n.src.map(function (s) { return '<a class="link in" target="_blank" rel="noopener" href="' + esc(s[1]) + '">' + esc(s[0]) + '</a>'; }).join(', ') + '</p>' + (e ? '<div class="tipend"><p class="small">You’ll find it again on Me.</p><button class="link" data-do="knowno">Not for me</button></div>' : '');
  }
  V.know = function (o) {
    var had = D.tips(data), f = o.f, g = f && C.GROUP[f], by = function (e) { return N.by[e.k]; }, l = f && D.notesFor(f);
    if (f) return { cls: 'long', html: bar(BACK) + '<div class="mini mid" data-ball="hero"></div><h1 class="h" style="margin-top:6px">' + esc(g.name) + '</h1><p class="soft">Good to know</p><div class="facts"><section class="fact">' + tipList(l.own, had) + '</section><section class="fact"><h2 class="h2">' + (g.hard || f === 'mixed' ? 'With any hard feeling' : 'With any good feeling') + '</h2>' + tipList(l.any, had) + '</section></div>' };
    return { cls: 'long', html: bar(BACK) + '<h1 class="h" style="margin-top:14px">Good to know</h1><p class="soft">Short notes from research. Each one says what you could do and how we know.</p><div class="facts">' + (had.length ? '<section class="fact"><h2 class="h2">Came up for you</h2>' + tipList(had.slice(0, o.all ? 999 : 4).map(by), had) + (had.length > 4 && !o.all ? '<button class="link strong" data-do="knowmore">Show all ' + had.length + '</button>' : '') + '</section>' : '') +
      '<section class="fact"><h2 class="h2">By feeling</h2><div class="stack rows two">' + Object.keys(C.GROUP).map(function (k) { return '<button class="other" data-do="knowall" data-v="' + k + '">' + pic(groupLook(k), 30) + '<span>' + esc(C.GROUP[k].name) + '</span></button>'; }).join('') + '</div></section></div>' };
  };
  AFTER.know = function (el, o) { var l = o.f ? groupLook(o.f) : dayLook(); if (o.f) { S.day.a.set(0); hero(l); } room(l); };

  V.safe = function () { return { cls: 'long', html: bar('<span></span>') + '<div class="mini left" data-ball="hero"></div><h1 class="h">Sometimes when people feel this hopeless, they have thoughts of ending their life. Are you having thoughts like that?</h1><div class="stack" style="margin-top:28px"><button class="other" data-do="safeyes">Yes</button><button class="other" data-do="safeyes">I’m not sure</button><button class="other" data-do="safeno">No</button></div>' }; };
  AFTER.safe = function (el, o) { var m = o.id && byId(o.id), l = m ? lookOf(m) : lookAt(74, 24, 0); hero(l); room(l); };

  // ---------- The evening ----------
  V.evening = function (o) {
    var d = ui.eve = ui.eve || eveOf(today()), then = d.key !== today(), list, out;
    if (!o.step) {
      // What you often did comes first, also when you added it yourself.
      var used = D.count(Object.keys(data.days).map(function (k) { return data.days[k]; }), function (x) { return x.acts; }), base = C.EVENING.concat(Object.keys(used).filter(function (a) { return C.EVENING.indexOf(a) < 0; })).filter(function (a) { return D.offered('did', a) && (then || late22() || ['late', 'bedtime', 'bed'].indexOf(a) < 0); }).sort(function (a, b) { return (used[b] ? used[b].length : 0) - (used[a] ? used[a].length : 0); }); list = d.acts.concat(base.filter(function (a) { return d.acts.indexOf(a) < 0; })).slice(0, Math.max(8, d.acts.length)); if (ui.eveList) list = ui.eveList.concat(list.filter(function (a) { return d.acts.indexOf(a) >= 0 && ui.eveList.indexOf(a) < 0; })); ui.eveList = list;
      out = '<h1 class="h">What else did you do ' + (then ? 'yesterday' : 'today') + '?</h1><div class="chips" style="margin-top:20px">' + list.map(function (a) { return '<button class="chip" data-do="act" data-v="' + a + '" aria-pressed="' + (d.acts.indexOf(a) >= 0) + '">' + esc(D.past(a, 'I')) + '</button>'; }).join('') + '<button class="chip aside" data-do="moreacts">More</button></div>';
      return { cls: 'long', html: bar('<button class="link" data-do="evecancel">Cancel</button>') + '<div class="mini tall" data-ball="hero"></div>' + out + '<div class="foot stick"><button class="main" data-do="evenext">' + (d.quick ? 'Save' : 'Next') + '</button></div>' };
    }
    list = eveList();
    return { cls: 'long', html: bar('<button class="link" data-do="eveback">Back</button>') + '<div class="mini tall" data-ball="hero"></div><h1 class="me sent long" id="glad" style="min-height:2.72em" aria-live="polite">' + gladLine() + '</h1><div class="chips" style="margin-top:16px">' + list.map(function (a) { return '<button class="chip" data-do="like" data-v="' + esc(a) + '" aria-pressed="' + (d.like.indexOf(a) >= 0) + '">' + esc(D.past(a, 'I')) + '</button>'; }).join('') + '</div><p class="small" style="margin-top:14px">You can also leave it empty.</p><div class="foot stick"><button class="main" data-do="evesave">Save</button></div>' };
  };
  // From the page of a day (back). Before the evening it's only one step, and the evening can still be looked back at later (quick).
  function eveOf(k, back) { var d = D.day(data, k); return { key: k, acts: d.acts.slice(), like: d.like.slice(), back: !!back, quick: !!back && k === today() && !d.done && !D.evening(data, now(), 18) }; }
  // The second step is a sentence you finish. Every answer is something you did, so it always fits after “I”. It fills in as you choose, like the check-in.
  function gladLine(last) {
    var all = eveList(), l = ui.eve.like.filter(function (a) { return all.indexOf(a) >= 0; });
    return (ui.eve.key === today() ? 'Today I’m glad I ' : 'I’m glad I ') + (l.length ? D.didParts(l, 'I').map(function (p, i) { return p.k ? '<span class="k' + (l[i / 2] === last ? ' new' : '') + '" role="button" tabindex="0" data-do="like" data-v="' + esc(l[i / 2]) + '" aria-label="' + esc(p.t) + '. Take it out">' + esc(p.t) + '</span>' : esc(p.t); }).join('') + '.' : glue('<span class="slot none on" role="img" aria-label="blank"></span>.'));
  }
  // What you added, and what you did in that day's moments, as far as it can follow “I’m glad I”: not “said yes when I meant no”, and never worrying words of your own.
  function eveList() { var l = ui.eve.acts.slice(); D.onDay(data, ui.eve.key).forEach(function (m) { (m.did || []).forEach(function (a) { if (l.indexOf(a) < 0) l.push(a); }); }); return l.filter(D.example); }
  AFTER.evening = function () { var l = mixLook(D.onDay(data, ui.eve.key)); hero(l); room(l); };

  // ---------- The week ----------
  // Always the last seven days, so there is something to see on a Monday too.
  function weekKeys() { var a = []; for (var i = 6; i >= 0; i--) a.push(D.addDays(today(), -i)); return a; }
  function weekLine(g, all) {
    var t = D.most(g), n = function (i) { return t[i] ? g[t[i]].length : 0; }, say = function (i) { return D.nameFor(g[t[i]], t[i], true); }, felt = function (i) { return (t[i] === 'mixed' ? 'had ' : 'felt ') + say(i); }, top = t.filter(function (x) { return g[x].length === n(0); }).length;
    if (n(0) === all) return 'You ' + felt(0) + ' this week.'; if (n(0) / all > 0.5) return 'You mostly ' + felt(0) + ' this week.';
    if (n(2) < n(1) && (n(0) + n(1)) / all >= 0.6) return 'You mostly ' + felt(0) + ' or ' + (t[0] !== 'mixed' && t[1] !== 'mixed' ? say(1) : felt(1)) + ' this week.';
    // Feelings that came up equally often are all named, or none of them.
    return top > 3 ? 'A mixed week, with a bit of everything.' : 'A mixed week. ' + D.cap(D.join([0, 1, 2].slice(0, top).map(say))) + ' came up most.';
  }
  V.week = function (o) {
    var ks = weekKeys(), ms = data.moments.filter(function (m) { var k = D.of(m); return k >= ks[0] && k <= ks[6]; }), step = o.step || 0, body;
    if (step === 0) {
      var g = D.count(ms, D.fam), heavy = ks.filter(function (k) { var l = D.onDay(data, k); return l.length && l.filter(D.hard).length / l.length > 0.5; }).map(function (k) { return DAYS[D.weekday(k)]; });
      var lighter = ks.filter(function (k) { var l = D.onDay(data, k); return l.length && l.filter(D.light).length / l.length >= 0.5; }).map(function (k) { return DAYS[D.weekday(k)]; }), were = function (l) { return D.join(l) + (l.length === 1 ? ' was' : ' were'); };
      body = '<div class="weekrow"><div class="week" aria-hidden="true">' + ks.map(function (k) { return '<span>' + 'SMTWTFS'[D.weekday(k)] + '</span>'; }).join('') + '</div><div class="cells">' + ks.map(function (k) { return '<span class="cell' + (D.any(data, k) ? '' : ' none') + '" data-key="' + k + '"></span>'; }).join('') + '</div></div><h1 class="me big" style="margin-top:26px">' + (ms.length ? weekLine(g, ms.length) + (heavy.length > 3 ? ' Most days were hard.' + (lighter.length ? ' ' + were(lighter) + ' lighter.' : '') : heavy.length ? ' ' + were(heavy) + ' harder.' : '') : 'Nothing saved this week, and that’s fine.') + '</h1><p class="soft" style="margin-top:12px">' + ms.length + (ms.length === 1 ? ' moment' : ' moments') + ' from ' + dateText(ks[0]) + ' to ' + dateText(ks[6]) + '</p>';
    } else if (step === 1) {
      var ended = ms.filter(function (m) { return D.hard(m) && m.after; }), best = D.count(ended.filter(function (m) { return m.after === 'lighter'; }), function (m) { return m.did; }), b = D.most(best).filter(D.example)[0], lift = D.count(ms.filter(D.light), function (m) { return m.about; }), li = D.most(lift).filter(function (x) { return x !== 'none' && !D.shy('about', x); })[0], heavyR = D.count(ms.filter(D.hard), function (m) { return m.about; }), he = D.most(heavyR).filter(function (x) { return x !== 'none' && !D.shy('about', x); })[0], rows = '';
      var line = function (t, id, l, x) { rows += '<section class="fact"><p class="soft">' + t + '</p><p class="me big" style="margin:4px 0 10px">' + x + '</p><div class="beads">' + l.map(function (m) { return pic(lookOf(m), 22); }).join('') + '<span>' + D.cap(times(l.length)) + '</span></div></section>'; };
      // Once is not a finding. It can still be a good memory.
      if (li && li === he && lift[li].length > 1 && heavyR[he].length > 1) { var bo = lift[li].concat(heavyR[he]).sort(function (a, b) { return a.ts - b.ts; }); rows += '<section class="fact"><p class="soft">Went both ways</p><p class="me big" style="margin:4px 0 10px">' + esc(D.cap(D.fill(D.aboutOf(li).noun, 'I'))) + '</p><div class="beads">' + bo.map(function (m) { return pic(lookOf(m), 22); }).join('') + '<span>Lifted me ' + times(lift[li].length) + ', weighed on me ' + times(heavyR[he].length) + '</span></div></section>'; li = he = null; }
      if (li && lift[li].length > 1) line('Lifted me', li, lift[li], esc(D.cap(D.fill(D.aboutOf(li).noun, 'I')))); if (he && heavyR[he].length > 1) line('Weighed on me', he, heavyR[he], esc(D.cap(D.fill(D.aboutOf(he).noun, 'I'))));
      if (b && best[b].length > 1) line('Then I felt better', b, best[b], 'I ' + esc(D.past(b, 'I'))); else if (b) { var one1 = best[b][best[b].length - 1]; rows += '<section class="fact"><p class="soft">Good to remember</p><p class="me big" style="margin:4px 0 10px">' + onDay(one1.ts) + ' I ' + esc(D.past(b, 'I')) + ', and then I felt better.</p><div class="beads">' + pic(lookOf(one1), 22) + '</div></section>'; }
      body = '<h1 class="h">What stood out</h1><div class="facts">' + (rows || '<p class="soft">Not enough moments yet to say.</p>') + '</div>';
    } else {
      var c = D.count(data.moments.filter(D.light), function (m) { return m.about; }), l = D.most(c).filter(function (x) { return (C.MORE.indexOf(x) >= 0 || D.aboutOf(x).own) && D.offered('about', x); }).slice(0, 4), acts = data.lines.filter(function (x) { return x.side === 'like' && x.key && !x.old && D.holds(x.key.split(':')[1], ''); }).map(function (x) { var a = D.didOf(x.key.split(':')[1]); return a.own ? D.past(a.id, 'I') : D.ing(D.fill(a.now, 'I')); }), opts = l.map(function (x) { return D.fill(D.aboutOf(x).noun, 'I'); }).concat(acts); var any = !opts.length; if (any) opts = ['time outdoors', 'time with friends', 'rest'];
      body = '<h1 class="h">What would you like more of next week?</h1><p class="soft" style="margin-top:6px">' + (any ? 'Small things count too.' : 'Things that have lifted you before.') + '</p><div class="chips" style="margin-top:20px">' + opts.map(function (x) { return '<button class="chip" data-do="nextweek" data-v="' + esc(x) + '" aria-pressed="' + (ui.next === x) + '">' + esc(x) + '</button>'; }).join('') + '</div>';
    }
    return { cls: 'long', html: bar('<button class="link" data-do="' + (step ? 'weekback' : 'weekend') + '">' + (step ? 'Back' : 'Close') + '</button>', '<span class="small">' + (step + 1) + ' of 3</span>') + '<div class="mini ' + (step ? 'mid' : 'tall') + '" data-ball="hero" style="margin:6px 0 ' + (step ? 20 : 14) + 'px"></div><div class="wk" style="flex:1 0 auto">' + body + '</div><div class="foot stick"><button class="main" data-do="' + (step === 2 ? 'weekend' : 'weeknext') + '">' + (step === 2 ? 'Done' : 'Next') + '</button></div>' };
  };
  AFTER.week = function (el, o) {
    var ks = weekKeys(), l = mixLook(data.moments.filter(function (m) { return ks.indexOf(D.of(m)) >= 0; })); hero(l); room(l);
    if (o.step) { S.fa.to(0, 120); return; }
    fill(); S.fieldOn = true; weekPlace(S.fa.v < 0.05 || S.still); S.fa.to(1, 60);
  };
  // The balls of the week lie behind the page, so they're put back on their days whenever the page moves or changes its size.
  function weekPlace(now) {
    var el = $('.view:not(.out)'), at = {}, r = 20; el.style.setProperty('--ch', Math.min(60, el.clientWidth / 7) + 'px');
    $$('.cell', el).forEach(function (c) { var b = c.getBoundingClientRect(); at[c.dataset.key] = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; r = Math.min(b.width, b.height) * 0.42; }); S.field.toDays(at, r, now);
  }

  // ---------- Panels ----------
  // The title and Close stay at the top while the rest scrolls.
  function panel(h) { var d = $('#panel'), t0 = (h.match(/^<h2[\s\S]*?<\/h2>/) || [''])[0]; d.innerHTML = '<header class="ptop">' + t0 + '<button class="link close" data-do="shut">Close</button></header>' + h.slice(t0.length); if (!d.open) d.showModal(); ui.at = performance.now(); guard(); d.scrollTop = 0; var t = $('h2', d); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  function shut() { var d = $('#panel'); if (d.open) { d.close(); ui.at = performance.now(); } }
  function allActs(id, kind) {
    var plan = id === 'draft' && ahead();
    var sh = kind === 'day' ? ['day', 'care', 'people', 'do', 'with', 'good', 'away'] : kind === 'good' ? ['good', 'care', 'people'] : ['do', 'care', 'with', 'people', 'away', 'on'], mine = data.mine.did.map(function (x) { return x.id; }).filter(function (x) { return D.offered('did', x); });
    var out = '<h2 class="h2">' + (plan ? 'What I’ll do' : 'What I did') + '</h2>'; if (mine.length) out += '<h3>My own</h3><div class="chips">' + mine.map(function (x) { return chipAct(x, plan); }).join('') + '</div>';
    if (plan) sh = sh.filter(function (s) { return C.AHEAD[s]; });
    sh.forEach(function (s) { out += '<h3>' + (plan ? C.AHEAD[s] : C.SHELF.filter(function (x) { return x[0] === s; })[0][1]) + '</h3><div class="chips">' + C.DID.filter(function (d) { return plan ? (d[3] === s || (C.AHEADTOO[s] || []).indexOf(d[0]) >= 0) && C.COSTS.indexOf(d[0]) < 0 : d[3] === s && (kind !== 'day' || d[4].indexOf('d') >= 0); }).map(function (d) { return chipAct(d[0], plan); }).join('') + '</div>'; });
    ui.actFor = id; panel(out + '<h3>Something else</h3>' + ownForm(plan ? 'will' : 'did', plan ? 'Now I’ll…' : 'Write your own').replace('margin-top:14px', ''));
  }
  function chipAct(x, plan) { return '<button class="chip" data-do="panelact" data-v="' + esc(x) + '">' + esc((plan ? D.now : D.past)(x, 'I')) + '</button>'; }
  function takeAct(x) {
    var id = ui.actFor; shut(); if (id === 'draft' ? !draft : id === 'eve' ? !ui.eve : !byId(id)) return;
    if (id === 'draft') { if (ahead() ? draft.will !== x : draft.did.indexOf(x) < 0) A.pick({ dataset: { v: x } }); } else if (id === 'eve') { if (ui.eve.acts.indexOf(x) < 0) ui.eve.acts.push(x); go('evening', { keepBack: true }); } else A.did({ dataset: { id: id, v: x } });
  }
  var A = {
    // A note that has been opened isn't new any more.
    know: function (b) { var e = data.know.filter(function (x) { return x.id === b.dataset.id; })[0], n = N.by[e ? e.k : b.dataset.v], m = e && byId(e.m); if (!n) return; if (e) { ui.know = { id: e.id, at: now() }; if (!e.seen) { e.seen = true; save(); } } panel(tipPage(n, e, m)); },
    knowall: function (b) { var f = b.dataset.v; shut(); if (ui.view === 'know') trail.push({ view: 'know', o: ui.o }); go('know', f ? { f: f } : {}); }, knowmore: function () { var y = $('.view:not(.out)').scrollTop; go('know', { all: true, keepBack: true }); $('.view:not(.out)').scrollTop = y; },
    knowno: function () { var e = data.know.filter(function (x) { return x.id === ui.tip.id; })[0]; shut(); if (!e) return; e.no = true; save(); knew(); toast('Okay. It won’t come up again.', 'knowyes', 'Undo'); }, knowyes: function () { var e = data.know.filter(function (x) { return x.id === ui.tip.id; })[0]; $('#toast').classList.remove('on'); if (e) { delete e.no; ui.know = { id: e.id, at: now() }; save(); knew(); } },
    knowidea: function (b) { var m = byId(b.dataset.id), i = C.IDEAS.filter(function (x) { return x.title === b.dataset.v; })[0]; shut(); if (m && i) go('idea', { id: m.id, can: 'y', idea: i, seen: [i.title] }); }, knowwrite: function (b) { A.edit(b); if (draft) A.note(); },
    // Today: how the day has felt. Me: everything. Pressed once more, both lead back to the sphere.
    home: function () { if (ui.view !== 'today') go('today', { keepBack: true }); }, today: function () { if (lit(ui.view, ui.o) === 'today') A.home(); else go('day', { key: today(), tab: true }); }, me: function () { if (ui.view === 'me') { A.home(); return; } ui.last = today(); go('me', { keepBack: true }); }, back: back, shut: shut, help: function () { shut(); go('help'); },
    plus: function (b, f) { start(); choose(b, f); },
    // Back to where you were. On the pages with the day's sphere the ball turns into it again.
    cancel: function () { var was = draft && draft.id && byId(draft.id), w = was ? { view: 'day', o: { key: D.of(was) } } : ui.from || { view: 'today' }; draft = ui.from = null; if (w.view !== 'me' && S.now.a.v > 0.3) takeOver(S.day, S.now); else S.now.a.to(0, 160); go(w.view, Object.assign({}, w.o, { keepBack: true, join: null, from: null, at: null })); },
    word: function (b) { pickWord(b.dataset.v); }, allwords: function () { var part = function (t, f) { return '<h3>' + t + '</h3><div class="chips">' + C.FEEL.filter(f).map(function (w) { return '<button class="chip" data-do="panelword" data-v="' + w[0] + '">' + w[0] + '</button>'; }).join('') + '</div>'; }; panel('<h2 class="h2">How are you?</h2>' + part('Not good', function (w) { return w[1] < 38; }) + part('In between', function (w) { return w[1] >= 38 && w[1] < 60; }) + part('Good', function (w) { return w[1] >= 60; })); },
    panelword: function (b) { shut(); if (!draft) return; var w = C.word[b.dataset.v]; draft.p = w.p; draft.e = w.e; draft.moved = true; pickWord(b.dataset.v); },
    backcheck: function (b, f) { choose(b, f); },
    // Skipping what you did means: don't ask me later either. Just saving leaves it open.
    skip: function () { if (draft.slot === 'did') draft.skip = true; draft.slot = draft.slot === 'about' ? 'did' : ''; sentence(); options(); },
    slot: function (b) { var k = b.dataset.v, full = k === 'did' ? draft.did.length || draft.will : draft[k] && draft[k].length; draft.slot = draft.slot === k && full ? '' : k; sentence(); options(); },
    // The switch above the answers: what I did, or what I’ll do. Only one thing is planned at a time: that’s easier to really do.
    past: function () { if (ahead()) A.flip(); }, notyet: function () { if (!ahead()) A.flip(); }, flip: function () { Object.assign(draft, turned()); buzz(6); sentence(); options(); },
    // “Can you do anything about it?” isn’t asked late at night, because then the answer is sleep, and not when there’s nothing to act on. a: any answer.
    helpme: function () { trail = [{ view: 'say', o: {} }]; S.now.a.to(0, 160); go('idea', late22() ? nextIdea({ id: 'draft', can: 'n' }) : D.asks(asMoment()) ? { id: 'draft', keepBack: true } : nextIdea({ id: 'draft', can: 'a' })); },
    more: function () { if (draft.slot === 'about') options(true); else if (draft.slot === 'feel') A.allwords(); else allActs('draft', D.light(draft) ? 'good' : 'hard'); },
    pick: function (b) {
      var k = draft.slot, v = b.dataset.v; buzz(6); if (k === 'feel') { draft.word = v; var w = C.word[v]; draft.p = w.p; draft.e = w.e; draft.slot = draft.about.length ? '' : 'about'; AFTER.say(); sentence('feel'); place(); return; }
      if (k === 'did' && ahead()) { var on = draft.will !== v; draft.will = on ? v : null; draft.how = ''; if (on) { draft.skip = false; draft.slot = ''; } sentence(on ? 'did' : ''); options(); return; }
      var l = draft[k], i = l.indexOf(v), was = l.length; if (i >= 0) l.splice(i, 1); else { if (v === 'none' || l[0] === 'none') l.length = 0; if (l.length > 1) l.pop(); l.push(v); }
      if (!was && i < 0) draft.slot = k === 'about' && !draft.did.length && !draft.will ? 'did' : ''; sentence(i < 0 ? k : ''); options();
    },
    addown: function (b) {
      var f = b.closest('.own'), k = f.dataset.form, i = $('input', f), id = addOwn(k === 'about' ? 'about' : 'did', i.value, k === 'plan' || k === 'will'); if (!id) { i.focus(); return; } i.value = '';
      if (k === 'did' || k === 'will') takeAct(id); else if (k === 'plan') { ui.plan.did = id; planText(); } else if (draft.about.indexOf(id) < 0) A.pick({ dataset: { v: id } }); else options();
    },
    dafter: function (b) { draft.after = draft.after === b.dataset.v ? null : b.dataset.v; options(); }, note: function () { draft.noting = true; options(); $('#note').focus(); },
    when: function () {
      var t = today(), y = D.addDays(t, -1), h = new Date(now()).getHours(), o = [['Now', '']], p = [['this morning', 9], ['at noon', 12], ['this afternoon', 15], ['this evening', 19]]; p.forEach(function (x) { if (D.dayAt(t, x[1]) < now() - 36e5) o.push([D.cap(x[0]), D.dayAt(t, x[1])]); }); [['Yesterday morning', 9], ['Yesterday afternoon', 15], ['Yesterday evening', 20]].forEach(function (x) { o.push([x[0], D.dayAt(y, x[1])]); });
      // At one in the morning the day before isn't over yet, and “last night” is only two hours ago.
      o.push(['Last night', D.dayAt(h < 4 ? t : y, 23)]);
      panel('<h2 class="h2">When was it?</h2><p class="small" style="margin-bottom:14px">You can go back to yesterday, not further.</p><div class="chips">' + o.map(function (x) { return '<button class="chip" data-do="setwhen" data-v="' + x[1] + '" aria-pressed="' + (String(draft.ts || '') === String(x[1])) + '">' + x[0] + '</button>'; }).join('') + '</div>');
    },
    // Something from earlier isn’t about now any more, so what you did is asked in the past.
    setwhen: function (b) { draft.ts = +b.dataset.v || null; if (draft.ts && draft.will) { draft.will = null; draft.slot = 'did'; } shut(); $('#when').textContent = whenLabel(); sentence(); options(); },
    save: function () {
      if (!draft) return; var n = $('#note'), w = $('#opts #own'), own = w && addOwn('about', w.value); if (n) draft.note = n.value.trim(); if (own && draft.about.indexOf(own) < 0) draft.about = draft.about.slice(0, 1).concat(own);
      var had = draft.id && byId(draft.id), was = had ? D.alarms(had) : [], m = had || { id: 'm' + now().toString(36) + Math.random().toString(36).slice(2, 5), ts: draft.ts || now() }; if (!m.at) m.at = K.wall(m.ts);
      var will = ahead() ? draft.will : null, once = will && C.ATONCE.indexOf(will) >= 0;
      Object.assign(m, { p: Math.round(draft.p), e: Math.round(draft.e), word: draft.word, about: draft.about.slice(), did: once ? [will] : draft.did.slice(), after: D.hard(draft) && draft.did.length ? draft.after : null, note: (draft.note || '').trim() }); if (will && !once) m.tried = will; else if (had && draft.will && m.did.length) m.tried = null; ui.how = will && draft.how ? { id: m.id, t: draft.how } : null; if (draft.skip && !m.did.length) m.closed = true; if (!had) data.moments.push(m);
      var k = D.of(m), edit = !!had, ask = D.heavy(m) && (!m.asked || more(m, was)); ui.fresh = !edit && !draft.ts && !D.heavy(m) && !m.did.length && !m.tried && !m.closed && D.planFor(data, m) ? m.id : null; if (ask) worried(m); else if (!edit && !draft.ts) D.learn(data, m, now()); ui.seen = false; draft = null; var kept = save(); if (kept) tell('Saved. ' + D.plain(D.moment(m, 'I', true)));
      if (ask) { S.now.a.to(0, 160); go('safe', { id: m.id, keepBack: true }); return; }
      if (edit || k !== today()) { S.now.a.to(0, 160); go('day', { key: k, keepBack: true }); } else go('today', { join: m.id, keepBack: true });
    },
    remove: function () { if (!draft) return; var m = byId(draft.id), k = m ? D.of(m) : today(); data.moments = data.moments.filter(function (x) { return x !== m; }); ui.gone = m; draft = null; save(); S.now.a.to(0, 160); go('day', { key: k, keepBack: true }); toast('Deleted.', 'undo', 'Undo'); },
    undo: function () { if (ui.gone) { data.moments.push(ui.gone); var k = D.of(ui.gone); ui.gone = null; save(); $('#toast').classList.remove('on'); go('day', { key: k, keepBack: true }); } },
    edit: function (b) { var m = byId(b.dataset.id); shut(); if (!m) return; if (!open(D.of(m))) { go('day', { key: D.of(m), keepBack: true }); return; } start({ id: m.id, p: m.p, e: m.e, moved: true, word: m.word, about: m.about.slice(), did: m.did.slice(), will: D.trying(m) && !m.did.length ? m.tried : null, after: m.after, note: m.note, slot: '', ts: null }); go('say', { keepBack: true }); },
    addto: function (b, f) { if (!open(b.dataset.key)) { go('day', { key: b.dataset.key, keepBack: true }); return; } start({ ts: b.dataset.key === today() ? null : D.dayAt(b.dataset.key, 15) }); choose(b, f); },
    // Today
    letbe: function () { told(ui.fresh); ui.fresh = null; if (ui.view !== 'today') { go('today', { keepBack: true }); return; } swap('#one', '<p class="soft">Then it can be there. Feelings come and go.</p>'); setTimeout(function () { if (ui.view === 'today') swap('#one', one()); }, 3200); },
    how: function (b) { var m = byId(b.dataset.id), i = m && howFor(m); if (i) panel('<h2 class="h2">' + esc(i.title) + '</h2><p class="small">' + esc(i.time) + '</p>' + ideaHow(i, m) + '<h3>Why it works</h3>' + ideaWhy(i)); }, safeyes: function () { trail = [{ view: 'today' }]; go('help', { keepBack: true, hard: true }); }, numbers: function () { go('help', { hard: true }); }, cared: function (b) { var m = byId(b.dataset.id); if (m) m.cared = true; if (data.care) data.care.done = true; save(); swap('#one', one()); }, safeno: function () { go('today', { keepBack: true }); },
    can: function (b) { go('idea', nextIdea({ id: ui.o.id, can: b.dataset.v })); }, another: function () { go('idea', nextIdea(ui.o)); },
    try: function () { if (ui.o.id === 'draft') { draft.will = ui.o.idea.did; draft.how = ui.o.idea.title; draft.past = draft.skip = false; draft.slot = ''; back(); return; } var m = byId(ui.o.id); m.tried = ui.o.idea.did; told(m.id); ui.fresh = null; save(); go('today', { keepBack: true }); answer('Okay. You can say how it went later.'); },
    planyes: function (b) { var m = byId(b.dataset.id), p = D.planFor(data, m); m.tried = p.did; told(m.id); ui.fresh = null; save(); answer('Okay. You can say how it went later.'); },
    did: function (b) { var m = byId(b.dataset.id), v = b.dataset.v, was = D.alarms(m), bad; if (D.trying(m) && v === m.tried) { m.did = m.did.concat(v); m.after = null; } else m.did = [v]; if (ui.fresh === m.id) ui.fresh = null; told(m.id); bad = more(m, was); if (bad) worried(m); save(); buzz(6); if (bad) go('safe', { id: m.id, keepBack: true }); else swap('#one', one()); }, moredid: function (b) { allActs(b.dataset.id, 'hard'); }, untried: function (b) { var m = byId(b.dataset.id); ui.no = { id: m.id, v: m.tried }; m.tried = null; told(m.id); save(); swap('#one', one()); },
    after: function (b) { byId(b.dataset.id).after = b.dataset.v; told(b.dataset.id); save(); buzz(6); ui.seen = false; dot(); answer('Saved.'); setTimeout(function () { if (ui.view === 'today') swap('#one', one()); }, 1300); }, close: function (b) { byId(b.dataset.id).closed = true; told(b.dataset.id); save(); swap('#one', one()); },
    day: function (b) { var k = b.dataset.key, f = null; ui.last = k; if (ui.view === 'me') { var r = b.getBoundingClientRect(); f = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: cellR(r.height) }; } if (ui.view === 'day') trail.push({ view: 'day', o: ui.o }); go('day', { key: k, from: f, keepBack: ui.view === 'day' }); },
    evening: function () { ui.eve = ui.eveList = null; go('evening', { keepBack: true }); },
    evechange: function (b) { var k = b.dataset.key; if (!open(k)) { go('day', { key: k, keepBack: true }); return; } ui.eveList = null; ui.eve = eveOf(k, true); go('evening', { keepBack: true }); }, noevening: function () { var t = today(); told(''); data.days[t] = Object.assign(D.day(data, t), { done: true }); save(); swap('#one', one()); }, evecancel: function () { var k = ui.eve && ui.eve.back ? ui.eve.key : ''; ui.eve = null; go(k ? 'day' : 'today', { key: k, keepBack: true }); }, eveback: function () { go('evening', { keepBack: true }); }, evenext: function () { if (eveList().length && !ui.eve.quick) go('evening', { step: 1, keepBack: true }); else A.evesave(); },
    act: function (b) { var l = ui.eve.acts, i = l.indexOf(b.dataset.v); if (i < 0) l.push(b.dataset.v); else l.splice(i, 1); b.setAttribute('aria-pressed', i < 0); buzz(6); }, like: function (b) { var v = b.dataset.v, l = ui.eve.like, i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); $$('.chip[data-do=like]').forEach(function (x) { if (x.dataset.v === v) x.setAttribute('aria-pressed', i < 0); }); $('#glad').innerHTML = gladLine(i < 0 && v); buzz(6); }, moreacts: function () { allActs('eve', 'day'); }, panelact: function (b) { takeAct(b.dataset.v); },
    evesave: function () { var l = eveList(), e = ui.eve, old = D.day(data, e.key).acts, bad = e.acts.some(function (a) { return old.indexOf(a) < 0 && D.shy('did', a); }); data.days[ui.eve.key] = Object.assign({}, D.day(data, ui.eve.key), { acts: ui.eve.acts, like: ui.eve.like.filter(function (x) { return l.indexOf(x) >= 0; }) }, e.quick ? {} : { done: true, picked: true }); if (!e.back) told(''); if (bad) worried(); ui.eve = null; ui.seen = false; var ok = save(); buzz(12); if (bad) { go('safe', { keepBack: true }); return; } if (e.back) { go('day', { key: e.key, keepBack: true }); if (ok) toast('Saved.'); return; } go('today', { keepBack: true }); answer('Saved. Have a quiet evening.'); },
    // Me
    tab: function (b) { ui.tab = b.dataset.v; $$('.tabs [data-do=tab]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); S.day.a.to(0, 160); $('.view:not(.out)').scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); sort(); }, page: function (b) { shut(); go('page', { kind: b.dataset.kind, id: b.dataset.id }); }, pageall: function () { var y = $('.view:not(.out)').scrollTop; go('page', Object.assign({}, ui.o, { all: true, keepBack: true })); $('.view:not(.out)').scrollTop = y; place(true); },
    allrows: function () { panel('<h2 class="h2">' + { feel: 'Feelings', about: 'Reasons', did: 'Actions' }[ui.tab] + '</h2><div class="stack" style="margin-top:14px">' + groups(ui.tab).map(function (g) { return '<button class="other" style="justify-content:space-between;min-height:50px" data-do="page" data-kind="' + ui.tab + '" data-id="' + esc(g.id) + '"><span>' + esc(g.name) + '</span><span class="soft">' + g.ids.length + '</span></button>'; }).join('') + '</div>'); },
    proof: function () { var q = ui.q, ms = (q.parts ? q.hit : q.all).map(byId).filter(Boolean).reverse(), days = q.all.filter(function (x) { return String(x).slice(0, 2) === 'a:'; }).reverse(); panel('<h2 class="h2">' + q.n + ' of ' + q.m + (q.parts ? ' moments' : ' times') + '</h2>' + (q.parts ? '' : '<p class="small">' + (days.length ? 'Days when you did this. The full ones are days you were glad you did.' : 'The faded ones went differently.') + (q.rest ? ' ' + askElse(q) : '') + (q.kind === 'habit' ? ' Moments where you didn’t say what you did aren’t counted.' : '') + '</p>') + '<div style="height:10px"></div><ul class="moments">' + ms.map(function (m) { return item(m).replace('<span class="small">', '<span class="small">' + dateText(D.of(m), true) + ', ').replace('class="moment"', 'class="moment' + (q.hit.indexOf(m.id) < 0 ? ' else' : '') + '"'); }).join('') + days.map(function (x) { var k = x.split(':')[2]; return '<li><div class="moment' + (q.hit.indexOf(x) < 0 ? ' else' : '') + '">' + pic(mixLook(D.onDay(data, k)), 36) + '<span><span class="small">' + dateText(k) + '</span><span class="me">I ' + esc(D.past(q.did, 'I')) + '.</span></span></div></li>'; }).join('') + '</ul>'); },
    unanswer: function () { var b = ui.before; if (!b) return; ui.before = null; Object.assign(data, JSON.parse(b)); save(); redo(); },
    isme: function () { before(); var q = ui.q, id = 'l' + Date.now().toString(36); data.answers[q.key] = { a: 'me', on: today() }; data.lines.unshift({ id: id, key: q.key, side: q.side, ts: now(), n: q.n, m: q.m, name: q.name }); ui.said = id; save(); buzz(10); ui.word = 'Added to “About me”.'; redo('#mine'); },
    moreof: function () { before(); var q = ui.q, id = 'l' + Date.now().toString(36), d = q.did && D.didOf(q.did); data.answers[q.key] = { a: 'more', on: today() }; data.lines.unshift({ id: id, key: q.key, side: q.side, ts: now(), n: q.n, m: q.m, name: q.name }); data.next = { t: q.kind === 'about' ? D.fill(D.aboutOf(q.about).noun, 'I') : d.own ? D.past(q.did, 'I') : D.ing(D.fill(d.now, 'I')), until: D.addDays(today(), 7) }; ui.said = id; save(); buzz(10); ui.word = 'Added to “About me”, and to your list for this week.'; redo('#mine'); },
    notme: function () { before(); data.answers[ui.q.key] = { a: 'no', on: today() }; save(); ui.word = 'Okay. You won’t be asked this again.'; redo(); }, change: function () { go('plan', { q: ui.q }); },
    stillme: function () { before(); data.asked = today(); ui.st.line.kept = true; ui.st.line.ts = now(); save(); ui.word = 'Okay, it stays.'; redo(); }, notanymore: function () { before(); data.asked = today(); ui.st.line.old = true; if (data.answers[ui.st.line.key]) data.answers[ui.st.line.key].old = true; ui.said = ui.st.line.id; save(); ui.word = 'You’ve changed. It’s still there under “Used to be me”.'; redo(); },
    planown: function () { $('#planown').innerHTML = ownForm('plan', 'Write your own'); $('#own').focus(); }, planpick: function (b) { ui.plan.did = b.dataset.v; buzz(6); planText(); }, plansave: function () { var p = ui.plan, q = p.q, id = 'p' + Date.now().toString(36); if (!p.did) return; if (D.shy('did', p.did)) { K.drop(data, 'did', p.did); worried(); save(); go('safe', { keepBack: true }); return; } data.plans.forEach(function (x) { if (x.fam === famOf(q) && x.about === (q.about || '')) x.state = 'off'; }); data.plans.unshift({ id: id, fam: famOf(q), about: q.about || '', name: p.name, did: p.did, old: q.did, since: now(), state: 'on' }); data.answers[q.key] = { a: 'change', on: today() }; ui.said = id; ui.before = null; save(); buzz(12); ui.word = 'Your plan is ready. It comes up when you need it.'; go('me', { keepBack: true, at: '#plans' }); },
    planopt: function (b) { var p = data.plans.filter(function (x) { return x.id === b.dataset.id; })[0], c = D.planCount(data, p); ui.po = p; panel('<h2 class="h2">My plan</h2><p class="me tone" style="font-size:24px;line-height:1.3;margin:8px 0 10px">' + html(D.planParts(p, 'I')) + '</p><p class="small">' + doneText(c) + '</p><div class="stack" style="margin-top:18px"><button class="main" data-do="shut">Keep it</button><button class="other" data-do="replan">Change it</button><button class="other" data-do="unplan">Let it go</button></div>'); },
    replan: function () { var p = ui.po; shut(); go('plan', { q: { key: ['habit', p.fam, p.about, p.old].join(':'), fam: p.fam, about: p.about, did: p.old, name: p.name, all: [] } }); }, unplan: function () { ui.po.state = 'off'; save(); shut(); redo(); },
    line: function (b) { var l = data.lines.filter(function (x) { return x.id === b.dataset.id; })[0], c = D.since(data, l, now()); ui.ln = l; panel('<h2 class="h2">About me</h2><label style="display:block;margin-top:12px"><span class="vh">The sentence</span><textarea id="ltext" rows="3" maxlength="240" class="me" style="font-size:20px">' + esc(D.plain(D.lineParts(l, 'I'))) + '</textarea></label>' + (c ? '<p class="small" style="margin-top:10px">' + l.n + ' of ' + l.m + ' times when you said yes.' + (c.m ? ' Since then: ' + c.n + ' of ' + c.m + '.' : '') + '</p>' : '') + '<div class="stack" style="margin-top:14px"><button class="main" data-do="linesave">Save</button><button class="other" data-do="linedel">Take it out</button></div>'); },
    // In your own words it's a new sentence, so the old count doesn't belong to it any more.
    linesave: function () { var l = ui.ln, t = $('#ltext').value.trim(), was = D.plain(D.lineParts(l, 'I')), bad = false; if (t && t !== was) { bad = D.worry(t, was); l.text = t; ['key', 'n', 'm', 'name', 'kept'].forEach(function (k) { delete l[k]; }); ui.said = l.id; if (bad) worried(); save(); } shut(); if (bad) go('safe', { keepBack: true }); else redo(); }, linedel: function () { data.lines = data.lines.filter(function (x) { return x !== ui.ln; }); save(); shut(); redo(); },
    side: function (b) { ui.side = b.dataset.v; $$('[data-do=side]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }, writesave: function () { var x = $('#wtext'), t = x.value.trim(); if (!t) { x.focus(); return; } var id = 'l' + Date.now().toString(36); data.lines.unshift({ id: id, text: t, side: ui.side || 'hard', ts: now() }); ui.said = id; ui.typed = ui.side = ''; ui.writing = false; var bad = D.worry(t); if (bad) worried(); save(); if (bad) go('safe', { keepBack: true }); else redo('#mine'); },
    week: function () { ui.next = null; shut(); go('week'); }, noweek: function () { told(''); data.weeks[today()] = 1; save(); swap('#one', one()); }, weeknext: function () { go('week', { step: (ui.o.step || 0) + 1, keepBack: true }); }, weekback: function () { go('week', { step: ui.o.step - 1, keepBack: true }); }, nextweek: function (b) { ui.next = ui.next === b.dataset.v ? null : b.dataset.v; $$('[data-do=nextweek]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === ui.next); }); },
    weekend: function () { if (ui.o.step === 2) { told(''); data.weeks[today()] = 1; if (ui.next) data.next = { t: ui.next, until: D.addDays(today(), 7) }; save(); } back(); },
    noted: function () { ui.note = null; swap('#one', one()); }, again: function () { ui.unsaved = false; if (save()) swap('#one', one()); },
    set: function (b) { var v = b.dataset.v; data.set[b.dataset.k] = isNaN(+v) ? v : +v; save(); shade(); room(S.roomLook); $$('[data-k=' + b.dataset.k + ']').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
  };
  // After a note was put away or brought back, the page behind it follows.
  function knew() { if (ui.view === 'today') swap('#one', one()); else if (ui.view === 'me') redo(); else if (/^(know|page)$/.test(ui.view)) { var y = $('.view:not(.out)').scrollTop; go(ui.view, Object.assign({}, ui.o, { keepBack: true })); $('.view:not(.out)').scrollTop = y; } }
  // What you've just answered. For an hour, nothing else is asked about.
  function told(id) { ui.told = { id: id || '', at: now() }; }
  function before() { ui.before = JSON.stringify({ answers: data.answers, lines: data.lines, next: data.next || null, asked: data.asked || '' }); }
  function redo(to) { var v = $('.view:not(.out)'), y = v.scrollTop, s = $('#sheet'); if (!s) return; var sy = s.scrollTop; if (ui.word) tell(ui.word); s.innerHTML = sheet(); s.scrollTop = sy; v.scrollTop = y; if (to) { var x = $('.lineb.new'); if (x) setTimeout(function () { x.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); }, 60); } setTimeout(function () { ui.said = null; }, 2500); }
  function pickWord(w) { draft.word = w; buzz(6); if (D.wordOf(w).fam === 'mixed' && !draft.about.length) draft.slot = 'about'; else draft.slot = draft.about.length ? (draft.did.length ? '' : 'did') : 'about'; go('say', { keepBack: true }); }

  // When a button is drawn again after a press, the keyboard stays where it was.
  function press(f, b) {
    var had = document.activeElement === b, d = b.dataset; f(b); if (!had || b.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    var x = $$('[data-do="' + d.do + '"]').filter(function (y) { return y.dataset.v === d.v && y.dataset.id === d.id && !y.closest('.out'); })[0] || $('#views .view:not(.out) h1'); if (!x) return; if (x.tagName === 'H1') x.tabIndex = -1; x.focus({ preventScroll: true });
  }

  // When the phone's keyboard comes up, what you're typing stays in sight, together with its button.
  function reach() {
    var x = document.activeElement, v = x && x.closest && x.closest('.view, #panel'); if (!v || !/^(text|tel|textarea)$/.test(x.type)) return;
    (x.closest('.own, .write') || x).scrollIntoView({ block: v.id === 'panel' && x.type === 'textarea' ? 'start' : 'center' }); if (ui.view === 'say' && v.id !== 'panel') v.scrollTop = v.scrollHeight;
  }

  // ---------- Starting ----------
  function wire() {
    // An empty box closes again when you press somewhere else. Only after the press, so nothing moves away under your finger.
    var idle = function (e) { if (ui.writing && !e.target.closest('#write') && !(ui.typed || '').trim()) writing(false); }; document.addEventListener('focusin', function (e) { if (e.target.id === 'wtext') writing(true); });
    document.addEventListener('pointerdown', function (e) { var p = $('#panel'), r = p.open && p.getBoundingClientRect(); ui.beside = r && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }, true);
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-do]'); if (e.target.id === 'panel') { if (ui.beside) shut(); return; } if (ui.held && e.detail) { ui.held = false; return; } if (!b || b.disabled) { idle(e); return; } var f = A[b.dataset.do]; if (!f) { idle(e); return; } e.preventDefault(); idle(e); var q = ui.tap || {}, twice = e.detail && performance.now() - ui.at < 420 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 26; ui.tap = { x: e.clientX, y: e.clientY }; if (twice) return; ui.live = true; press(f, b); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'own') { e.preventDefault(); A.addown($('button', e.target.closest('.own'))); return; } var b = e.target.closest && e.target.closest('[role=button][data-do], [role=link][data-do]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ui.live = true; press(A[b.dataset.do], b); } if (e.key === 'Escape' && !$('#panel').open && ui.view !== 'me') leave(); });
    window.addEventListener('popstate', function () { if (!ui.guard) return; ui.guard = false; if ($('#panel').open) { shut(); guard(); } else leave(); });
    document.addEventListener('input', function (e) { if (e.target.id === 'note' && draft) draft.note = e.target.value; if (e.target.id === 'wtext') ui.typed = e.target.value; });
    // While you're writing on Me it's only the keyboard that comes and goes, so the calendar stays as it is.
    var rs = function () { var same = ui.w === window.innerWidth, x = document.activeElement; ui.w = window.innerWidth; S.size(); if (same && ui.view === 'me' && x && x.id === 'wtext') { sort(true); /* a shorter window moves the days, and their balls come along */ reach(); return; } if (ui.view === 'me') { var g = $('#grid'); AFTER.me($('.view:not(.out)'), {}); S.day.a.set(0); } else { if (ui.view === 'say' && draft) sentence(); place(true); } reach(); }; window.addEventListener('resize', rs);
    var wake = function () { if (document.hidden) return; rejoin(); S.last = 0; S.touched = performance.now(); S.wake(); fresh(); later(); };
    document.addEventListener('visibilitychange', function () { if (document.hidden) { var n = $('#note'); if (n && draft) draft.note = n.value; park(); } else wake(); });
    window.addEventListener('focus', wake); window.addEventListener('pageshow', wake); window.addEventListener('pagehide', park); window.addEventListener('storage', function (e) { if (!e.key || e.key === K.KEY) fresh(); });
    // The sphere answers to your hand: it leans towards it.
    document.addEventListener('pointermove', function (e) { if (ui.view !== 'today' && ui.view !== 'day') return; var d = S.day, dx = (e.clientX - d.x.v) / Math.max(d.r.v, 1), dy = (e.clientY - d.y.v) / Math.max(d.r.v, 1), n = Math.hypot(dx, dy); S.lean = n < 2.4 ? [clamp(dx, -1, 1) * 0.55, clamp(dy, -1, 1) * 0.55] : [0, 0]; S.wake(); }, { passive: true });
    document.addEventListener('pointerup', function () { S.lean = [0, 0]; S.wake(); }, { passive: true }); document.addEventListener('contextmenu', function (e) { if (ui.finger) e.preventDefault(); });
    // The sphere and the plus are in your hand from the first touch: pressing opens the choice, and the same finger already moves the ball. The press that ends it isn't one on the new page.
    document.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary) return; ui.finger = null; ui.held = false; var h = e.target.closest('.hold, .plus'), b = h && h.closest('[data-do]'), q = ui.tap || {}, x = e.clientX, y = e.clientY;
      if (!b || e.button || (performance.now() - ui.at < 420 && Math.hypot(x - q.x, y - q.y) < 26)) return;
      e.preventDefault(); ui.live = ui.held = true; ui.tap = { x: x, y: y }; A[b.dataset.do](b, { id: e.pointerId, x: x, y: y, x0: x, y0: y });
    }, true);
    S.touched = performance.now(); ['pointerdown', 'pointermove', 'keydown', 'scroll'].forEach(function (t) { window.addEventListener(t, function () { S.touched = performance.now(); if (!S.on) S.wake(); }, { passive: true, capture: true }); });
    setInterval(later, 6e4); if (night.addEventListener) night.addEventListener('change', shade);
  }
  function boot() {
    S = window.stage = new window.Stage($('#stage')); load(); S.still = calm.matches; S.size(); calm.addEventListener && calm.addEventListener('change', function () { S.still = calm.matches; });
    S.tick = function (dt) { var d = S.day, l = S.lean || [0, 0], q = Math.min(1, dt * 5); d.lean[0] += (l[0] - d.lean[0]) * q; d.lean[1] += (l[1] - d.lean[1]) * q; S.now.lean[0] -= S.now.lean[0] * q; S.now.lean[1] -= S.now.lean[1] * q; if (ui.view === 'help' && !S.still) { var s = spot('hero'); ui.breath = (ui.breath + dt) % 10; var b = ui.breath < 4 ? 0.5 - 0.5 * Math.cos(ui.breath / 4 * Math.PI) : 0.5 + 0.5 * Math.cos((ui.breath - 4) / 6 * Math.PI); if (s) d.r.to(s.r * (0.66 + 0.34 * b), 60); return true; } if (ui.view !== 'check' && ui.view !== 'say') { var p = $('.disc'), x = p.children; for (var i = 0; i < x.length; i++) x[i].style.transform = 'rotate(' + (S.t * x[i].pace % 6.28319).toFixed(4) + 'rad)'; if (p.style.opacity === '0') p.style.opacity = 1; } return Math.abs(l[0] - d.lean[0]) > 0.01; };
    shade(); S.dark.set(root.classList.contains('dark') ? 1 : 0); S.day.look = mixLook(D.onDay(data, today())); wire();
    // The typeface never holds up the first page. Until it's here, the phone's own one is used, and then everything finds its place again.
    var face = document.getElementById('face'), here = function () { face.media = 'all'; }; if (face) { if (face.sheet) here(); else face.addEventListener('load', here); }
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { if (ui.view === 'me' || ui.view === 'week') window.dispatchEvent(new Event('resize')); else { if (ui.view === 'say' && draft) sentence(); place(); } });
    if (keep.lost) ui.note = (keep.lost === 1 ? 'One entry' : keep.lost + ' entries') + ' couldn’t be read, so ' + (keep.lost === 1 ? 'it isn’t' : 'they aren’t') + ' shown. The original is kept on this ' + DEV + '.';
    if (keep.state === 'copy') ui.note = 'Your diary couldn’t be read. This is the copy from the last day before. The damaged one is kept too.'; if (keep.state === 'broken') ui.note = 'Your diary couldn’t be read, and there’s no copy of it here. The damaged one is kept. If you have a backup, you can bring it back in Me, under Settings.'; if (keep.state === 'newer') ui.note = 'This diary was saved by a newer version of the app. Close the app and open it again.'; if (keep.state === 'nostore') ui.note = 'This browser can’t keep a diary, so nothing will be saved. Open the app in ' + BROWSER + ', not in a private tab.';
    if (keep.state === 'new' || !unpark()) go(keep.state === 'new' ? window.App.first() : 'today'); S.cur = null; S.first(); if (window.App.ready) window.App.ready();
    document.body.addEventListener('touchstart', function () { /* an iPhone only shows that something is being pressed when the page listens */ }, { passive: true });
  }
  // What setup.js needs: the first page, settings, backup, numbers and the home screen.
  window.App = { ui: ui, keep: keep, V: V, AFTER: AFTER, A: A, D: D, $: $, $$: $$, esc: esc, go: go, bar: bar, BACK: BACK, pic: pic, hero: hero, room: room, lookAt: lookAt, mixLook: mixLook, PEARL: PEARL, panel: panel, shut: shut, toast: toast, swap: swap, one: one, save: save, load: load, now: now, today: today, later: later, hasDraft: function () { return !!draft; }, times: times, dateText: dateText, DAYS: DAYS, MONTHS: MONTHS, DEV: DEV, answer: answer, get data() { return data; }, get stage() { return S; } };
  // Only for the tests on the computer it was made on.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.mood = window.App;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
