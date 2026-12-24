// What the third step offers for a feeling you have right now: “… and now I’ll take a break”.
require('../src/js/content.js'); require('../src/js/notes.js'); require('../src/js/diary.js'); require('../src/js/store.js');
var C = globalThis.Content, D = globalThis.Diary, S = globalThis.Store, bad = 0, all = 0, HOUR = 36e5;
function same(a, b, t) { all++; var x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { bad++; console.log('NOT OK  ' + t + '\n        got      ' + x + '\n        expected ' + y); } }
function yes(v, t) { same(!!v, true, t); }
function at(d, h, m) { return new Date(2026, 11, d, h, m || 0).getTime(); }
function mom(id, ts, word, about, did, more) { var w = C.word[word]; return Object.assign({ id: id, ts: ts, at: S.wall(ts), p: w.p, e: w.e, word: word, about: about || [], did: did || [], after: null, note: '' }, more || {}); }
function fresh() { var d = S.empty(); D.data = d; return d; }
var NOW = at(16, 14), NIGHT = at(16, 23), d;

// Every feeling, every reason, by day and at night: six things that fit, never a habit that costs something later.
d = fresh();
C.FEEL.forEach(function (f) {
  C.ABOUT.map(function (a) { return [a[0]]; }).concat([[]]).forEach(function (about) {
    [NOW, NIGHT].forEach(function (ts) {
      var late = ts === NIGHT, m = mom('x', ts, f[0], about), l = D.next(d, m, late), t = f[0] + ' / ' + about + (late ? ' / night' : '') + ': ' + l;
      all++; if (l.length !== 6 || new Set(l).size !== 6 || l.some(function (id) { return !C.did[id] || C.COSTS.indexOf(id) >= 0 || id === 'cried' || (late && !D.light(m) && C.QUIET.indexOf(id) < 0) || (id === 'rest' && ['low', 'lonely', 'flat'].indexOf(f[4]) >= 0); })) { bad++; console.log('NOT OK  ' + t); }
      l.forEach(function (id) { var s = D.now(id, 'I'); all++; if (!s || /[{}]|undefined/.test(s)) { bad++; console.log('NOT OK  words for ' + id + ': ' + s); } });
    });
  });
});
C.COSTS.forEach(function (id) { yes(C.did[id], 'known: ' + id); }); C.ATONCE.concat(C.QUIET).forEach(function (id) { yes(C.did[id] && C.COSTS.indexOf(id) < 0, 'fits right now: ' + id); });
[C.ALSO, C.AHEADTOO].forEach(function (o) { Object.keys(o).forEach(function (k) { o[k].forEach(function (id) { yes(C.did[id] && C.COSTS.indexOf(id) < 0, 'fits right now: ' + k + ' ' + id); }); }); });
// Every list of ideas has its extra ones.
Object.keys(C.FOR).forEach(function (k) { yes(C.ALSO[k], 'extra ones for ' + k); });

