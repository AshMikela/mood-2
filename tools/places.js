// Makes src/js/places.js from two things: this computer's list of time zones, and tools/numbers.tsv (emergency numbers, each one checked in two places).
// Run it with: node tools/places.js
'use strict';
var fs = require('fs'), path = require('path'), Z = '/usr/share/zoneinfo/', here = path.join(__dirname, '..');
var rows = function (f) { return fs.readFileSync(f, 'utf8').split('\n').filter(function (l) { return l && l[0] !== '#'; }).map(function (l) { return l.split('\t'); }); };
var zones = {}, of = {};
rows(Z + 'iso3166.tab').forEach(function (r) { zones[r[0]] = []; });
zones.XK = []; // Kosovo has no line of its own in this list
rows(Z + 'zone.tab').forEach(function (r) { zones[r[0]].push(r[2]); of[r[2]] = r[0]; });
// Older names that phones still use. Only those that stay in the same country.
var OLD = { AR: ['America/Buenos_Aires', 'America/Catamarca', 'America/Cordoba', 'America/Jujuy', 'America/Mendoza'], AU: ['Australia/Currie'], CA: ['America/Coral_Harbour', 'America/Montreal', 'America/Nipigon', 'America/Pangnirtung', 'America/Rainy_River', 'America/Thunder_Bay', 'America/Yellowknife'], CN: ['Asia/Chongqing', 'Asia/Harbin', 'Asia/Kashgar'], ER: ['Africa/Asmera'], FM: ['Pacific/Truk', 'Pacific/Ponape', 'Pacific/Yap'], FO: ['Atlantic/Faeroe'], GB: ['Europe/Belfast'], GL: ['America/Godthab'], IN: ['Asia/Calcutta'], KI: ['Pacific/Enderbury'], MM: ['Asia/Rangoon'], MN: ['Asia/Choibalsan'], MX: ['America/Santa_Isabel', 'America/Ensenada'], NP: ['Asia/Katmandu'], SJ: ['Atlantic/Jan_Mayen'], UA: ['Europe/Kiev', 'Europe/Uzhgorod', 'Europe/Zaporozhye'], US: ['America/Indianapolis', 'America/Louisville', 'America/Fort_Wayne', 'Pacific/Johnston'], VN: ['Asia/Saigon'] };
Object.keys(OLD).forEach(function (c) { OLD[c].forEach(function (z) { if (!of[z]) { of[z] = c; zones[c].push(z); } }); });
// One line per country: code, number, what it is for (empty when one number reaches everyone), other numbers as number=what, a short note.
var num = {}, file = path.join(here, 'tools', 'numbers.tsv');
if (fs.existsSync(file)) rows(file).slice(1).forEach(function (r) { if (!zones[r[0]]) throw new Error('unknown country ' + r[0]); if (/[;|']/.test(r.slice(2, 6).join(''))) throw new Error('a sign that breaks the table: ' + r[0]); num[r[0]] = [r[2], r[3] || '', r[4] || '', r[5] || '']; });
// Countries that findahelpline.com has no page for (looked up on 22 December 2026). For those the app opens its front page.
var NOPAGE = 'af ai ao aq ax bl bq bv bz cc cd cf cg ck cm cx eg eh er et fk fm gn gq gs gw hm io km kn kp ls ly mf mh ml ms nf nu pf pm pn pw sa sd sh sj sm sn so sr ss st sx sy tc td tf tj tk tv um uz va vc vg wf'.toUpperCase().split(' ').filter(function (c) { return zones[c]; });
var out = fs.readFileSync(path.join(here, 'tools', 'places.in.js'), 'utf8')
  .replace('%ZONES%', Object.keys(zones).sort().map(function (c) { return c + (zones[c].length ? ':' + zones[c].join(',') : ''); }).join('|'))
  .replace('%NOPAGE%', NOPAGE.join(' '))
  .replace('%NUMBERS%', Object.keys(num).sort().map(function (c) { return [c].concat(num[c]).join(';').replace(/;+$/, ''); }).join('|'));
fs.writeFileSync(path.join(here, 'src', 'js', 'places.js'), out);
console.log(Object.keys(zones).length + ' countries, ' + Object.keys(of).length + ' time zones, ' + Object.keys(num).length + ' with a number, ' + out.length + ' characters');
