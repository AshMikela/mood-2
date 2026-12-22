// Loads the parts without screens, for the tests in this folder. Run them with: node tests/store.js
globalThis.window = globalThis;
['look', 'content', 'notes', 'diary', 'store'].forEach(function (f) { require('../src/js/' + f + '.js'); });
// A stand-in for the phone's storage. full: from this many characters on it refuses to save.
globalThis.Box = function (full) {
  var o = new Map(), me = { getItem: function (k) { return o.has(k) ? o.get(k) : null; }, setItem: function (k, v) { var n = 0; o.forEach(function (x, y) { if (y !== k) n += x.length; }); if (full && n + String(v).length > me.full) throw new Error('QuotaExceededError'); o.set(k, String(v)); me.log.push('set ' + k); }, removeItem: function (k) { o.delete(k); me.log.push('remove ' + k); }, keys: function () { return Array.from(o.keys()); }, full: full, log: [] };
  return me;
};
var n = 0, bad = 0;
globalThis.ok = function (x, what) { n++; if (!x) { bad++; console.log('NOT OK  ' + what); } };
globalThis.same = function (a, b, what) { var x = JSON.stringify(a), y = JSON.stringify(b); ok(x === y, what + (x === y ? '' : '\n        got      ' + x + '\n        expected ' + y)); };
globalThis.done = function () { console.log(bad ? bad + ' of ' + n + ' failed' : 'all good, ' + n + ' checks'); if (bad) process.exit(1); };
