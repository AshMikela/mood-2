// The demo's made-up person: five weeks of moments, counted back from today. Nobody's real diary.
(function (root) {
  'use strict';
  var C = root.Content, D = root.Diary;
  // One row for each weekday, one text for each week, oldest first. time word about did after(l lighter, s same, h heavier) "note"
  var WEEK = {
    1: ['8:10 Tired sleep push s|11:50 Overwhelmed work juggle h "Three deadlines, one morning."|19:20 Content home savour', '11:30 Stressed work juggle s|18:40 Calm out savour', '8:20 Calm sleep kepton|12:10 Overwhelmed work juggle h|18:10 Calm out savour|20:15 Drained work scroll s', '11:40 Overwhelmed work juggle h|20:40 Sad family talk l', '11:20 Overwhelmed work onething l "One list, one thing. It worked."|18:30 Content active savour'],
    2: ['9:00 Content sleep kepton|16:10 Proud work moveon', '14:20 Frustrated work walk l|19:00 Happy friends share|22:30 Lonely alone scroll h', '10:30 Calm alone savour|17:00 Proud work moveon|20:00 Disappointed friends talk l', '8:40 Tired sleep push s|15:30 Anxious money over h|19:30 Calm out savour', '9:10 Calm sleep kepton|16:40 Proud work moveon|19:10 Calm out savour'],
    3: ['11:10 Overwhelmed work juggle s|17:30 Calm out savour|22:40 Restless phone scroll s', '10:00 Content work kepton|13:40 Stressed work askhelp l "Asked for two more days. They said yes at once."|18:20 Grateful family share', '12:00 Overwhelmed work juggle h|18:10 Irritated partner quiet s', '9:20 Hopeful work kepton|14:10 Stressed work juggle s|19:00 Calm out savour', '11:00 Overwhelmed work juggle s|17:40 Relaxed active savour'],
    4: ['16:40 Proud work moveon|21:10 Angry partner quiet h', '19:30 Sad none cancel s', '13:00 Overwhelmed caring walk l|18:40 Happy friends savour', '10:10 Content home savour|16:20 Inspired work moveon|21:00 Irritated family quiet s', '15:20 Proud work moveon|19:50 Calm alone savour'],
    5: ['17:10 Relieved work share|21:20 Happy friends savour', '12:30 Stressed home walk l|20:40 Excited friends share', '16:50 Proud work share|22:10 Tired sleep scroll s', '18:00 Drained work walk l|21:00 Amused friends share', '17:20 Relieved work kepton|20:30 Happy friends savour'],
    6: ['11:00 Happy out share|16:30 Grateful friends thanks|18:30 Restless none walk s', '', '10:40 Relaxed alone savour|15:20 Happy fun kepton|20:30 Bored alone scroll s', '13:00 Irritated family quiet h|17:00 Calm out savour', '11:30 Happy out share|20:00 Content home savour'],
    0: ['12:00 Content family savour|21:30 Anxious money over h', '16:00 Sad none walk l|21:10 Worried work over s', '11:20 Calm out savour|21:40 Anxious money over s', '15:00 Lonely alone scroll s|21:20 Anxious money wrote l "It\u2019s one bill, not all of them."', '11:00 Relaxed out savour|21:30 Worried money wrote l']
  };
  // What was done on a day, in the evening. * = felt most like me.
  var ACTS = {
    1: ['helped* finished', 'helped* late', 'finished* time', 'yes late', 'finished*'], 2: ['finished', 'phone late', 'helped* finished', 'late', 'finished'], 3: ['late phone', 'helped* listened', 'yes', 'out* finished', 'yes'],
    4: ['', 'cancel phone', 'time* laughed', 'helped* finished', 'nothing*'], 5: ['time* laughed', 'laughed late', 'finished', 'time* late', 'time*'], 6: ['out* time', '', 'helped* nothing', 'sorry out', 'out*'], 0: ['nothing*', 'out phone', 'new* out', 'helped* phone', 'helped* nothing']
  };
  var TODAY = ['7:10 Calm sleep kepton', '11:40 Overwhelmed work', '15:10 Content out savour'], REST = ['9:20 Relaxed alone savour', '13:20 Irritated family', '17:00 Happy friends share'];

  function read(text, key, i) {
    var note = (text.match(/"([^"]*)"/) || [])[1] || '', q = text.replace(/"[^"]*"/, '').trim().split(' '), hm = q[0].split(':'), w = C.word[q[1]], j = function (n) { return ((i * n) % 1 - 0.5) * 6; };
    return { id: 'x' + i, ts: D.dayAt(key, +hm[0], +hm[1]), p: Math.round(w.p + j(0.618)), e: Math.round(w.e + j(0.414)), word: q[1], about: q[2] ? [q[2]] : [], did: q[3] ? [q[3]] : [], after: { l: 'lighter', s: 'same', h: 'heavier' }[q[4]] || null, note: note };
  }
  function empty() { return { v: 2, moments: [], days: {}, answers: {}, lines: [], plans: [], weeks: {}, mine: { about: [], did: [] }, set: { look: 'auto', evening: 18, week: 0, ask: true }, help: { num: '112', line: '', friend: '' } }; }
  function example(at) {
    var d = empty(), today = D.dayKey(at), wd = D.weekday(today), monday = D.addDays(today, -((wd + 6) % 7)), n = 0;
    for (var w = 0; w < 5; w++) for (var k = 1; k <= 7; k++) {
      var key = D.addDays(monday, (w - 4) * 7 + k - 1), day = k % 7; if (key >= today) continue;
      if (WEEK[day][w]) WEEK[day][w].split('|').forEach(function (t) { d.moments.push(read(t, key, ++n)); });
      if (ACTS[day][w]) { var a = ACTS[day][w].split(' '); d.days[key] = { acts: a.map(function (x) { return x.replace('*', ''); }), like: a.filter(function (x) { return x.slice(-1) === '*'; }).map(function (x) { return x.replace('*', ''); }), done: true, picked: true }; }
    }
    (wd === 0 || wd === 6 ? REST : TODAY).forEach(function (t) { var m = read(t, today, ++n); if (m.ts <= at) d.moments.push(m); });
    // Last night's question is still open in the morning.
    var last = d.moments.filter(function (m) { return D.dayKey(m.ts) === D.addDays(today, -1) && D.hard(m); }).pop(); if (last) { last.did = []; last.after = null; }
    var ago = function (x) { return D.dayAt(D.addDays(today, -x), 20); };
    // What this person has said about themselves so far.
    d.lines = [
      { id: 'l1', key: 'like:helped', side: 'like', ts: ago(9), n: 5, m: 6 }, { id: 'l2', key: 'about:out:up', side: 'good', ts: ago(12), n: 7, m: 8 }, { id: 'l3', key: 'after:walk:up', side: 'good', ts: ago(5), n: 6, m: 7 },
      { id: 'l4', text: 'I need a quiet hour before I can talk about a fight.', side: 'hard', ts: ago(17) }, { id: 'l5', key: 'habit:low::cancel', side: 'hard', ts: ago(41), n: 6, m: 8 }
    ];
    d.lines.forEach(function (l) { if (l.key) d.answers[l.key] = { a: 'me', on: D.dayKey(l.ts) }; });
    d.plans = [{ id: 'p1', fam: 'worry', about: 'money', name: 'anxious', did: 'wrote', old: 'over', since: D.dayAt(D.addDays(monday, -8), 22), state: 'on' }];
    d.answers['habit:worry:money:over'] = { a: 'change', on: D.addDays(monday, -8) };
    return d;
  }
  // The same person after their first six days: moments, but nothing said about themselves yet.
  function first(at) {
    var d = example(at), e = empty(), from = D.addDays(D.dayKey(at), -5); e.moments = d.moments.filter(function (m) { return D.dayKey(m.ts) >= from; }); Object.keys(d.days).forEach(function (k) { if (k >= from) e.days[k] = d.days[k]; }); return e;
  }
  root.Example = { empty: empty, example: example, first: first };
})(typeof window !== 'undefined' ? window : globalThis);