// The order: your plan, what helped you, research. What didn't help goes to the back.
d = fresh(); same(D.next(d, mom('x', NOW, 'Stressed', ['work'])), ['onething', 'askhelp', 'break', 'walk', 'breathe', 'said'], 'stressed, nothing known yet'); same(D.before(d, mom('x', NOW, 'Stressed', ['work'])), null, 'nothing to say about before');
d.moments.push(mom('a', at(10, 12), 'Stressed', ['work'], ['music'], { after: 'lighter' }), mom('b', at(11, 12), 'Stressed', ['work'], ['music'], { after: 'lighter' }), mom('c', at(12, 12), 'Stressed', ['work'], ['music'], { after: 'same' }));
var x = mom('x', NOW, 'Stressed', ['work']); same(D.next(d, x)[0], 'music', 'what helped before comes first'); same([D.before(d, x).did, D.before(d, x).n, D.before(d, x).m], ['music', 2, 3], 'with its real count');
d.moments.push(mom('d', at(12, 15), 'Stressed', ['work'], ['onething'], { after: 'same' }), mom('e', at(13, 15), 'Overwhelmed', ['work'], ['onething'], { after: 'heavier' })); same(D.next(d, x).indexOf('onething') !== 1 && D.next(d, x)[1], 'askhelp', 'what didn’t help isn’t at the front any more');
d.plans.push({ id: 'p1', fam: 'over', about: 'work', did: 'walk', since: at(13, 9), state: 'on' }); same(D.next(d, x).slice(0, 2), ['walk', 'music'], 'your own plan comes before everything'); d.plans[0].state = 'off'; same(D.next(d, x)[0], 'music', 'a plan you’ve ended doesn’t');
// Costly habits stay out, even when it felt better right after. Crying isn't something to be sent off to do.
d = fresh(); [1, 2, 3].forEach(function (i) { d.moments.push(mom('s' + i, at(9 + i, 12), 'Sad', ['alone'], ['drink'], { after: 'lighter' }), mom('t' + i, at(9 + i, 15), 'Sad', ['alone'], ['cried'], { after: 'lighter' })); });
x = mom('x', NOW, 'Sad', ['alone']); yes(D.next(d, x).indexOf('drink') < 0 && D.next(d, x).indexOf('cried') < 0, 'no drink, no crying'); same(D.before(d, x), null, 'and nothing is said about them');
// At night a walk that helped by day waits for the morning.
d = fresh(); [1, 2].forEach(function (i) { d.moments.push(mom('w' + i, at(9 + i, 12), 'Anxious', [], ['walk'], { after: 'lighter' })); }); same([D.next(d, mom('x', NOW, 'Anxious'))[0], D.next(d, mom('x', NIGHT, 'Anxious'), true).indexOf('walk'), D.before(d, mom('x', NIGHT, 'Anxious'), true)], ['walk', -1, null], 'a walk by day, not at night');
// Good moments: your own way first, never “moved on quickly”.
d = fresh(); [1, 2, 3].forEach(function (i) { d.moments.push(mom('g' + i, at(9 + i, 12), 'Happy', ['friends'], ['photo', 'moveon'])); }); same([D.next(d, mom('x', NOW, 'Happy'))[0], D.next(d, mom('x', NOW, 'Happy')).indexOf('moveon')], ['photo', -1], 'happy');

// The sentence never says that a plan has happened.
d = fresh(); x = mom('x', NOW, 'Stressed', ['work'], [], { tried: 'break' });
same([D.plain(D.moment(x, 'I')), D.plain(D.moment(x, 'I', true)), D.plain(D.moment(x, 'you', true))], ['I feel stressed about work, and now I’ll take a break.', 'I felt stressed about work, and wanted to take a break.', 'You felt stressed about work, and wanted to take a break.'], 'now, later, and when the app speaks');
x.did = ['walk']; same(D.plain(D.moment(x, 'I', true)), 'I felt stressed about work, and I went for a walk.', 'what you did counts more'); x.did = ['break']; same(D.plain(D.moment(x, 'I', true)), 'I felt stressed about work, and I took a break.', 'done');
same(D.record({ moments: [mom('x', NOW, 'Stressed', [], [], { tried: 'break', after: null })] }, 'break'), { n: 0, m: 0 }, 'and it isn’t counted');

