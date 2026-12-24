// Puts everything into docs/, the folder that is served: one page with its styles and code inside, the worker for opening without internet, the icons.
// Run it with: node build.js
// The app's first address, /mood-2/, serves the same files. Only its id stays the old one, so a phone that has the app from there keeps getting updates: node build.js mood-2
'use strict';
const HOME = process.argv[2] || 'selfhood';
var fs = require('fs'), path = require('path'), crypto = require('crypto'), S = path.join(__dirname, 'src'), O = path.join(__dirname, 'docs');
var read = function (f) { return fs.readFileSync(path.join(S, f), 'utf8'); }, sha = function (t) { return crypto.createHash('sha256').update(t, 'utf8'); };
var JS = ['look', 'paint', 'field', 'stage', 'content', 'notes', 'diary', 'store', 'places', 'app', 'setup'], LINK = 'https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,ROND@6..144,380..600,0..100&display=swap';
var css = read('css/app.css'), js = JS.map(function (f) { return read('js/' + f + '.js'); }).join('\n'), page = read('index.html');
if (/<\/script/i.test(js)) throw new Error('the code must not contain a closing script tag');
// Two functions with the same name in one file: the second one silently takes the place of the first.
JS.forEach(function (f) { var seen = {}; (read('js/' + f + '.js').match(/^  function \w+/gm) || []).forEach(function (x) { if (seen[x]) throw new Error(f + '.js has two of these:' + x.slice(10)); seen[x] = 1; }); });

// With the typeface's files in src/fonts it becomes part of the app, and nothing is asked from Google any more.
// Until then it's asked for as if for printing, so a slow connection never holds up the first page. app.js switches it on when it's there.
var own = fs.existsSync(path.join(S, 'fonts')) ? fs.readdirSync(path.join(S, 'fonts')).filter(function (f) { return /\.woff2$/.test(f); }).sort() : [], font = '';
if (own.length) css = read('fonts/fonts.css') + '\n' + css; else font = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" id="face" media="print" href="' + LINK + '">';

var icons = fs.readdirSync(path.join(S, 'icons')).filter(function (f) { return /\.png$/.test(f); }).sort(), sw = read('sw.js').replace("CORE = [", 'CORE = [' + own.map(function (f) { return "'" + f + "', "; }).join('')), man = read('manifest.webmanifest');
// Version 1 lives on the same address with the id "/" (its "./" counts from the address, not from the folder). With the same id a phone would take this app for an update of version 1.
if (!/^\/[a-z0-9-]+$/.test(JSON.parse(man).id)) throw new Error('the app needs an id of its own');
var h = sha([page, css, js, sw, man].join('\u0000')); icons.forEach(function (f) { h.update(fs.readFileSync(path.join(S, 'icons', f))); }); own.forEach(function (f) { h.update(fs.readFileSync(path.join(S, 'fonts', f))); }); var version = h.digest('hex').slice(0, 8);
js = js.replace(/__VERSION__/g, version); sw = sw.replace(/__VERSION__/g, version);
page = page.replace('%FONT%', function () { return font; }).replace('%CSS%', function () { return css; }).replace('%JS%', function () { return js; });

// Only the two scripts in this page may run, and the page may only talk to its own address.
var hashes = [], m, re = /<script>([\s\S]*?)<\/script>/g; while ((m = re.exec(page))) hashes.push("'sha256-" + sha(m[1]).digest('base64') + "'"); if (hashes.length !== 2) throw new Error('expected two scripts, found ' + hashes.length);
page = page.replace('%POLICY%', ["default-src 'none'", 'script-src ' + hashes.join(' '), "style-src 'unsafe-inline'" + (own.length ? '' : ' https://fonts.googleapis.com'), 'font-src ' + (own.length ? "'self'" : 'https://fonts.gstatic.com'), "img-src 'self' data: blob:", "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'", "form-action 'none'", "base-uri 'none'", "object-src 'none'"].join('; '));

fs.mkdirSync(O, { recursive: true }); var put = function (f, t) { fs.writeFileSync(path.join(O, f), t); };
put('index.html', page); put('sw.js', sw); put('manifest.webmanifest', man.replace('"id": "/selfhood"', '"id": "/' + HOME + '"')); put('.nojekyll', ''); icons.forEach(function (f) { fs.copyFileSync(path.join(S, 'icons', f), path.join(O, f)); }); own.forEach(function (f) { fs.copyFileSync(path.join(S, 'fonts', f), path.join(O, f)); });
// The picture a chat shows when someone sends the link. The app itself never loads it.
fs.copyFileSync(path.join(S, 'share.jpg'), path.join(O, 'share.jpg'));
console.log('version ' + version + ', page ' + Math.round(Buffer.byteLength(page) / 1024) + ' KB, with internet ' + Math.round(require('zlib').gzipSync(page).length / 1024) + ' KB to load' + (own.length ? ', own typeface' : ', typeface from Google'));
