// The diary: what is kept, how sentences are said, and how patterns are counted. Plain counting, no AI, no screens.
(function (root) {
  'use strict';
  var C = root.Content, HOUR = 36e5, DAY = 24 * HOUR;

  // ---------- Time ----------
  // A day ends at 4 in the morning, so a late night still belongs to the evening before.
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(ts) { var d = new Date(ts); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function dayAt(key, h, m) { var p = key.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], h || 0, m || 0).getTime(); }
  function addDays(key, n) { var p = key.split('-'); return dayKey(new Date(+p[0], +p[1] - 1, +p[2] + n, 12).getTime()); }
  function part(ts) { var h = new Date(ts).getHours(); return h >= 4 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'night'; }
  // The day a moment belongs to, straight from what the clock said then.
  function of(m) { return !m.at ? dayKey(m.ts) : m.at.slice(11, 13) < '04' ? addDays(m.at.slice(0, 10), -1) : m.at.slice(0, 10); }
  function clock(ts) { var d = new Date(ts); return d.getHours() + ':' + two(d.getMinutes()); }
  function weekday(key) { return new Date(dayAt(key, 12)).getDay(); }

  // ---------- Saying things ----------
  // who: 'I' or 'you'.
  function fill(t, who) { var I = who === 'I'; return t.replace(/\{my\}/g, I ? 'my' : 'your').replace(/\{I\}/g, I ? 'I' : 'you').replace(/\{myself\}/g, I ? 'myself' : 'yourself').replace(/\{me\}/g, I ? 'me' : 'you').replace(/\{am\}/g, I ? 'am' : 'are').replace(/\{was\}/g, I ? 'was' : 'were'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function join(l, w) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ' + (w || 'and') + ' ' + l[l.length - 1]; }
  function own(list, id) { return D.data && D.data.mine[list].filter(function (x) { return x.id === id; })[0]; }
  function wordOf(w) { return C.word[w] || { w: w, p: 50, e: 50, tense: 0, fam: 'mixed', say: String(w).toLowerCase() }; }
  // Your own words, so that “my boss” becomes “your boss” when the app speaks to you.
  function mine(s) { return s.replace(/\bmy\b/g, '{my}').replace(/\bmyself\b/g, '{myself}').replace(/\bme\b/g, '{me}').replace(/\bI\b(?!['\u2019])/g, '{I}'); }
  function aboutOf(id) { if (C.about[id]) return C.about[id]; var o = own('about', id), t = o ? o.label : id; return { id: id, chip: t, pre: 'about', w: mine(t), noun: mine(t), own: true }; }
  // Turns your own words round when every part of them starts with a verb it knows: “made tea and called Anna”. Otherwise it leaves them alone.
  function turn(t, how) { var ok = true, out = String(t).split(/(, | and then | then | and )/).map(function (s, i) { var w = i % 2 ? '' : (s.match(/^[A-Za-z]+(?![A-Za-z\u2019'-])/) || [''])[0], x = verb(how, w); if (i % 2) return s; if (!x) ok = false; return x + s.slice(w.length); }).join(''); return ok ? out : ''; }
  function verb(how, w) { return Object.prototype.hasOwnProperty.call(how, w.toLowerCase()) ? how[w.toLowerCase()] : ''; }
  // base: written for what you’ll do (“call my mum”). All others are written as something you did (“called my mum”).
  function didOf(id) {
    if (C.did[id]) return C.did[id]; var o = own('did', id), l = o ? o.label : id, b = !!(o && o.base), x = mine(turn(l, b ? C.PAST : C.BASE)), t = mine(l);
    return b ? { id: id, past: x || 'did this: \u201c' + t + '\u201d', now: t, own: true } : { id: id, past: t, now: x || 'do this: \u201c' + t + '\u201d', own: true };
  }
  function past(id, who) { return fill(didOf(id).past, who); }
  function now(id, who) { return fill(didOf(id).now, who); }
  // A sentence in pieces: {t: text, k: kind, id: which one}. The kinds mark the words you chose yourself.
  function feelParts(w, who, then) {
    var I = who === 'I';
    if (w === 'Not sure') return [{ t: then ? (I ? 'I was ' : 'you were ') : (I ? 'I\u2019m ' : 'you\u2019re ') }, { t: 'not sure', k: 'feel', id: 'mixed' }, { t: ' how ' + (I ? 'I ' : 'you ') + (then ? 'felt' : 'feel') }];
    if (w === 'Mixed') return [{ t: (I ? 'I ' : 'you ') + (then ? 'had ' : 'have ') }, { t: 'mixed feelings', k: 'feel', id: 'mixed' }];
    return [{ t: (I ? 'I ' : 'you ') + (then ? 'felt ' : 'feel ') }, { t: wordOf(w).say, k: 'feel', id: wordOf(w).fam }];
  }
  // w: the feeling, as a word or as the name of its group (f).
  function link(id, w, f) { var a = id && aboutOf(id), l = C.LINK[cap(w || '')] || C.LINK[f || wordOf(cap(w || '')).fam]; return a && a.pre !== 'about' ? a.pre : l ? l[a && C.PEOPLE.indexOf(id) >= 0 ? 1 : 0] : 'about'; }
  function aboutParts(ids, who, w, f) {
    var out = [], last = ''; (ids || []).forEach(function (id, i) { var a = aboutOf(id), p = link(id, w, f); out.push({ t: (i ? ' and ' : ' ') + (p === last ? '' : p + ' ') }); out.push({ t: fill(a.w, who), k: 'about', id: id }); last = /^(how|what)/.test(a.w) ? '' : p; });
    return out;
  }
  function didParts(ids, who) { var out = []; (ids || []).forEach(function (id, i) { if (i) out.push({ t: i === ids.length - 1 ? ' and ' : ', ' }); out.push({ t: past(id, who), k: 'did', id: id }); }); return out; }
  function moment(m, who, then) {
    var out = feelParts(m.word, who, then).concat(aboutParts(m.about, who, m.word));
    if (m.did && m.did.length) out = out.concat([{ t: ', and ' + (who === 'I' ? 'I ' : 'you ') }], didParts(m.did, who));
    // What you were going to do is never told as something you did.
    else if (trying(m)) out = out.concat([{ t: then ? ', and wanted to ' : who === 'I' ? ', and now I\u2019ll ' : ', and now you\u2019ll ' }, { t: now(m.tried, who), k: 'did', id: m.tried }]);
    out.push({ t: '.' }); if (m.after) out.push({ t: ' ' + fill(C.AFTER[m.after][1], who) });
    return out;
  }
  // What a day was mostly like, once there's enough to say so: at least three moments, and more than half of them in one group, but not all.
  function mostly(ms) { var c = count(ms, fam), k = most(c)[0], n = k ? c[k].length : 0; return ms.length > 2 && k !== 'mixed' && n / ms.length > 0.5 && n < ms.length ? { say: nameFor(c[k], k), n: n, m: ms.length } : null; }
  function plain(parts) { return cap(parts.map(function (p) { return p.t; }).join('')); }
  // The day in one line, in the order it happened.
  function line(ms, today) {
    var w = []; ms.forEach(function (m) { var s = m.word === 'Mixed' ? 'mixed' : m.word === 'Hopeless' ? 'a heavy moment' : wordOf(m.word).say; if (w[w.length - 1] !== s) w.push(s); });
    if (!w.length) return '';
    // One feeling gets its time of day, so it never sounds as if the whole day has to stay that way.
    if (w.length === 1) { var ps = []; if (today) ms.forEach(function (m) { var p = C.PARTS[part(m.ts)][2]; if (ps.indexOf(p) < 0) ps.push(p); }); return cap(w[0]) + (ps.length && ps.length < 3 ? ' ' + join(ps) : '') + '.'; }
    if (w.length > 4) return 'Started ' + w[0] + ', ' + (today ? 'now ' : 'ended ') + w[w.length - 1] + '.';
    return cap(w.slice(0, -1).join(w.length > 3 ? ', ' : ', then ')) + ', then ' + w[w.length - 1] + '.';
  }

  // ---------- Looking things up ----------
  // The word you picked decides, not the place of the sphere.
  function hard(m) { return !!C.GROUP[fam(m)].hard; }
  function light(m) { return fam(m) !== 'mixed' && !hard(m); }
  // The word hopeless, or worrying words in a note or in words of your own. As in version 1, this comes before anything else.
  // SURE counts everywhere. MAYBE can also mean something harmless (“I can’t take it any more” about the neighbours), so in a moment it only counts when the feeling isn’t a good one.
  // A list of words can miss things, and this one is only English. That's why "Need help now?" is always on Today.
  var PLACE = '(?! (?:here|there|in|with|at|near|next|together|alone|on my own|out of|from))', OVER = '(?=[^a-z]*$|[.,;:!?/\u2026]| like th| any ?(?:more|longer)| living| with (?:this|life|my life))', DONT = '(?:do not|don.?t|did not|didn.?t|never|no longer) (?:really |even |just )?(?:want to|wanna) ';
  var SURE = [
    'suicid', '\\bkms\\b', 'unaliv', 'kill(?:ed|ing)? my ?self(?! laugh)', 'end(?:ed|ing)? my (?:own )?life', '(?:take|taking|took|taken) my (?:own )?life(?! (?:back|in|into|to|seriously|one))',
    '(?:want(?:ed|ing)? to|wanna|ready to|rather|wish(?:ed)? to) (?:just )?(?:die|be dead)(?! (?:of|from|than|laugh))', 'wish(?:ed)? i (?:was|were) (?:dead|gone|never born|not alive)', 'wish(?:ed)? i(?:.?d| had)? never (?:been |was |were )?born', 'wish(?:ed)? i (?:didn.?t|did not) exist',
    'better off (?:dead|without me|if i.?(?:m| am| was| were) (?:dead|gone|not)|if i (?:died|(?:wasn|weren).?t (?:here|around|alive|born)))', DONT + '(?:live|be alive|exist)' + PLACE,
    '(?:no|any|the|a) (?:reason to (?:live|be alive|go on|keep living)|point (?:in |of |to )?(?:living|being alive))' + PLACE, 'nothing (?:left )?to live for', '(?:n.?t|not|no longer|hardly|never) worth living',
    'self.?harm', '(?:hurt|hurting|harm|harmed|harming) my ?self(?! (?:at (?:the gym|work|training|football)|while|playing|training|running|lifting|climbing|cooking))', 'cut(?:ting)? my ?self(?! (?:some|a (?:slack|break|piece|slice)|shaving|cooking|while|off|short|loose|out))',
    'overdos(?:ed|e|ing)\\b(?! (?:on|of) (?:coffee|caffeine|sugar|chocolate|work))', '(?:too many|a (?:lot|handful|bunch|pack|packet) of) (?:sleeping )?(?:pills|tablets|meds|painkillers|medication)', 'swallowed (?:all|the|my) (?:the |my )?(?:pills|tablets|meds|painkillers|medication)'
  ].join('|'), MAYBE = [
    'hopeless(?! (?:at|with))', 'end(?:ed|ing)? it all', '(?:want(?:ed|ing)? to|wanna|going to|gonna|ready to|think(?:ing)? (?:of|about)|thought (?:of|about)) (?:just )?end(?:ing)? (?:it|things|everything)(?! (?:with|between))',
    '(?:want|wanted|wish|need|needed) (?:it all|all of it|it|this all|everything|my life) (?:to |would )(?:just |all )?(?:end|stop,? forever)', 'can(?:.?t|not| not) (?:go on|keep going|do this|do it|take it|take this)' + OVER,
    DONT + '(?:be here|wake up)(?! (?:early|at|so|for|with|this|that|late|before))', DONT + 'go on' + OVER, 'wish(?:ed)? i (?:wasn.?t|weren.?t|was not|were not) (?:here|alive|around|born)',
    '(?:wish|wished|hope|hoped|hoping|could|want to|wanna|would) (?:i )?(?:could |would |can )?(?:just )?(?:sleep and |go to sleep and )?(?:never|not|don.?t|won.?t|didn.?t|wouldn.?t) (?:just |have to )?(?:wake up|be here|exist|be alive)(?! (?:early|on time|in time|late|before|so|at))',
    '(?:no|see (?:a|any)) way out(?! of (?:the|this|my) (?:meeting|traffic|party|call))', '(?:tired|sick) of (?:living|being alive|existing|life|my life)' + PLACE, '(?:burn|burned|burnt|burning|hit|hitting|punch|punched|punching|starve|starved|starving) my ?self(?! (?:out|cooking|on|while|with (?:the|my|hot)))',
    'jump(?:ed|ing)? (?:off|from|out of|in front of) (?:a |the |that |my )?(?:bridge|roof|building|balcony|window|cliff|train|car|bus)', '(?:cutting|harming|burning) again', '(?:started|been) cutting(?! (?:down|back|out|calories|carbs|the|my hair))',
    '(?:want(?:ed|ing)? to|wanna) (?:just )?(?:disappear|vanish|be gone)', 'better without me', '(?:life|living) (?:is|feels|seems) (?:so |just |completely )?(?:pointless|meaningless|worthless|not worth)', 'die in my sleep'
  ].join('|');
  var SURES = new RegExp(SURE, 'gi'), BOTH = new RegExp(SURE + '|' + MAYBE, 'gi');
  function found(t, sure) { return t ? (t.match(sure ? SURES : BOTH) || []).map(function (x) { return x.toLowerCase(); }) : []; }
  // Text that belongs to no moment: a sentence about yourself, a plan, something you did that day.
  // was: what it said before. Then only something new counts.
  function worry(t, was) { var b = found(String(was || '')); return found(String(t || '')).some(function (x) { return b.indexOf(x) < 0; }); }
  // Everything worrying in a moment, so that after a change it's clear whether something was added.
  function alarms(m) { var l = m.note ? [m.note] : []; [['about', m.about], ['did', m.did], ['did', trying(m) ? [m.tried] : []]].forEach(function (k) { (k[1] || []).forEach(function (id) { var o = own(k[0], id); if (o) l.push(o.label); }); }); return (m.word === 'Hopeless' ? ['the word'] : []).concat(found(l.join(' / '), light(m))); }
  function heavy(m) { return alarms(m).length > 0; }
  // Words of your own that are never offered or asked about: worrying ones, and those you've removed.
  function shy(k, id) { var o = own(k, id); return !!o && worry(o.label); }
  function offered(k, id) { var o = own(k, id); return !o || (!o.off && !worry(o.label)); }
  // After worrying words the way to help stays on Today until you put it away, at most until the next evening. Nothing else is asked for four hours.
  // data.care is when the question was last asked. The words can also be added to a moment later, or be written somewhere else.
  function watch(data, at) {
    var c = data.care && data.care.at <= at && at - data.care.at < 20 * HOUR ? data.care : null, m = data.moments.filter(function (x) { return x.ts <= at && at - x.ts < 20 * HOUR && heavy(x); }).sort(function (a, b) { return a.ts - b.ts; }).pop();
    return c && (!m || c.at >= m.ts) ? { at: c.at, done: !!c.done, m: m } : m ? { at: m.ts, done: !!m.cared, m: m } : null;
  }
  // The hours after a very low moment: no questions.
  function quiet(data, at) { var w = watch(data, at); return (!!w && (!w.done || at - w.at < 4 * HOUR)) || data.moments.some(function (m) { return m.ts <= at && at - m.ts < 4 * HOUR && fam(m) === 'low' && m.p < 22; }); }
  function fam(m) { return wordOf(m.word).fam; }
  function count(list, f) { var o = {}; list.forEach(function (m) { [].concat(f(m) || []).forEach(function (k) { if (k) (o[k] = o[k] || []).push(m); }); }); return o; }
  function most(o) { return Object.keys(o).sort(function (a, b) { return o[b].length - o[a].length || (a < b ? -1 : 1); }); }
  function ids(l) { return l.map(function (m) { return m.id; }); }
  function onDay(data, key) { return data.moments.filter(function (m) { return of(m) === key; }).sort(function (a, b) { return a.ts - b.ts; }); }
  function day(data, key) { return data.days[key] || { acts: [], like: [] }; }
  function any(data, key) { var d = data.days[key]; return !!d && !!(d.acts.length || (d.good && d.good.length)) || data.moments.some(function (m) { return of(m) === key; }); }
  // Everything you could choose from in the evening: what you added, and what you did in that day's moments.
  function could(data, key) { var d = day(data, key), l = d.acts.slice(); if (d.picked) onDay(data, key).forEach(function (m) { (m.did || []).forEach(function (a) { if (l.indexOf(a) < 0) l.push(a); }); }); return l.filter(example); }
  // Your own answers come first, then the usual ones for this feeling.
  function rank(data, kind, f, base) {
    var s = {}; base.forEach(function (id, i) { s[id] = 1 - i * 0.05; });
    data.moments.forEach(function (m) { (m[kind] || []).forEach(function (id) { if (s[id] == null) { if ((kind === 'did' && fam(m) !== f) || !offered(kind, id)) return; s[id] = C[kind][id] ? 0 : 0.6; } s[id] += fam(m) === f ? 0.5 : (kind === 'about' ? 0.06 : 0); }); });
    return Object.keys(s).sort(function (a, b) { return s[b] - s[a]; });
  }

  // ---------- Noticing ----------
  // A pattern needs at least five moments in the last eight weeks, and it has to happen clearly more often than it otherwise does for this person.
  // Without that comparison, made-up diaries full of pure chance showed "patterns" to everyone. "Usually" from two out of three, "often" from more than half.
  var RULE = { least: 5, usual: 2 / 3, weeks: 8, gap: 0.25, luck: 0.002, days: 3 };
  // How likely n or more out of m would be if this only happened as often as it otherwise does (p). Small means: probably not luck.
  function luck(n, m, p) { var t = 1, s = 0, k; for (k = 0; k < n; k++) t *= (m - k) / (k + 1) * p; t *= Math.pow(1 - p, m - n); for (k = n; k <= m; k++) { s += t; t *= (m - k) / (k + 1) * p / (1 - p); } return s; }
  function clear(n, m, r, R) { return m >= RULE.least && R >= RULE.least && n / m > 0.5 && n / m - r / R >= RULE.gap && luck(n, m, (r + 1) / (R + 2)) < RULE.luck; }
  // What a group is called in this diary: your own words, never a stronger one. “Stressed”, or “stressed or overwhelmed”. brief: only the word you picked most.
  function nameFor(list, f, brief) {
    var w = count(list, function (m) { return m.word; }), top = most(w).filter(function (x) { return x !== 'Hopeless'; }), a = top[0], b = top[1], joined = /,| and /;
    if (f === 'mixed' || !a || (w.Hopeless && w.Hopeless.length > list.length / 2)) return C.GROUP[f].say;
    return brief || !b || w[a].length / list.length >= 0.6 || joined.test(wordOf(a).say + wordOf(b).say) ? wordOf(a).say : wordOf(a).say + ' or ' + wordOf(b).say;
  }
  // Something the app may hold up as an example of what helped.
  function example(id) { return C.COSTS.indexOf(id) < 0 && !shy('did', id); }
  // Rest is good for tiredness. For someone who is low or lonely it can also mean pulling back, so the app doesn’t suggest it there.
  function holds(id, f) { return example(id) && offered('did', id) && !(id === 'rest' && (f === 'low' || f === 'lonely' || f === 'flat')); }
  // "When I help someone, I'm usually glad I did." Or "... glad I was", for something you were.
  function gladParts(id, who, o) { var I = who === 'I', me = I ? 'I' : 'you'; return [{ t: 'When ' + me + ' ' }, { t: now(id, who), k: 'did', id: id }, { t: ', ' + me + (I ? '\u2019m ' : '\u2019re ') + often(o) + ' glad ' + me + (/^\{am\} /.test(didOf(id).now) ? (I ? ' was.' : ' were.') : ' did.') }]; }
  function often(o) { return o.n / o.m >= RULE.usual ? 'usually' : 'often'; }
  function notice(data, at) {
    var from = at - RULE.weeks * 7 * DAY, M = data.moments.filter(function (m) { return m.ts >= from && m.ts <= at; }), out = [];
    var told = M.filter(function (m) { return m.did && m.did.length; }), me = function (who) { return who === 'I' ? 'I' : 'you'; };

    // 1. What I do with a feeling.
    var byF = count(told, fam);
    Object.keys(byF).forEach(function (f) {
      if (f === 'mixed') return;
      var seen = {}, byA = count(byF[f], function (m) { return m.about; });
      var look = function (list, a) {
        if (list.length < RULE.least) return;
        var d = count(list, function (m) { return m.did; }), other = told.filter(function (m) { return fam(m) !== f && (C.GROUP[f].hard ? hard(m) : light(m)); });
        most(d).forEach(function (k) {
          var r = other.filter(function (m) { return m.did.indexOf(k) >= 0; }).length;
          if (seen[k] || !clear(d[k].length, list.length, r, other.length) || shy('did', k)) return; seen[k] = 1; var nm = nameFor(list, f);
          out.push({ key: ['habit', f, a || '', k].join(':'), kind: 'habit', fam: f, about: a, did: k, name: nm, side: C.GROUP[f].hard ? 'hard' : 'good', n: d[k].length, m: list.length, hit: ids(d[k]), all: ids(list), rest: [r, other.length], say: function (who) {
            return [{ t: 'When ' + me(who) + ' feel ' }, { t: nm, k: 'feel', id: f }].concat(aboutParts(a ? [a] : [], who, nm, f), [{ t: ', ' + me(who) + ' ' + often(this) + ' ' }, { t: now(k, who), k: 'did', id: k }, { t: '.' }]); } });
        });
      };
      most(byA).forEach(function (a) { if (a !== 'none' && !shy('about', a)) look(byA[a], a); }); look(byF[f], '');
    });

    // 2. What happens afterwards. Always next to what happens with everything else, because many feelings ease by themselves.
    var ended = told.filter(function (m) { return hard(m) && m.after; }), byD = count(ended, function (m) { return m.did; });
    Object.keys(byD).forEach(function (k) {
      var l = byD[k]; if (l.length < RULE.least || shy('did', k)) return;
      var up = function (m) { return m.after === 'lighter'; }, g = l.filter(up), rest = ended.filter(function (m) { return m.did.indexOf(k) < 0; }), r = rest.filter(up).length;
      var good = example(k) && clear(g.length, l.length, r, rest.length), bad = clear(l.length - g.length, l.length, rest.length - r, rest.length); if (!good && !bad) return;
      var hit = good ? g : l.filter(function (m) { return !up(m); });
      out.push({ key: ['after', k, good ? 'up' : 'no'].join(':'), kind: 'after', did: k, good: good, side: good ? 'good' : 'hard', n: hit.length, m: l.length, hit: ids(hit), all: ids(l), rest: [good ? r : rest.length - r, rest.length], say: function (who) {
        return [{ t: 'When ' + me(who) + ' ' }, { t: now(k, who), k: 'did', id: k }, { t: ', ' + me(who) + ' ' + often(this) + (good ? '' : ' don\u2019t') + ' feel better afterwards.' }]; } });
    });

    // 3. What lifts me and what weighs on me.
    var byR = count(M, function (m) { return m.about; });
    Object.keys(byR).forEach(function (a) {
      var l = byR[a], g = l.filter(light), h = l.filter(hard); if (l.length < RULE.least || a === 'none' || shy('about', a)) return;
      var o = M.filter(function (m) { return l.indexOf(m) < 0; }), og = o.filter(light).length, oh = o.filter(hard).length, up = clear(g.length, l.length, og, o.length), down = clear(h.length, l.length, oh, o.length); if (!up && !down) return;
      out.push({ key: ['about', a, up ? 'up' : 'down'].join(':'), kind: 'about', about: a, good: up, side: up ? 'good' : 'hard', n: (up ? g : h).length, m: l.length, hit: ids(up ? g : h), all: ids(l), rest: [up ? og : oh, o.length], say: function (who) {
        return [{ t: cap(fill(aboutOf(a).noun, who)), k: 'about', id: a }, { t: ' ' + often(this) + (up ? ' lifts ' : ' weighs on ') + (who === 'I' ? 'me.' : 'you.') }]; } });
    });

    // 4. My days: one part of the day is clearly heavier than the rest.
    var H = M.filter(hard), byP = count(M, function (m) { return part(m.ts); });
    Object.keys(byP).forEach(function (p) {
      var l = byP[p], h = l.filter(hard), r = M.length - l.length, rh = H.length - h.length; if (!clear(h.length, l.length, rh, r)) return;
      out.push({ key: 'part:' + p, kind: 'part', part: p, side: 'days', n: h.length, m: l.length, hit: ids(h), all: ids(l), rest: [rh, r], say: function (who) { return [{ t: C.PARTS[p][0], k: 'about' }, { t: ' are ' + often(this) + ' harder for ' + (who === 'I' ? 'me.' : 'you.') }]; } });
    });

    // 5. What I'm glad about: what I did on a day, and chose for "Today I'm glad I ..." in the evening.
    var acts = {}, like = {}; Object.keys(data.days).forEach(function (k) { if (dayAt(k, 12) < from) return; var d = data.days[k]; could(data, k).forEach(function (a) { (acts[a] = acts[a] || []).push(k); if ((d.like || []).indexOf(a) >= 0) (like[a] = like[a] || []).push(k); }); });
    var actsAll = 0, likeAll = 0; Object.keys(acts).forEach(function (a) { actsAll += acts[a].length; likeAll += (like[a] || []).length; });
    Object.keys(acts).forEach(function (a) {
      var l = acts[a], g = like[a] || [], oa = actsAll - l.length, ol = likeAll - g.length; if (!clear(g.length, l.length, ol, oa) || shy('did', a)) return;
      out.push({ key: 'like:' + a, kind: 'like', did: a, side: 'like', n: g.length, m: l.length, hit: g.map(function (k) { return 'a:' + a + ':' + k; }), all: l.map(function (k) { return 'a:' + a + ':' + k; }), rest: [ol, oa], say: function (who) { return gladParts(a, who, this); } });
    });
    // What you do with hard moments is asked first; what you already know (“calm outdoors”) comes last.
    var w = { habit: 1.25, after: 0.95, like: 1, about: 0.8, part: 0.75 };
    out.forEach(function (o) { o.score = (o.n / o.m - 0.35) * Math.sqrt(o.m) * (o.kind === 'habit' && (o.fam === 'calm' || o.fam === 'good') ? 0.55 : w[o.kind]); });
    return out.sort(function (a, b) { return b.score - a.score || (a.key < b.key ? -1 : 1); });
  }
  // The next question: never one you've answered, at most one in three days, and none in the hours after a very low moment.
  // A date after today comes from a time when the clock was wrong. It doesn't count, or the app would stay silent until then.
  function asked(data, at) { var t = dayKey(at), since = addDays(t, -RULE.days), just = function (d) { return !!d && d > since && d <= t; }; return Object.keys(data.answers).some(function (k) { return just(data.answers[k].on); }) || just(data.asked); }
  function question(data, at, more) {
    if (!more && asked(data, at)) return null;
    if (quiet(data, at)) return null;
    // Something you're already changing needs no second question about how it ends.
    var changing = {}; data.plans.forEach(function (p) { if (p.old) changing[p.old] = 1; });
    // First "is this what you do?", and only then "this is how it ends".
    var all = notice(data, at), waiting = {}; all.forEach(function (p) { if (p.kind === 'habit' && !data.answers[p.key]) waiting[p.did] = 1; });
    var list = all.filter(function (p) { return !data.answers[p.key] && !(p.kind === 'after' && (changing[p.did] || waiting[p.did])); }), last = Object.keys(data.answers).sort(function (a, b) { return data.answers[a].on < data.answers[b].on ? 1 : -1; })[0];
    // Good things get as much room as hard ones: after a hard one comes a good one, and the very first one is good if there is one.
    var good = list.filter(function (p) { return (p.side === 'good' || p.side === 'like') && example(p.did); })[0], hardOne = list.filter(function (p) { return p.side === 'hard' || p.side === 'days'; })[0], wasHard = !last || (last.split(':')[0] === 'habit' && C.GROUP[last.split(':')[1]] && C.GROUP[last.split(':')[1]].hard) || /:(no|down)$/.test(last);
    return (wasHard ? good : hardOne) || list[0] || null;
  }

  // Before there's enough for a question: what came up most, as a plain count, if it's at least one in five. A different one each day.
  function soFar(data, at) {
    // “So far” in the first four weeks, then “lately”: the last three. Someone who is getting better shouldn’t keep reading about the weeks before.
    var old = data.moments.some(function (m) { return m.ts < at - 28 * DAY; }), M = data.moments.filter(function (m) { return m.ts >= at - (old ? 21 : 28) * DAY && m.ts <= at; }), pick = function (kind, f) { var c = count(M, f), k = most(c).filter(function (x) { return x !== 'none' && x !== 'mixed' && !(kind !== 'feel' && shy(kind, x)); }); return k[0] && !(c.mixed && c.mixed.length >= c[k[0]].length) && c[k[0]].length > 1 && c[k[0]].length >= M.length / 5 && (kind !== 'did' || example(k[0])) && !(k[1] && c[k[1]].length === c[k[0]].length) ? { kind: kind, id: k[0], name: kind === 'feel' ? nameFor(c[k[0]], k[0]) : '', n: c[k[0]].length, m: M.length, hit: ids(c[k[0]]), all: ids(M) } : null; };
    if (M.length < 4) return null; var l = [pick('about', function (m) { return m.about; }), pick('did', function (m) { return m.did; }), pick('feel', fam)].filter(Boolean), o = l[Math.floor(dayAt(dayKey(at), 12) / DAY / 2) % (l.length || 1)]; if (!o) return null;
    o.parts = o.kind === 'about' ? [{ t: cap(fill(aboutOf(o.id).noun, 'you')), k: 'about', id: o.id }, { t: ' came up most.' }] : o.kind === 'did' ? [{ t: 'What you did most: ' }, { t: past(o.id, 'you'), k: 'did', id: o.id }, { t: '.' }] : [{ t: 'You felt ' }, { t: o.name, k: 'feel', id: o.id }, { t: ' most often.' }];
    return o;
  }
  // Every other day one moment is told as a memory: a hard one that got better after something you did, or a good one. The last five of each take turns.
  function memory(data, at) {
    var t = dayKey(at), l = [], M = data.moments.filter(function (m) { return m.ts >= at - RULE.weeks * 7 * DAY && of(m) < t && !heavy(m) && (m.did || []).every(example); }).sort(function (a, b) { return b.ts - a.ts; });
    var up = M.filter(function (m) { return hard(m) && m.after === 'lighter' && m.did && m.did.length; }), good = M.filter(function (m) { return light(m) && m.about && m.about.length && m.about.every(function (a) { return C.MORE.indexOf(a) >= 0 || aboutOf(a).own; }); });
    for (var i = 0; i < 5; i++) { if (up[i]) l.push(up[i]); if (good[i]) l.push(good[i]); } var m = l[Math.floor(dayAt(t, 12) / DAY / 2) % (l.length || 1)]; if (!m) return null;
    return { kind: 'memory', m: m, good: light(m), n: 1, hit: [m.id], all: [m.id] };
  }
  // What helped the last times you felt like this, more often than not. The same feeling about the same thing comes first, even after one time.
  // Without that it has to be at least twice, and make sense with what it's about now.
  function helped(data, m) {
    var M = data.moments.filter(function (x) { return x !== m && x.ts < m.ts && fam(x) === fam(m) && hard(x) && x.after && x.did && x.did.length; }), up = function (l) { return l.filter(function (x) { return x.after === 'lighter'; }).length; };
    var best = function (l, least, a) {
      var c = count(l, function (x) { return x.did; }), id = Object.keys(c).filter(function (k) { return holds(k, fam(m)) && (a || can(data, k, m)) && (m.did || []).indexOf(k) < 0 && up(c[k]) >= least && up(c[k]) / c[k].length >= 0.6; }).sort(function (a, b) { return up(c[b]) - up(c[a]) || up(c[b]) / c[b].length - up(c[a]) / c[a].length || (a < b ? -1 : 1); })[0], w = id && Object.keys(count(c[id], function (x) { return x.word; }));
      return id ? { did: id, n: up(c[id]), m: c[id].length, about: a || '', name: w.length === 1 ? wordOf(w[0]).say : 'like this' } : null;
    }, near = null;
    (m.about || []).forEach(function (a) { if (a === 'none' || shy('about', a)) return; var b = best(M.filter(function (x) { return (x.about || []).indexOf(a) >= 0; }), 1, a); if (b && (!near || b.n > near.n)) near = b; });
    return near || best(M, 2);
  }
  // The same for a plan: what helped with this feeling (and this reason) first, then what helped with hard moments at all.
  function helpers(data, f, a, not, close) {
    var E = data.moments.filter(function (m) { return hard(m) && m.after && m.did && m.did.length; }), c = count(E, function (m) { return m.did; }), up = function (l) { return l.filter(function (m) { return m.after === 'lighter'; }).length; };
    var fits = function (l, least) { return up(l) >= least && up(l) / l.length >= 0.6 ? up(l) : 0; }, score = {}, pm = { fam: f, word: '', about: a ? [a] : [] }; Object.keys(c).forEach(function (k) {
      if (k === not || C.SWAP[k] && k !== 'rest' || !holds(k, f)) return; var same = c[k].filter(function (m) { return fam(m) === f; }), near = a ? same.filter(function (m) { return (m.about || []).indexOf(a) >= 0; }) : [];
      score[k] = fits(near, 1) ? 2e3 + up(near) : !can(data, k, pm) ? 0 : fits(same, a ? 2 : 1) ? 1e3 + up(same) : close ? 0 : fits(c[k], 2);
    });
    return Object.keys(score).filter(function (k) { return score[k]; }).sort(function (x, y) { return score[y] - score[x] || (x < y ? -1 : 1); });
  }
  // How it felt after the times you did this.
  function ends(data, list) { var l = data.moments.filter(function (m) { return list.indexOf(m.id) >= 0 && m.after; }); return { n: l.filter(function (m) { return m.after === 'lighter'; }).length, m: l.length }; }
  // What has happened since you said yes to a sentence.
  function since(data, l, at) {
    if (!l.key) return null; var k = l.key.split(':'), M = data.moments.filter(function (m) { return m.ts > l.ts && m.ts <= at; }), s, n;
    if (k[0] === 'habit') { s = M.filter(function (m) { return fam(m) === k[1] && (!k[2] || (m.about || []).indexOf(k[2]) >= 0) && m.did && m.did.length; }); n = s.filter(function (m) { return m.did.indexOf(k[3]) >= 0; }); }
    if (k[0] === 'after') { s = M.filter(function (m) { return hard(m) && m.after && (m.did || []).indexOf(k[1]) >= 0; }); n = s.filter(function (m) { return (m.after === 'lighter') === (k[2] === 'up'); }); }
    if (k[0] === 'about') { s = M.filter(function (m) { return (m.about || []).indexOf(k[1]) >= 0; }); n = s.filter(k[2] === 'up' ? light : hard); }
    if (k[0] === 'part') { s = M.filter(function (m) { return part(m.ts) === k[1]; }); n = s.filter(hard); }
    if (k[0] === 'like') { s = Object.keys(data.days).filter(function (d) { return dayAt(d, 12) > l.ts && could(data, d).indexOf(k[1]) >= 0; }); n = s.filter(function (d) { return data.days[d].like.indexOf(k[1]) >= 0; }); }
    return { n: n.length, m: s.length };
  }
  // "going for a walk" from "go for a walk".
  function ing(t) { var v = function (s) { return s.replace(/^[a-z]+/, function (w) { return /^(am|are)$/.test(w) ? 'being' : /^(set|get|let|put|snap|plan|stop|cancel)$/.test(w) ? w + w.slice(-1) + 'ing' : /[^e]e$/.test(w) ? w.slice(0, -1) + 'ing' : w + 'ing'; }); }; return t.split(' or ').map(function (s, i) { return !i || /^(have|study|practise) ?/.test(s) ? v(s) : s; }).join(' or '); }

  // People change. A sentence you said yes to, that has come true less than one time in three since then, is asked again.
  function still(data, at, more) {
    if ((!more && asked(data, at)) || quiet(data, at)) return null; var out = null; data.lines.forEach(function (l) {
      if (out || !l.key || l.old || l.kept) return; var k = l.key.split(':'); if (k[0] !== 'habit') return;
      var c = since(data, l, at); if (c.m >= 4 && c.n / c.m < 1 / 3) out = { line: l, n: c.n, m: c.m };
    });
    return out;
  }
  // What a kept sentence says. Your own words stay as you wrote them.
  function lineParts(l, who) {
    if (l.text) return [{ t: l.text }]; var k = l.key.split(':'), I = who === 'I', o = { n: l.n || 1, m: l.m || 1 }, me = I ? 'I' : 'you';
    if (k[0] === 'habit') return [{ t: 'When ' + me + ' feel ' }, { t: l.name || C.GROUP[k[1]].say, k: 'feel', id: k[1] }].concat(aboutParts(k[2] ? [k[2]] : [], who, l.name || C.GROUP[k[1]].say, k[1]), [{ t: ', ' + me + ' ' + often(o) + ' ' }, { t: now(k[3], who), k: 'did', id: k[3] }, { t: '.' }]);
    if (k[0] === 'after') return [{ t: 'When ' + me + ' ' }, { t: now(k[1], who), k: 'did', id: k[1] }, { t: ', ' + me + ' ' + often(o) + (k[2] === 'up' ? '' : ' don\u2019t') + ' feel better afterwards.' }];
    if (k[0] === 'about') return [{ t: cap(fill(aboutOf(k[1]).noun, who)), k: 'about', id: k[1] }, { t: ' ' + often(o) + (k[2] === 'up' ? ' lifts ' : ' weighs on ') + (I ? 'me.' : 'you.') }];
    if (k[0] === 'part') return [{ t: C.PARTS[k[1]][0], k: 'about' }, { t: ' are ' + often(o) + ' harder for ' + (I ? 'me.' : 'you.') }];
    return gladParts(k[1], who, o);
  }

  // ---------- Plans ----------
  function planFor(data, m) { return data.plans.filter(function (p) { return p.state === 'on' && p.fam === fam(m) && (!p.about || (m.about || []).indexOf(p.about) >= 0); })[0] || null; }
  // Did the plan happen? Counted over the moments where it could have.
  function planCount(data, p) { var l = data.moments.filter(function (m) { return m.ts > p.since && fam(m) === p.fam && (!p.about || (m.about || []).indexOf(p.about) >= 0) && m.did && m.did.length; }), did = l.filter(function (m) { return m.did.indexOf(p.did) >= 0; }), e = did.filter(function (m) { return m.after; }); return { n: did.length, m: l.length, up: e.filter(function (m) { return m.after === 'lighter'; }).length, ended: e.length }; }
  function planParts(p, who) { var I = who === 'I'; return [{ t: 'When ' + (I ? 'I' : 'you') + ' feel ' }, { t: p.name || C.GROUP[p.fam].say, k: 'feel' }].concat(aboutParts(p.about ? [p.about] : [], who, p.name || C.GROUP[p.fam].say, p.fam), [{ t: I ? ', I\u2019ll ' : ', you\u2019ll ' }, { t: now(p.did, who), k: 'did' }, { t: '.' }]); }
  // ---------- What fits ----------
  // The feeling alone isn’t enough: drained because of work needs something else than drained for no clear reason. r is a rule from C.FITS or C.DOFITS.
  // With two reasons it has to be for one of them and against none. Going over something again and again counts as overthinking. lax: only the feeling and the hour count.
  function famOf(m) { return m.fam || fam(m); }
  function glad(f) { return !C.GROUP[f].hard && f !== 'mixed'; }
  function whys(m) { var a = (m.about || []).map(function (x) { return C.about[x] ? x : 'own'; }); if (a.length > 1) a = a.filter(function (x) { return x !== 'none'; }); return a.length ? a : ['skip']; }
  // Is one of these true: a feeling, a reason, or both as in “angry+work”?
  function match(l, m) { var f = famOf(m), a = whys(m); if ((m.did || []).indexOf('over') >= 0) a = a.concat('think'); return (l || []).some(function (x) { return x.split('+').every(function (p) { return p === m.word || p === f || a.indexOf(p) >= 0; }); }); }
  function right(r, m, lax) {
    if (!r) return true; if ((r.w && !match(r.w, m)) || match(r.x, m) || (r.h && m.ts && !within(new Date(m.ts).getHours(), r.h))) return false;
    return !!lax || ((!r.a || match(r.a, m)) && !match(r.not, m));
  }
  // Something to do fits, or you’ve done it before with this feeling for the same reason.
  function can(data, id, m) {
    var r = C.DOFITS[id]; return right(r, m) || (right(r, m, true) && data.moments.some(function (x) { return x.id !== m.id && fam(x) === famOf(m) && (x.did || []).indexOf(id) >= 0 && (x.about || []).some(function (a) { return a !== 'none' && (m.about || []).indexOf(a) >= 0; }); }));
  }
  // Which list of tips is for this feeling. Tired isn’t sad, jealous isn’t angry, stuck isn’t bored.
  function kind(m) { var f = famOf(m); return { Numb: 'numb', Hopeless: 'hopeless', Restless: 'restless', Scared: 'scared', Stuck: 'stuck' }[m.word] || (f === 'worry' ? 'worried' : f); }
  // Waiting, being alone and overthinking are situations of their own.
  function shelf(m) { var a = m.about || [], k = kind(m), f = famOf(m); if (k === 'hopeless') return k; if (a.indexOf('news') >= 0) return 'waiting'; if (f === 'angry' || f === 'envy') return f; if (f === 'lonely' || (a.indexOf('alone') >= 0 && f === 'low')) return 'lonely'; return a.indexOf('think') >= 0 ? 'think' : k; }
  // The tips that fit, best first: what this reason needs, then what this feeling needs, then what’s fine with any hard feeling. own: without those last ones.
  function ideasFor(m, late, own) {
    var sh = shelf(m), k = kind(m), S = late ? C.NIGHT : C.FOR, l = []; whys(m).forEach(function (x) { l = l.concat(C.BY[x] || []); });
    l = l.concat(S[sh] || [], S[k] || [], own || late ? [] : C.ANY); l = l.filter(function (x, i) { return l.indexOf(x) === i && right(C.FITS[x], m) && (!late || C.FITS[x].n === 1 || match(C.FITS[x].n, m)); });
    return l.filter(function (x) { return leads(x, m); }).concat(l.filter(function (x) { return !leads(x, m); })).map(function (x) { return C.IDEAS.filter(function (i) { return i.title === x; })[0]; });
  }
  // The same in the order they’re shown: what fits your answer, first of all what’s made for exactly that answer, then what helped you with this feeling before. a: any answer.
  // What helped with other feelings says little about this one. Only if it never helped, it goes to the back.
  function sorted(data, m, answer, late) {
    var l = ideasFor(m, late), own = function (id) { var r = record(data, id, famOf(m)), all = record(data, id); return r.m >= 2 ? r.n / r.m - 0.5 : all.m >= 2 ? Math.min(0, all.n / all.m - 0.5) : 0; }, s = function (i) { return (late || answer === 'a' || i.fit.indexOf(answer) >= 0 ? 2 : 0) + (!late && i.fit === answer ? 0.5 : 0) + (leads(i.title, m) ? 0.6 : 0) + own(i.did) + (!late && famOf(m) === 'over' && answer === 'n' && i.did === 'breathe' ? 0.2 : 0); };
    return l.slice().sort(function (a, b) { return s(b) - s(a); });
  }
  // How to do something you’ve picked yourself: the tips for it that fit.
  function ideaOf(id, m, late) { return ideasFor(m, late).concat(late ? ideasFor(m) : [], C.IDEAS.filter(function (i) { return right(C.FITS[i.title], m); })).filter(function (i) { return i.did === id; }); }
  // The tip that says why a plan can work. After good moments only the ones that are true in any mood.
  function whyOf(id, f, a) { var m = { fam: f, word: '', about: a ? [a] : [] }; return (glad(f) ? C.IDEAS.filter(function (i) { return i.did === id && ['walk', 'break', 'absorb', 'breathe'].indexOf(id) >= 0 && C.ANY.indexOf(i.title) >= 0; }) : ideaOf(id, m))[0] || null; }
  function leads(title, m) { return match(C.FITS[title].lead, m); }
  function tipFits(title, m, at) { return right(C.FITS[title], Object.assign({}, m, { ts: at || m.ts })); }
  // “Can you do anything about it right now?” needs something to act on. For the weather or a short night there’s nothing, so the tip comes right away.
  function asks(m) { var a = m.about || []; return !a.length || a.some(function (x) { return C.STILL.indexOf(x) < 0; }); }

  // ---------- What I’ll do now ----------
  // Your own plan, then what helped you before, then what research suggests for this feeling and this reason. Late at night only quiet things. Six are enough.
  function next(data, m, late) {
    var f = fam(m), out = [], p = planFor(data, m), add = function (id) { if (out.indexOf(id) < 0) out.push(id); }; if (p && offered('did', p.did)) add(p.did);
    if (light(m)) { rank(data, 'did', f, C.FIRST[f]).concat(C.GLAD).forEach(function (id) { if (example(id) && offered('did', id) && can(data, id, m)) add(id); }); return out.slice(0, 6); }
    var ok = function (id) { return holds(id, f) && id !== 'cried' && (!late || C.QUIET.indexOf(id) >= 0) && can(data, id, m); }, h = before(data, m, late), a = (m.about || []).filter(function (x) { return x !== 'none' && !shy('about', x); })[0] || '', acts = function (l) { return l.map(function (i) { return i.did; }); };
    if (h) add(h.did); helpers(data, f, a, '', true).filter(ok).slice(0, 2).forEach(add);
    // What you’ve tried with this feeling, and it hardly ever helped, goes to the back.
    var poor = function (id) { var l = data.moments.filter(function (x) { return x.after && fam(x) === f && (x.did || []).indexOf(id) >= 0; }); return l.length > 1 && l.filter(function (x) { return x.after === 'lighter'; }).length * 3 < l.length; };
    var l = acts(ideasFor(m, late, true)).concat(C.ALSO[shelf(m)], C.ALSO[kind(m)], late ? C.QUIET : acts(ideasFor(m))).filter(ok);
    l.filter(function (id) { return !poor(id); }).concat(l.filter(poor)).forEach(add); return out.slice(0, 6);
  }
  // What you did about it: the usual ones for this feeling that fit the reason, your own first.
  function done(data, m) { var f = fam(m), x = Object.assign({}, m, { did: [] }); return rank(data, 'did', f, C.FIRST[f]).filter(function (id) { return can(data, id, x); }).slice(0, 7); }
  // Three things to try instead of an old habit.
  function instead(data, f, a, base, not) {
    var m = { fam: f, word: '', about: a ? [a] : [] }, l = base.concat(glad(f) ? C.GLAD : ideasFor(m).map(function (i) { return i.did; }).concat('break', 'talk', 'wrote', 'music'));
    return l.filter(function (id, i) { return l.indexOf(id) === i && not.indexOf(id) < 0 && holds(id, f) && can(data, id, m); }).slice(0, 3);
  }
  // What helped you before with this feeling, if it’s something you can do now.
  function before(data, m, late) { var h = light(m) ? null : helped(data, m); return h && h.did !== 'cried' && (!late || C.QUIET.indexOf(h.did) >= 0) ? h : null; }

  // How often this helped before, in hard moments.
  function tried(data, id, f) { return data.moments.filter(function (m) { return hard(m) && m.after && (!f || fam(m) === f) && (m.did || []).indexOf(id) >= 0; }); }
  function record(data, id, f) { var l = tried(data, id, f); return { n: l.filter(function (m) { return m.after === 'lighter'; }).length, m: l.length }; }
  // The same for what you feel now. near: it was with this feeling, and name is the word for it. Otherwise it was with other ones.
  function yours(data, id, m) { var f = famOf(m), r = record(data, id, f), w = Object.keys(count(tried(data, id, f), function (x) { return x.word; })), near = r.m > 0; if (!near) r = record(data, id); return { n: r.n, m: r.m, near: near, name: !near ? '' : w.length === 1 ? wordOf(w[0]).say : 'like this' }; }

  // ---------- Two heavy weeks, and a diary without a copy ----------
  // In both of the last two weeks at least four days have moments, and two out of three of those days were mostly hard. Asked at most once in four weeks.
  // The diary has to be about two weeks old for that, or the sentence wouldn’t be true.
  function heavyWeeks(data, at) {
    var t = dayKey(at), n = [0, 0], h = [0, 0]; if ((data.two && data.two > addDays(t, -28) && data.two <= t) || !data.moments.some(function (m) { return of(m) <= addDays(t, -12); })) return false;
    for (var i = 0; i < 14; i++) { var l = onDay(data, addDays(t, -i)), w = i < 7 ? 0 : 1; if (l.length) { n[w]++; if (l.filter(hard).length > l.length / 2) h[w]++; } }
    return n[0] > 3 && n[1] > 3 && h[0] / n[0] >= 2 / 3 && h[1] / n[1] >= 2 / 3;
  }
  // The diary is only on this phone. After two weeks, and then about once a month, the app offers to save a copy.
  function unsaved(data, at) { var t = dayKey(at), last = [data.saved, data.nudge].filter(function (d) { return !!d && d <= t; }).sort().pop(), from = last || data.since; return !!from && data.moments.length > 9 && (from > t || from <= addDays(t, last ? -30 : -14)); }
  // A week needs a few days before there's anything to look back at.
  function weekReady(data, t) { for (var i = 0, n = 0; i < 7; i++) { if (any(data, addDays(t, -i))) n++; } return n > 2; }

  // ---------- Good to know ----------
  // A short note from research that fits what you feel, what it's about, what you did and when. It's chosen once, when you save a moment, and kept in data.know.
  // At most three a day, and one for each kind of feeling. One you've read comes back after four months at the earliest, one you haven't opened after a month, one you've put away never.
  var N = root.Notes, READ = 120, UNREAD = 30;
  function byId(data, id) { return data.moments.filter(function (m) { return m.id === id; })[0]; }
  function night(at) { var h = new Date(at).getHours(); return h >= 22 || h < 4; }
  function within(h, r) { return !!r && (r[0] < r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]); }
  // A better moment from the last eight weeks, the best one first, then the latest.
  function lighter(data, m) { return data.moments.filter(function (x) { return light(x) && x.ts < m.ts && m.ts - x.ts < 56 * DAY; }).sort(function (a, b) { return !!b.note - !!a.note || b.p - a.p || b.ts - a.ts; })[0] || null; }
  // Some notes are only true for certain days.
  var NEED = {
    lighter: function (data, m) { return !!lighter(data, m); },
    hardlately: function (data, m) { return data.moments.some(function (x) { return hard(x) && x.ts < m.ts && m.ts - x.ts < 7 * DAY; }); },
    yesterday: function (data, m) { return onDay(data, addDays(of(m), -1)).some(function (x) { return /^(worry|over|angry)$/.test(fam(x)); }); },
    monday: function (data, m) { var d = weekday(of(m)), h = new Date(m.ts).getHours(); return (d === 0 && h >= 16) || (d === 1 && h >= 4 && h < 17); }
  };
  function afraid(data) { return data.moments.some(function (m) { return m.word === 'Scared' && (m.about || []).some(function (a) { return /^(partner|family|friends|work|caring)$/.test(a); }); }); }
  // How well a note fits a moment. 0: not at all.
  function suits(data, n, m) {
    var h = new Date(m.ts).getHours(), a = m.about || [], d = (m.did || []).concat(light(m) && trying(m) ? [m.tried] : []), has = function (l, x) { return x.some(function (k) { return l.indexOf(k) >= 0; }); }, word = n.w.indexOf(m.word) >= 0;
    if (!(word || (n.w.indexOf('hard') >= 0 && !light(m)) || (n.w.indexOf('light') >= 0 && light(m))) || (night(m.ts) && !n.n) || (n.not && has(n.not, d)) || (n.no && has(n.no, whys(m))) || (n.safe && afraid(data))) return 0;
    if (n.need && !NEED[n.need](data, m)) return 0; var why = !!n.a && (has(n.a, a) || (!a.length && n.a.indexOf('') >= 0)), act = !!n.d && has(n.d, d), hour = (within(h, n.h) || within(h, n.h2)) && (!n.free || why || !a.length || a[0] === 'none');
    if ((n.only && (n.a || n.d || n.h) && !why && !act && !hour) || (n.all && ((n.a && !why) || (n.d && !act) || (n.h && !hour))) || (n.must === 'd' && !act)) return 0;
    return 1 + (word ? 1 : 0) + (why ? 3 : 0) + (act ? 3 : 0) + (hour ? 2 : 0);
  }
  function choose(data, m) {
    var on = of(m), day = data.know.filter(function (e) { return e.on === on && e.m; }), rest = {}, best = null, top = 0;
    if (!data.set.know || heavy(m) || day.length > 2 || day.some(function (e) { var x = byId(data, e.m); return x && fam(x) === fam(m); })) return null;
    data.know.forEach(function (e) { if (e.no || e.on > addDays(on, e.seen ? -READ : -UNREAD)) rest[e.k] = 1; });
    N.all.forEach(function (n) { var s = rest[n.id] ? 0 : suits(data, n, m); if (s > top) { best = n; top = s; } }); return best;
  }
  function learn(data, m, at) {
    var n = choose(data, m), on = of(m); if (!n) return null; var e = { id: n.id + '.' + on, k: n.id, m: m.id, on: on, ts: at };
    // Old ones aren't needed any more. What you've put away stays put away.
    data.know = data.know.filter(function (x) { return x.id !== e.id && (x.no || x.on > addDays(on, -READ)); }).concat(e); return e;
  }
  // The note for how you feel now: from today, for the same kind of feeling as your last moment, and not opened yet. One you've just read stays for a while.
  function tip(data, at, ui) {
    var t = dayKey(at), l = onDay(data, t).filter(function (m) { return m.ts <= at; }), m = l[l.length - 1], u = ui && ui.know; if (!m || !data.set.know || heavy(m)) return null;
    return data.know.filter(function (e) { var n = N.by[e.k], x = l.filter(function (y) { return y.id === e.m; })[0]; return n && x && e.on === t && !e.no && (!e.seen || (u && u.id === e.id && at - u.at < HOUR)) && fam(x) === fam(m) && (n.n || !night(at)); }).pop() || null;
  }
  // Every note you've had, the newest first.
  function tips(data) { var had = {}; return data.know.slice().sort(function (a, b) { return b.ts - a.ts; }).filter(function (e) { if (e.no || !e.m || had[e.k] || !N.by[e.k]) return false; had[e.k] = 1; return true; }); }
  // All notes for one kind of feeling: the ones just for it, those that are always true first, and then the ones for every hard or every good feeling.
  function notesFor(f) { var g = C.GROUP[f].hard || f === 'mixed' ? 'hard' : 'light'; var plain = function (n) { return !n.only && !n.all && !n.must; }, l = N.all.filter(function (n) { return n.w.some(function (w) { return C.word[w] && C.word[w].fam === f; }); }); return { own: l.filter(plain).concat(l.filter(function (n) { return !plain(n); })), any: N.all.filter(function (n) { return n.w.indexOf(g) >= 0; }) }; }
  // How often you felt like this in the last eight weeks, and how often for the same reason.
  function lately(data, m) {
    var l = data.moments.filter(function (x) { return fam(x) === fam(m) && x.ts <= m.ts && m.ts - x.ts < 56 * DAY; }), w = Object.keys(count(l, function (x) { return x.word; })), a = (m.about || []).filter(function (x) { return x !== 'none' && !shy('about', x); })[0];
    return l.length < 3 ? null : { n: l.length, name: w.length === 1 ? wordOf(w[0]).say : 'something like this', about: a || '', m: a ? l.filter(function (x) { return (x.about || []).indexOf(a) >= 0; }).length : 0 };
  }

  // ---------- The one thing on Today ----------
  // Something you wanted to try, and haven't said yet whether you did.
  function trying(m) { return !!m.tried && (m.did || []).indexOf(m.tried) < 0; }
  function open(data, at) {
    var t = dayKey(at), y = addDays(t, -1), l = data.moments.filter(function (m) { var k = of(m); return (k === t || k === y) && !m.closed && at - m.ts > 50 * 6e4 && (trying(m) || (hard(m) && (!(m.did || []).length || !m.after))) && !heavy(m); });
    return l.sort(function (a, b) { return b.ts - a.ts; })[0] || null;
  }
  // From the hour you chose for looking back, until the day ends at 4:00. If you never want to be asked, other is the hour.
  function evening(data, at, other) { var h = new Date(at).getHours(), from = data.set.evening < 24 ? data.set.evening : other || 99; return from < 99 && (h >= from || h < 4); }
  function one(data, at, ui) {
    var t = dayKey(at), h = new Date(at).getHours(), eve = data.set.evening, late = evening(data, at), lateWeek = h >= (eve < 24 ? eve : 18) || h < 4;
    // After a very low moment nothing else is asked for four hours. There is only the way to help. That day isn't looked back at either.
    var w = watch(data, at); if (w && !w.done) return { type: 'care', m: w.m }; if (w && at - w.at < 4 * HOUR) return { type: 'quiet' }; var spare = (data.care && dayKey(data.care.at) === t) || onDay(data, t).some(heavy);
    if (ui && ui.fresh) { var m = byId(data, ui.fresh), p = m && planFor(data, m); if (p && at - m.ts < 50 * 6e4) return { type: 'fresh', m: m, plan: p }; }
    // What you're about to do stays there for fifty minutes, with the way to do it. After that comes the question whether you did.
    var e = tip(data, at, ui), em = e && byId(data, e.m), l = onDay(data, t).filter(function (x) { return x.ts <= at; }).pop(); if (l && trying(l) && !(l.did || []).length && !light(l) && !l.closed && at - l.ts <= 50 * 6e4) return { type: 'now', m: l, know: e };
    // A new note comes before the questions, for ten minutes. Later it's there when there's nothing to ask.
    if (e && !e.seen && at - e.ts < 10 * 6e4) return { type: 'know', m: em, know: e };
    // One topic per visit: after you've answered something, or said not today, questions about other moments wait for the next time.
    // A question from hours ago doesn't stand in the way of the evening or the week.
    var said = ui && ui.told && at >= ui.told.at && at - ui.told.at < HOUR ? ui.told : null, o = open(data, at); if (said && o && o.id !== said.id) o = null; var next = spare ? null : weekday(t) === data.set.week && lateWeek && !data.weeks[t] && weekReady(data, t) ? { type: 'week' } : late && !day(data, t).done && !data.weeks[t] && (onDay(data, t).length || h >= 20 || h < 4) ? { type: 'evening' } : null;
    if (o && !(next && at - o.ts > 4 * HOUR)) return { type: 'open', m: o }; if (next) return next;
    if (said || quiet(data, at)) return null; if (heavyWeeks(data, at)) return { type: 'two' }; if (unsaved(data, at)) return { type: 'save' };
    return e ? { type: 'know', m: em, know: e } : null;
  }

  var D = { data: null, HOUR: HOUR, DAY: DAY, RULE: RULE, two: two, of: of, any: any, dayKey: dayKey, dayAt: dayAt, addDays: addDays, part: part, clock: clock, weekday: weekday, fill: fill, turn: turn, cap: cap, join: join, wordOf: wordOf, aboutOf: aboutOf, didOf: didOf, past: past, now: now, feelParts: feelParts, aboutParts: aboutParts, didParts: didParts, moment: moment, plain: plain, line: line, mostly: mostly, evening: evening,
    could: could, hard: hard, light: light, heavy: heavy, alarms: alarms, worry: worry, shy: shy, offered: offered, watch: watch, helpers: helpers, quiet: quiet, trying: trying, memory: memory, helped: helped, ends: ends, link: link, fam: fam, count: count, most: most, onDay: onDay, day: day, rank: rank, notice: notice, question: question, still: still, soFar: soFar, since: since, nameFor: nameFor, example: example, holds: holds, ing: ing, luck: luck, clear: clear, lineParts: lineParts, often: often, shelf: shelf, next: next, done: done, instead: instead, right: right, can: can, ideasFor: ideasFor, sorted: sorted, ideaOf: ideaOf, whyOf: whyOf, tipFits: tipFits, leads: leads, asks: asks, before: before, planFor: planFor, planCount: planCount, planParts: planParts, record: record, yours: yours, open: open, one: one, heavyWeeks: heavyWeeks, unsaved: unsaved,
    suits: suits, choose: choose, learn: learn, tip: tip, tips: tips, notesFor: notesFor, lately: lately, lighter: lighter, night: night };
  root.Diary = D;
})(typeof window !== 'undefined' ? window : globalThis);