// Today: first the way to do it, after fifty minutes the question, never after “Skip”.
d = fresh(); x = mom('x', NOW, 'Stressed', ['work'], [], { tried: 'break' }); d.moments.push(x);
same([1, 49, 50, 51, 180].map(function (n) { var o = D.one(d, NOW + n * 6e4, {}); return o && o.type; }), ['now', 'now', 'now', 'open', 'open'], 'how to do it, then “did you?”'); yes(D.trying(D.one(d, NOW + 51 * 6e4, {}).m), 'about the plan');
d.moments.push(mom('y', NOW + 10 * 6e4, 'Calm', [], ['savour'])); same((D.one(d, NOW + 12 * 6e4, {}) || {}).type, undefined, 'a newer moment takes its place'); d.moments.pop(); x.closed = true; same(D.one(d, NOW + 60 * 6e4, {}), null, 'not after “Skip”');
d = fresh(); x = mom('x', NOW, 'Happy', [], [], { tried: 'share' }); d.moments.push(x); D.learn(d, x, NOW); var o = D.one(d, NOW + 6e4, {}); same([o.type, o.know.k], ['know', 'good-35'], 'happy, and going to tell someone: the note about telling someone'); same(D.one(d, NOW + 60 * 6e4, {}).type, 'open', 'and later one question'); x.tried = null; same((D.one(d, NOW + 60 * 6e4, {}) || {}).type !== 'open', true, 'after “no” nothing more');
// At night the question waits for the next day.
d = fresh(); x = mom('x', at(16, 23, 30), 'Anxious', [], [], { tried: 'bed' }); d.moments.push(x); same(D.one(d, at(17, 9), {}).type, 'open', 'the next morning'); same(D.one(d, at(18, 9), {}), null, 'and not a day later');

// Worrying words count here too, and are never offered again.
d = fresh(); var w = S.own(d, 'did', 'kill myself', true); x = mom('x', NOW, 'Sad', [], [], { tried: w }); d.moments.push(x); yes(D.heavy(x), 'worrying words in what you’ll do'); same(D.one(d, NOW + 6e4, {}).type, 'care', 'the way to help comes first'); yes(!D.offered('did', w) && D.next(d, mom('z', NOW, 'Sad')).indexOf(w) < 0, 'never offered');

// Your own words, both ways round.
d = fresh(); var id = S.own(d, 'did', 'Now I’ll call my mum', true); same([d.mine.did[0].label, D.now(id, 'I'), D.past(id, 'I'), D.past(id, 'you'), D.now(id, 'you')], ['call my mum', 'call my mum', 'called my mum', 'called your mum', 'call your mum'], 'call my mum');
same(S.own(d, 'did', 'called my mum'), id, 'the same thing in the past'); same(S.own(d, 'did', 'call my mum', true), id, 'the same thing again'); same(d.mine.did.length, 1, 'counted as one'); same([S.own(d, 'did', 'take a break', true), S.own(d, 'did', 'Have a drink', true), S.own(d, 'did', 'to go for a walk', true)], ['break', 'drink', 'walk'], 'words the app already knows');
[['made tea and called Anna', false, 'make tea and call Anna'], ['read a book', false, 'read a book'], ['went home, ate and slept', false, 'go home, eat and sleep'], ['yoga', false, 'do this: “yoga”'], ['dance class', true, 'did this: “dance class”'], ['make tea and toast', true, 'did this: “make tea and toast”'], ['get-together with Tom', true, 'did this: “get-together with Tom”'], ['write to me and think about my life', true, 'wrote to {me} and thought about {my} life'], ['constructor', true, 'did this: “constructor”']].forEach(function (t) {
  var e = fresh(), i = S.own(e, 'did', t[0], t[1]), b = D.didOf(i); same(t[1] ? b.past : b.now, t[2], t[0]);
});
// Saved, read back and brought into another diary, it’s still the same.
d = fresh(); id = S.own(d, 'did', 'call my mum', true); d.moments.push(mom('x1', NOW, 'Lonely', ['alone'], [], { tried: id })); var r = S.clean(JSON.parse(S.pack(d))); same([r.lost, r.data.moments[0].tried, r.data.mine.did[0].base], [0, id, true], 'read back'); var e = fresh(); e.mine.did.push({ id: 'oabcdefg9', label: 'call my mum', base: true }); D.data = e; S.add(e, r.data); same(e.moments[0].tried, 'oabcdefg9', 'and in another diary');
console.log(bad ? bad + ' of ' + all + ' failed' : 'all good, ' + all + ' checks'); process.exitCode = bad ? 1 : 0;
