// Keeping the diary: on this phone, in a backup file, and from version 1. No screens in here, so all of it can be tested.
(function (root) {
  'use strict';
  var C = root.Content, D = root.Diary;
  // Version 1 lives at the same address, so both share one storage. Its key is only ever read.
  var KEY = 'mood-2', COPY = 'mood-2-copy', BROKEN = 'mood-2-broken', DRAFT = 'mood-2-draft', OLD = 'mood-diary-v1', MINE = [KEY, COPY, BROKEN, DRAFT];

  function empty() {
    return { v: 2, moments: [], days: {}, answers: {}, lines: [], plans: [], weeks: {}, mine: { about: [], did: [] }, next: null, care: null, asked: '', two: '', saved: '', since: '', nudge: '', know: [],
      set: { look: 'auto', evening: 18, week: 0, know: 1 }, help: { num: '', line: '', friend: '', place: 'auto' } };
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // ---------- Time ----------
  // A moment keeps what the clock said (“2026-12-22T14:05”). Evenings stay evenings, also after a flight to another time zone.
  function wall(ts) { var d = new Date(ts); return d.getFullYear() + '-' + D.two(d.getMonth() + 1) + '-' + D.two(d.getDate()) + 'T' + D.two(d.getHours()) + ':' + D.two(d.getMinutes()); }
  function unwall(at) { var p = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(at || ''); if (!p || !isDay(at.slice(0, 10)) || +p[4] > 23 || +p[5] > 59) return NaN; return new Date(+p[1], p[2] - 1, +p[3], +p[4], +p[5]).getTime(); }
  function isDay(k) { var p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k || ''); if (!p) return false; var d = new Date(+p[1], p[2] - 1, +p[3], 12); return +p[1] > 1968 && +p[1] < 2200 && d.getMonth() === p[2] - 1 && d.getDate() === +p[3]; }

  // ---------- Words of your own ----------
  // Typing the same one again uses the one you already have, so it's counted as one thing. base: written for what you'll do (“call my mum”). “Called my mum” is the same thing.
  function own(data, kind, text, base) {
    var t = String(text == null ? '' : text).replace(/[<>\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.,;!]+$/, '').slice(0, 80), l = data.mine[kind], same = function (x) { return String(x).toLowerCase() === t.toLowerCase(); };
    t = kind === 'about' ? t.replace(/^(about|because of|because|from|with) /i, '') : t.replace(base ? /^(now )?((i(’ll|'ll| will| want to)?|to) )?(?=\S)/i : /^i(’ll|'ll)? (?=\S)/i, ''); t = t.replace(/^(My|The|A|An|Being|Having|Going|Not|Too) /, function (x) { return x.toLowerCase(); }); if (!t) return '';
    var known = !base && (kind === 'about' ? C.ABOUT.filter(function (a) { return same(a[1]); }) : C.DID.filter(function (d) { return same(D.fill(d[1], 'I')); }))[0]; if (base) known = C.DID.filter(function (d) { return same(D.fill(d[2], 'I')); })[0]; if (known) return known[0];
    var o = l.filter(function (x) { return same(x.label) && !x.base === !base; })[0] || (kind === 'did' && l.filter(function (x) { return !x.base !== !base && same(D.turn(x.label, x.base ? C.PAST : C.BASE)); })[0]);
    if (!o) { var n = l.length, id; do { id = 'o' + Date.now().toString(36) + n++; } while (l.some(function (x) { return x.id === id; })); o = { id: id, label: t }; if (base) o.base = true; l.push(o); }
    delete o.off; return o.id;
  }
  // Does anything in the diary still need this word of your own?
  function used(data, kind, id) {
    var has = function (l) { return (l || []).indexOf(id) >= 0; }, inKey = function (k) { return k.split(':').indexOf(id) >= 0; }, did = kind === 'did';
    return data.moments.some(function (m) { return has(m[kind]) || (did && m.tried === id); }) || (did && Object.keys(data.days).some(function (k) { return has(data.days[k].acts) || has(data.days[k].like); })) ||
      data.plans.some(function (p) { return did ? p.did === id || p.old === id : p.about === id; }) || data.lines.some(function (l) { return !!l.key && inKey(l.key); }) || Object.keys(data.answers).some(inKey);
  }
  // Taking one out: where it was used it stays readable, it's just not offered any more. Typing it again brings it back.
  function drop(data, kind, id) { if (used(data, kind, id)) data.mine[kind].forEach(function (x) { if (x.id === id) x.off = true; }); else data.mine[kind] = data.mine[kind].filter(function (x) { return x.id !== id; }); }

  // ---------- Checking ----------
  // Everything that comes from storage, from a file or from version 1 goes through here. Only known fields in their right form get out,
  // so a damaged file can't break the app, and nothing in it can act as part of the page.
  var ID = /^[A-Za-z0-9_.-]{1,40}$/, WORD = /^[A-Za-z\u00c0-\u024f][A-Za-z\u00c0-\u024f ,'\u2019-]{0,39}$/, QKEY = /^[A-Za-z0-9_.:-]{1,140}$/;
  function list(x) { return Array.isArray(x) ? x : []; }
  function text(x, n) { return typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u2028\u2029]/g, ' ').slice(0, n) : ''; }
  function num(x, a, b, or) { return typeof x === 'number' && isFinite(x) ? Math.max(a, Math.min(b, x)) : or; }
  function good(id) { return typeof id === 'string' && ID.test(id) && !(id in Object.prototype); }
  function clean(x) {
    var d = empty(), lost = 0, seen = {}; if (!x || typeof x !== 'object' || x.v !== 2) return null;
    ['about', 'did'].forEach(function (k) { var ids = {}; list(x.mine && x.mine[k]).forEach(function (o) { var t = o && text(o.label, 80).trim(); if (!o || !good(o.id) || !t || ids[o.id] || C[k][o.id]) { lost++; return; } ids[o.id] = 1; var n = { id: o.id, label: t }; if (o.base === true) n.base = true; if (o.off === true) n.off = true; d.mine[k].push(n); }); });
    // A word of your own that lost its text can't be shown any more. Everything else stays, also words a newer version may have added.
    var ids = function (k, l, max) { var out = []; list(l).forEach(function (id) { if (good(id) && out.indexOf(id) < 0 && out.length < max && (C[k][id] || !/^o[a-z0-9]{7,}$/.test(id) || d.mine[k].some(function (o) { return o.id === id; }))) out.push(id); }); return out; };
    var known = function (k, id) { return ids(k, [id], 1).length === 1; };
    list(x.moments).forEach(function (m) {
      if (!m || typeof m !== 'object') { lost++; return; }
      var at = typeof m.at === 'string' && !isNaN(unwall(m.at)) ? m.at : typeof m.ts === 'number' && isFinite(m.ts) && isDay(wall(m.ts).slice(0, 10)) ? wall(m.ts) : '';
      if (!at || !good(m.id) || seen[m.id] || typeof m.word !== 'string' || !WORD.test(m.word)) { lost++; return; }
      seen[m.id] = 1; var w = D.wordOf(m.word), n = { id: m.id, at: at, ts: unwall(at), p: num(m.p, 0, 100, w.p), e: num(m.e, 0, 100, w.e), word: m.word, about: ids('about', m.about, 6), did: ids('did', m.did, 6), after: C.AFTER.hasOwnProperty(m.after) ? m.after : null, note: text(m.note, 2000).trim() };
      if (good(m.tried) && known('did', m.tried)) n.tried = m.tried; ['closed', 'asked', 'cared'].forEach(function (k) { if (m[k] === true) n[k] = true; }); d.moments.push(n);
    });
    var each = function (o, f) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (!f(k, o[k])) lost++; }); };
    each(x.days, function (k, v) { if (!isDay(k) || !v || typeof v !== 'object') return false; var n = { acts: ids('did', v.acts, 60), like: ids('did', v.like, 60) }; if (v.done === true) n.done = true; if (v.picked === true) n.picked = true; var g = list(v.good).map(function (t) { return text(t, 400).trim(); }).filter(Boolean).slice(0, 30); if (g.length) n.good = g; d.days[k] = n; return true; });
    each(x.answers, function (k, v) { if (!QKEY.test(k) || k in Object.prototype || !v || ['me', 'more', 'no', 'change'].indexOf(v.a) < 0 || !isDay(v.on)) return false; d.answers[k] = { a: v.a, on: v.on }; if (v.old === true) d.answers[k].old = true; return true; });
    each(x.weeks, function (k) { if (!isDay(k)) return false; d.weeks[k] = 1; return true; });
    var sides = ['hard', 'good', 'like', 'days'], lids = {};
    list(x.lines).forEach(function (l) {
      if (!l || !good(l.id) || lids[l.id] || sides.indexOf(l.side) < 0) { lost++; return; }
      var t = text(l.text, 400).trim(), key = typeof l.key === 'string' && QKEY.test(l.key) && says(l.key, known) ? l.key : '', n = { id: l.id, side: l.side, ts: num(l.ts, 0, 8e12, 0) }; if (!t && !key) { lost++; return; }
      lids[l.id] = 1; if (key) { n.key = key; n.n = Math.round(num(l.n, 0, 1e5, 1)); n.m = Math.max(1, n.n, Math.round(num(l.m, 0, 1e5, 1))); } if (t) n.text = t; if (typeof l.name === 'string' && WORD.test(l.name)) n.name = l.name; if (l.old === true) n.old = true; if (l.kept === true) n.kept = true; d.lines.push(n);
    });
    var pids = {};
    list(x.plans).forEach(function (p) {
      if (!p || !good(p.id) || pids[p.id] || !C.GROUP.hasOwnProperty(p.fam) || !known('did', p.did) || (p.about && !known('about', p.about))) { lost++; return; }
      pids[p.id] = 1; var n = { id: p.id, fam: p.fam, about: p.about || '', did: p.did, since: num(p.since, 0, 8e12, 0), state: p.state === 'on' ? 'on' : 'off' }; if (known('did', p.old)) n.old = p.old; if (typeof p.name === 'string' && WORD.test(p.name)) n.name = p.name; d.plans.push(n);
    });
    var s = x.set || {}, h = x.help || {}; if (['auto', 'phone', 'light', 'dark'].indexOf(s.look) >= 0) d.set.look = s.look; d.set.evening = Math.round(num(s.evening, 12, 30, 18)); d.set.week = Math.round(num(s.week, 0, 9, 0)); d.set.know = s.know === 0 ? 0 : 1;
    ['num', 'line', 'friend'].forEach(function (k) { d.help[k] = text(h[k], 60).trim(); }); if (typeof h.place === 'string' && /^[A-Z]{2}$/.test(h.place)) d.help.place = h.place;
    if (x.next && isDay(x.next.until) && text(x.next.t, 200).trim()) d.next = { t: text(x.next.t, 200).trim(), until: x.next.until }; if (x.care && num(x.care.at, 0, 8e12, 0)) { d.care = { at: num(x.care.at, 0, 8e12, 0) }; if (x.care.done === true) d.care.done = true; } ['asked', 'two', 'saved', 'since', 'nudge'].forEach(function (k) { if (isDay(x[k])) d[k] = x[k]; });
    // Which notes you've had. Nothing you wrote, so a broken one just isn't there any more.
    var kids = {}; list(x.know).forEach(function (e) { if (!e || !good(e.id) || kids[e.id] || !good(e.k) || !isDay(e.on)) return; kids[e.id] = 1; var n = { id: e.id, k: e.k, m: good(e.m) ? e.m : '', on: e.on, ts: num(e.ts, 0, 8e12, 0) }; if (e.seen === true) n.seen = true; if (e.no === true) n.no = true; d.know.push(n); });
    return { data: d, lost: lost };
  }
  // Can this sentence still be said? Its feeling, reason or action has to exist.
  function says(key, known) {
    var k = key.split(':'), did = function (id) { return known('did', id); }, about = function (id) { return known('about', id); }; if (k[0] === 'habit') return k.length === 4 && C.GROUP.hasOwnProperty(k[1]) && (!k[2] || about(k[2])) && did(k[3]);
    if (k[0] === 'after') return k.length === 3 && did(k[1]) && /^(up|no)$/.test(k[2]); if (k[0] === 'about') return k.length === 3 && about(k[1]) && /^(up|down)$/.test(k[2]); if (k[0] === 'part') return k.length === 2 && C.PARTS.hasOwnProperty(k[1]); return k[0] === 'like' && k.length === 2 && did(k[1]);
  }
  // What is written down. The time as a number is only for counting and is worked out again each time.
  function pack(data) { return JSON.stringify(data, function (k, v) { return k === 'ts' && this.at ? undefined : v; }); }
  function parse(raw) { var x; try { x = JSON.parse(raw); } catch (e) { return null; } if (x && typeof x === 'object' && x.v > 2) return { newer: true }; return clean(x); }

  // ---------- Two windows ----------
  // The app can be open twice, for example once from the home screen and once in a tab. What changed here since the last look (base) is put on top of what the other one saved.
  function merge(base, theirs, mine) {
    var js = function (x) { return x === undefined ? '' : pack(x); }, one = function (b, t, m) { return js(m) === js(b) ? t : m; }, out = clone(theirs);
    var byId = function (l) { var o = {}; l.forEach(function (x) { o[x.id] = x; }); return o; };
    var lists = function (b, t, m) { var B = byId(b), T = byId(t), M = byId(m), ids = m.filter(function (x) { return !T[x.id]; }).concat(t).map(function (x) { return x.id; }); return ids.map(function (id) { return one(B[id], T[id], M[id]); }).filter(Boolean); };
    var maps = function (b, t, m) { var o = {}; Object.keys(Object.assign({}, t, m)).forEach(function (k) { var v = one(b[k], t[k], m[k]); if (v !== undefined) o[k] = v; }); return o; };
    ['moments', 'lines', 'plans', 'know'].forEach(function (k) { out[k] = lists(base[k], theirs[k], mine[k]); }); ['days', 'answers', 'weeks', 'set', 'help'].forEach(function (k) { out[k] = maps(base[k], theirs[k], mine[k]); });
    ['about', 'did'].forEach(function (k) { out.mine[k] = lists(base.mine[k], theirs.mine[k], mine.mine[k]); }); ['next', 'care', 'asked', 'two', 'saved', 'since', 'nudge'].forEach(function (k) { out[k] = one(base[k], theirs[k], mine[k]); });
    return clone(out);
  }

  // ---------- Bringing something in ----------
  // From a backup or from version 1. What is here stays as it is; what's missing is added. Doing it twice adds nothing twice.
  function add(data, other) {
    var o = clone(other), map = { about: {}, did: {} }, n = { moments: 0, days: 0, lines: 0, plans: 0 }, bare = !data.moments.length && !Object.keys(data.days).length && !data.lines.length;
    ['about', 'did'].forEach(function (k) { o.mine[k].forEach(function (x) {
      var l = data.mine[k], have = l.filter(function (y) { return y.label.toLowerCase() === x.label.toLowerCase() && !y.base === !x.base; })[0]; if (have) { if (have.id !== x.id) map[k][x.id] = have.id; return; }
      var id = x.id, i = 0; while (l.some(function (y) { return y.id === id; })) id = x.id.slice(0, 34) + '-' + (++i); if (id !== x.id) map[k][x.id] = id; l.push(Object.assign({}, x, { id: id }));
    }); });
    var to = function (k, l) { return l.map(function (id) { return map[k][id] || id; }).filter(function (id, i, a) { return a.indexOf(id) === i; }); }, one = function (k, id) { return id && (map[k][id] || id); };
    var rekey = function (key) { var k = key.split(':'); if (k[0] === 'habit') { k[2] = one('about', k[2]); k[3] = one('did', k[3]); } if (k[0] === 'after' || k[0] === 'like') k[1] = one('did', k[1]); if (k[0] === 'about') k[1] = one('about', k[1]); return k.join(':'); };
    var have = {}; data.moments.forEach(function (m) { have[m.id] = 1; });
    o.moments.forEach(function (m) { if (have[m.id]) return; m.about = to('about', m.about); m.did = to('did', m.did); if (m.tried) m.tried = one('did', m.tried); data.moments.push(m); n.moments++; });
    Object.keys(o.days).forEach(function (k) {
      var a = data.days[k], b = o.days[k], was = pack(a || null), join = function (x, y) { return (x || []).concat(y || []).filter(function (v, i, l) { return l.indexOf(v) === i; }); }; b.acts = to('did', b.acts); b.like = to('did', b.like);
      if (!a) data.days[k] = b; else { a.acts = join(a.acts, b.acts); a.like = join(a.like, b.like); if (b.good) a.good = join(a.good, b.good); if (b.done) a.done = true; if (b.picked) a.picked = true; } if (pack(data.days[k]) !== was) n.days++;
    });
    Object.keys(o.answers).forEach(function (k) { var q = rekey(k); if (!data.answers[q]) data.answers[q] = o.answers[k]; });
    o.lines.forEach(function (l) { if (l.key) l.key = rekey(l.key); if (data.lines.some(function (x) { return x.id === l.id || (l.key ? x.key === l.key : !x.key && x.text === l.text); })) return; data.lines.push(l); n.lines++; });
    o.plans.forEach(function (p) { p.about = one('about', p.about) || ''; p.did = one('did', p.did); if (p.old) p.old = one('did', p.old); if (data.plans.some(function (x) { return x.id === p.id; })) return; if (p.state === 'on' && data.plans.some(function (x) { return x.state === 'on' && x.fam === p.fam && x.about === p.about; })) p.state = 'off'; data.plans.push(p); n.plans++; });
    Object.keys(o.weeks).forEach(function (k) { data.weeks[k] = 1; }); if (!data.next) data.next = o.next; ['asked', 'two'].forEach(function (k) { if (o[k] > data[k]) data[k] = o[k]; }); if (o.since && (!data.since || o.since < data.since)) data.since = o.since;
    o.know.forEach(function (e) { var a = data.know.filter(function (x) { return x.id === e.id; })[0]; if (!a) data.know.push(e); else ['seen', 'no'].forEach(function (k) { if (e[k]) a[k] = true; }); });
    if (bare) data.set = o.set; ['num', 'line', 'friend'].forEach(function (k) { if (!data.help[k]) data.help[k] = o.help[k]; }); if (data.help.place === 'auto') data.help.place = o.help.place;
    return n;
  }

  // ---------- A backup you can also read ----------
  // The mark keeps the app's first name, so every backup can be read, whenever it was made.
  var MARK = '{"app":"mood-2",', DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function long(k) { var p = k.split('-'); return DAYS[D.weekday(k)] + ' ' + (+p[2]) + ' ' + MONTHS[p[1] - 1] + ' ' + p[0]; }
  // Everything as plain text first, for you or for someone you want to show it to. The app itself only reads the last line.
  function write(data, at) {
    var was = D.data, out = [], ms = data.moments.slice().sort(function (a, b) { return a.ts - b.ts; }), days = {}; D.data = data;
    try {
      ms.forEach(function (m) { var k = D.dayKey(m.ts); (days[k] = days[k] || []).push(m); }); Object.keys(data.days).forEach(function (k) { var d = data.days[k]; if (d.acts.length || d.like.length || d.good) days[k] = days[k] || []; }); var ks = Object.keys(days).sort();
      out.push('SELFHOOD: A COPY OF MY DIARY', '', 'Saved on ' + long(D.dayKey(at)) + ' at ' + D.clock(at) + '. ' + ms.length + (ms.length === 1 ? ' moment' : ' moments') + (ks.length ? ', from ' + long(ks[0]) + ' to ' + long(ks[ks.length - 1]) : '') + '.', '', 'This is a personal diary, not a medical record.', 'To bring it back: open Selfhood, then Me, Settings, \u201cBring a backup back\u201d, and choose this file.', 'The last line of this file is for the app. Please leave it as it is.');
      ks.forEach(function (k) {
        var d = data.days[k] || { acts: [], like: [] }, says = function (l) { return D.join(l.map(function (a) { return D.past(a, 'I'); })); }; out.push('', '', long(k), '');
        days[k].forEach(function (m) { out.push(('  ' + D.clock(m.ts)).slice(-5) + '  ' + D.plain(D.moment(m, 'I', true))); if (m.note) out.push('       Note: ' + m.note.replace(/\n/g, '\n       ')); });
        if (d.acts.length) out.push('What else I did: ' + says(d.acts) + '.'); if (d.like.length) out.push('I was glad I ' + says(d.like) + '.'); (d.good || []).forEach(function (g) { out.push('Something good: ' + g); });
      });
      var on = data.lines.filter(function (l) { return !l.old; }), old = data.lines.filter(function (l) { return l.old; }), ps = data.plans.filter(function (p) { return p.state === 'on'; }), say = function (l) { out.push('- ' + D.plain(D.lineParts(l, 'I'))); };
      if (on.length) { out.push('', '', 'About me', ''); on.forEach(say); } if (old.length) { out.push('', '', 'Used to be me', ''); old.forEach(say); } if (ps.length) { out.push('', '', 'What I\u2019m changing', ''); ps.forEach(function (p) { out.push('- ' + D.plain(D.planParts(p, 'I'))); }); }
    } finally { D.data = was; }
    return out.join('\n') + '\n\n\n' + MARK + '"on":"' + wall(at) + '","diary":' + pack(data) + '}\n';
  }
  function read(raw) {
    var l = String(raw).replace(/^\ufeff/, '').split(/\r?\n/), i = l.length - 1, x; while (i >= 0 && l[i].trim().indexOf(MARK) !== 0) i--; if (i < 0) return null;
    try { x = JSON.parse(l[i].trim()); } catch (e) { return { broken: true }; } if (x.diary && x.diary.v > 2) return { newer: true }; var c = clean(x.diary); return c ? { data: c.data, lost: c.lost, on: typeof x.on === 'string' && isDay(x.on.slice(0, 10)) ? x.on.slice(0, 10) : '' } : { broken: true };
  }
  function name(at) { return 'selfhood-backup-' + D.dayKey(at) + '.txt'; }

  // ---------- Version 1 ----------
  var V1ABOUT = { 'work or study': 'work', sleep: 'sleep', friends: 'friends', family: 'family', partner: 'partner', 'body or health': 'health', health: 'health', money: 'money', overthinking: 'think', 'being active': 'active', 'being alone': 'alone', 'food or drink': 'food', 'phone or social media': 'phone', home: 'home', 'caring for someone': 'caring', 'hobbies or fun': 'fun', 'how i see myself': 'self', 'waiting for news': 'news', 'something else': '' };
  // Ideas from version 1 that were made from what lifts you. The others are the same as here.
  var V1DID = { 'reach out to a friend': 'talk', 'get in touch with family': 'talk', 'time with your partner': 'time', 'move for ten minutes': 'moved', 'some time to yourself': 'metime', 'protect your sleep tonight': 'bedtime', 'get one small thing done': 'small', 'look after your body': 'break', 'get outside for a bit': 'out', 'make time for something fun': 'forfun', 'time with someone you care for': 'time', 'ten minutes for your space': 'tidied', 'have a proper meal': 'eat', 'note one thing you did well': 'wrote' };
  function v1Title(data, t, ideas) {
    var k = t.toLowerCase(), i = C.IDEAS.filter(function (x) { return x.title.toLowerCase() === k; })[0]; if (i) return i.did; if (V1DID.hasOwnProperty(k)) return V1DID[k];
    var m = /^make time for (.+)$/i.exec(t); if (m) return own(data, 'did', 'made time for ' + m[1]); return own(data, 'did', t.charAt(0).toLowerCase() + t.slice(1), true);
  }
  function fromV1(raw) {
    var x, d = empty(), C1 = { Better: 'lighter', Same: 'same', Worse: 'heavier' }; try { x = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return null; } if (!x || x.v !== 1 || !Array.isArray(x.log)) return null;
    list(x.log).forEach(function (o, i) {
      if (!o || typeof o.word !== 'string' || !o.word) return; var hm = /^(\d{1,2}):(\d\d)$/.exec(o.t || ''), ts = o.added && isDay(o.date) ? D.dayAt(o.date, 15) : typeof o.ts === 'number' && isFinite(o.ts) ? o.ts : isDay(o.date) ? D.dayAt(o.date, hm ? +hm[1] : 12, hm ? +hm[2] : 0) : NaN; if (isNaN(ts)) return;
      // What the clock said then: version 1 wrote it down, so it stays right in another time zone.
      if (!o.added && hm && isDay(o.date)) ts = D.dayAt(o.date, +hm[1], +hm[2]);
      var w = D.wordOf(o.word), m = { id: 'v1-' + (good(o.id) ? o.id.slice(0, 36) : wall(ts).replace(/\D/g, '') + '-' + i), at: wall(ts), ts: ts, p: num(o.p, 0, 100, w.p), e: num(o.e, 0, 100, w.e), word: o.word, about: [], did: [], after: null, note: text(o.note, 2000).trim(), asked: true, cared: true };
      list(o.causes).forEach(function (c) { if (typeof c !== 'string') return; var k = c.toLowerCase().trim(), id = k === 'outdoors or weather' ? (D.light(m) ? 'out' : 'weather') : V1ABOUT.hasOwnProperty(k) ? V1ABOUT[k] : own(d, 'about', c); if (id && m.about.indexOf(id) < 0) m.about.push(id); });
      if (typeof o.tried === 'string' && o.tried) { var id = v1Title(d, o.tried); if (id && C1[o.result]) { m.did = [id]; m.after = C1[o.result]; } else if (id) m.tried = id; }
      d.moments.push(m);
    });
    list(x.goods).forEach(function (g) { var t = g && text(g.text, 400).trim(); if (!t || !isDay(g.date)) return; var k = d.days[g.date] = d.days[g.date] || { acts: [], like: [] }; k.good = (k.good || []).concat(t); });
    list(x.mine && x.mine.causes).forEach(function (c) { if (typeof c === 'string') own(d, 'about', c); }); list(x.mine && x.mine.ideas).forEach(function (t) { if (typeof t === 'string') own(d, 'did', t.charAt(0).toLowerCase() + t.slice(1), true); });
    var s = x.set || {}, tel = function (n) { return text(n, 60).trim(); }; if (tel(s.emergency) && tel(s.emergency) !== '112') d.help.num = tel(s.emergency); d.help.line = tel(s.lineNumber); d.help.friend = tel(s.trustPhone);
    return clean(d);
  }

  // ---------- On this phone ----------
  function Keep(ls) {
    var last = null, base = empty(), self = {
      state: '', copied: '', lost: 0,
      open: function () {
        var raw, c, t; try { raw = ls.getItem(KEY); c = ls.getItem(COPY) || ''; } catch (e) { self.state = 'nostore'; return empty(); }
        self.copied = c.slice(0, 10); self.lost = 0; if (raw == null) { last = null; base = empty(); self.state = 'new'; return empty(); }
        var p = parse(raw); if (p && p.newer) { self.state = 'newer'; last = raw; return empty(); } if (p) {
          // Something in it can't be read, but the rest can. The original is kept before anything is saved over it.
          self.lost = p.lost; if (p.lost) { try { if (ls.getItem(BROKEN) == null) ls.setItem(BROKEN, raw); } catch (e) { /* no room for it */ } }
          last = raw; base = clone(p.data); self.state = 'ok'; return p.data;
        }
        // It can't be read. It is kept as it is, and the copy from the last day takes its place.
        try { ls.setItem(BROKEN, raw); } catch (e) { /* no room for it */ } last = raw; base = empty(); t = c && parse(c.slice(11)); self.state = t && t.data ? 'copy' : 'broken'; return t && t.data ? t.data : empty();
      },
      // Has another window saved something since we last looked?
      moved: function () { try { return ls.getItem(KEY) !== last; } catch (e) { return false; } },
      // Returns the diary as it is now on the phone, or null if it couldn't be saved.
      save: function (data) {
        var cur, was, t, p; if (self.state === 'newer' || self.state === 'nostore') return null; try { cur = ls.getItem(KEY); } catch (e) { return null; } was = cur;
        if (cur !== last) { p = cur == null ? { data: empty() } : parse(cur); if (p && p.newer) { self.state = 'newer'; return null; } if (p) data = merge(base, p.data, data); }
        t = pack(data); if (t === cur) { last = cur; base = clone(data); return data; }
        try { ls.setItem(KEY, t); } catch (e) { try { ls.removeItem(COPY); ls.setItem(KEY, t); self.copied = ''; was = null; } catch (e2) { return null; } }
        last = t; base = clone(data); self.state = 'ok'; var day = D.dayKey(Date.now());
        // Once a day, yesterday's diary is kept next to today's.
        if (was && self.copied !== day && parse(was)) { try { ls.setItem(COPY, day + '\n' + was); self.copied = day; } catch (e) { /* no room for a second one */ } }
        return data;
      },
      wipe: function () { MINE.forEach(function (k) { try { ls.removeItem(k); } catch (e) { /* nothing there */ } }); last = null; base = empty(); self.copied = ''; self.state = 'new'; },
      v1: function () { try { return ls.getItem(OLD); } catch (e) { return null; } }
    };
    return self;
  }

  root.Store = { KEY: KEY, COPY: COPY, BROKEN: BROKEN, DRAFT: DRAFT, OLD: OLD, empty: empty, clone: clone, wall: wall, unwall: unwall, isDay: isDay, own: own, used: used, drop: drop, clean: clean, pack: pack, parse: parse, merge: merge, add: add, write: write, read: read, name: name, long: long, fromV1: fromV1, Keep: Keep };
})(typeof window !== 'undefined' ? window : globalThis);
