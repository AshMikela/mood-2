// Countries: which one the phone's time zone belongs to, and its emergency number. Made by tools/places.js, please don't change it by hand.
(function (root) {
  'use strict';
  var ZONES = '%ZONES%';
  // Only numbers that two official sources agree on. For all other countries the app shows none and asks for it. The sources are in tools/numbers.tsv.
  var NUMBERS = '%NUMBERS%';
  var NOPAGE = '%NOPAGE%';
  var zone = {}, codes = [], num = {}, names = null, list = null;
  ZONES.split('|').forEach(function (l) { var p = l.split(':'); codes.push(p[0]); (p[1] || '').split(',').forEach(function (z) { if (z) zone[z] = p[0]; }); });
  NUMBERS.split('|').forEach(function (l) { var p = l.split(';'); if (p[1]) num[p[0]] = { call: p[1], what: p[2] || '', also: (p[3] || '').split(',').filter(Boolean).map(function (x) { return x.split('='); }), note: p[4] || '' }; });
  function guess() { try { return zone[Intl.DateTimeFormat().resolvedOptions().timeZone] || ''; } catch (e) { return ''; } }
  function name(c) { if (names === null) { try { names = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { names = false; } } try { return (names && names.of(c)) || c; } catch (e) { return c; } }
  function all() { if (!list) list = codes.map(function (c) { return [c, name(c)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'en'); }); return list; }
  root.Places = { guess: guess, name: name, all: all, num: function (c) { return num[c] || null; }, any: 'If you don’t know the number, try 112 from a mobile. It works in many countries, but not all, and may reach the police.', lines: function (c) { return 'https://findahelpline.com' + (c && NOPAGE.indexOf(c) < 0 ? '/countries/' + c.toLowerCase() : ''); } };
})(typeof window === 'undefined' ? globalThis : window);
