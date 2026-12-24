// Everything around the diary: the first pages, help and numbers, the two questions, settings, backup, the home screen and updates.
(function () {
  'use strict';
  var App = window.App, K = window.Store, C = window.Content, P = window.Places, V = App.V, A = App.A, AFTER = App.AFTER, ui = App.ui, D = App.D, $ = App.$, $$ = App.$$, esc = App.esc, bar = App.bar, VERSION = '__VERSION__';
  var ua = navigator.userAgent || '', android = /Android/i.test(ua), ios = !android && (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)), phone = android || ios, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function none() { /* nothing to do */ }
  function many(n, one, more) { return n + ' ' + (n === 1 ? one : more || one + 's'); }
  function span(d) { var k = d.moments.map(D.of).sort(), a = k[0], b = k[k.length - 1]; return !k.length ? '' : a === b ? 'from ' + K.long(a) : 'from ' + K.long(a) + ' to ' + K.long(b); }
  function redraw() { if (ui.view === 'today') App.swap('#one', App.one()); }

  // ---------- The first page ----------
  // The sphere shows a few feelings while you read. With less motion switched on, it stays with the first one.
  var SHOW = [['Calm', 'Happy'], ['Overwhelmed'], ['Proud', 'Calm'], ['Sad', 'Loving']].map(function (l) { return l.filter(function (w) { return C.word[w]; }).map(function (w) { var x = C.word[w]; return { p: x.p, e: x.e, word: w }; }); });
  function old() { var t = App.keep.v1(), r = t && K.fromV1(t); return r && (r.data.moments.length || Object.keys(r.data.days).length) ? r.data : null; }
  V.welcome = function () {
    var v1 = old();
    return { cls: 'hi', html: '<div class="orb" data-ball="hero"></div><div class="below"><h1 class="h">One sentence for how you are.</h1><p style="margin-top:10px">What you feel, what it’s about, what you’ll do now. When something keeps coming back, the app asks: is this you?</p>' +
      '<p class="small" style="margin-top:12px">Everything stays on this ' + App.DEV + '. No account, and nothing you write is sent anywhere. It isn’t therapy.</p>' +
      '<div class="live"><label class="pick"><span>I live in</span>' + places() + '</label><p class="small" id="emerg">' + emerg() + '</p></div></div>' +
      '<div class="foot">' + (v1 ? '<div class="stack"><button class="main" data-do="startold">Bring in my version 1 diary</button><button class="other" data-do="start">Start empty</button></div><p class="small" style="margin-top:10px;text-align:center">' + D.cap(many(v1.moments.length, 'check-in')) + '. The original stays as it is.</p>' : '<button class="main" data-do="start">Start</button>') + '</div>' };
  };
  AFTER.welcome = function () {
    var i = 0, set = function (s) { var l = App.mixLook(SHOW[i]); App.hero(l, s); App.room(l); }; set(0.8); clearInterval(ui.turn);
    ui.turn = setInterval(function () { if (ui.view !== 'welcome') { clearInterval(ui.turn); return; } if (document.hidden || App.stage.still) return; i = (i + 1) % SHOW.length; set(2.4); }, 5600);
  };
  A.start = function () { App.data.since = App.today(); App.save(); App.go('today'); };
  A.startold = function () { var v1 = old(), n = v1 ? K.add(App.data, v1).moments : 0; A.start(); if (n) { App.answer(D.cap(many(n, 'moment')) + ' brought in from version 1. You’ll find the days under “Me”.'); setTimeout(redraw, 5200); } };

  // ---------- Where you live ----------
  // The country follows the phone's own time zone until you choose one yourself. It's only used for the emergency number.
  function where() { var p = App.data.help.place; return p && p !== 'auto' ? p : P.guess(); }
  function places() { var w = where(); return '<select data-place aria-label="Country">' + (w ? '' : '<option value="">Choose a country</option>') + P.all().map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === w ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'; }
  function emerg() { var N = P.num(where()); return N ? 'In an emergency, call ' + N.call + (N.what ? ' (' + N.what + ')' : '') + '. You’ll find this under “Need help now?”.' : where() ? 'There’s no checked number for this country yet. You can add it under “Need help now?”.' : 'It’s only used for the emergency number.'; }
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-place]')) return; var v = e.target.value; App.data.help.place = !v || v === P.guess() ? 'auto' : v;
    if (ui.view === 'welcome') { $('#emerg').textContent = emerg(); return; } App.save(); $('#calls').innerHTML = calls(); numbers();
  });

  // ---------- Need help now ----------
  function tel(v) { return String(v || '').replace(/[^+\d*#]/g, ''); }
  function call(c, v, text) { return tel(v) ? '<a class="' + c + '" href="tel:' + tel(v).replace(/#/g, '%23') + '">' + esc(text) + '</a>' : ''; }
  function calls() {
    var h = App.data.help, cc = where(), N = P.num(cc), out = '';
    if (tel(h.num)) out = call('main', h.num, 'Call ' + h.num);
    else if (N) out = call('main', N.call, 'Call ' + N.call + (N.what ? ', ' + N.what : '')) + N.also.map(function (x) { return call('other', x[0], 'Call ' + x[0] + (x[1] ? ', ' + x[1] : '')); }).join('') + (N.note ? '<p class="small">' + N.note + '</p>' : '');
    else out = call('main', '112', 'Try 112') + '<p class="small">' + P.any + '</p><button class="other" data-do="addnum">Add your emergency number</button>';
    out += '<label class="pick for"><span>' + (tel(h.num) ? 'Your own number. You’re in' : N ? 'This number is for' : 'You’re in') + '</span>' + places() + '</label>';
    return out + call('other', h.line, 'Call my helpline, ' + h.line) + call('other', h.friend, 'Call someone I trust, ' + h.friend) + '<a class="other" href="' + esc(P.lines(cc)) + '" target="_blank" rel="noopener">Find a helpline where I live</a>';
  }
  function numbers() { var N = P.num(where()), i = $('[data-help=num]'); if (i) i.placeholder = N ? N.call : 'Add a number'; }
  V.help = function (o) {
    var h = App.data.help, field = function (k, label) { return '<label><span class="small">' + label + '</span><input type="tel" data-help="' + k + '" maxlength="40" autocomplete="off" value="' + esc(h[k]) + '" placeholder="Add a number"></label>'; };
    return { cls: 'long', html: bar(App.BACK) + (o && o.hard ? '<p class="me lead">That’s hard. You don’t have to get through it alone.</p>' : '') + '<h1 class="h" style="margin-top:8px">If you’re in danger, or thinking about ending your life, call now.</h1><div class="stack" id="calls" style="margin:22px 0 26px">' + calls() + '</div>' +
      '<div class="block"><h2 class="h2">Breathe with the sphere</h2><p class="soft">In through your nose for 4, out slowly for 6. Keep it gentle.</p><div class="mini" data-ball="hero" style="height:190px;margin-top:14px"></div></div>' +
      '<div class="block set" id="mynum"><h2 class="h2" style="margin-bottom:-10px">My numbers</h2>' + field('num', 'Emergency number, if yours is a different one') + field('line', 'A helpline where you live') + field('friend', 'Someone you trust') + '</div>' };
  };
  AFTER.help = function (el) {
    var l = App.lookAt(74, 24, 0); App.stage.day.a.set(0); App.hero(l); App.room(l); numbers(); ui.breath = 0;
    $$('[data-help]', el).forEach(function (i) { i.oninput = function () { App.data.help[i.dataset.help] = i.value.trim(); App.save(); $('#calls').innerHTML = calls(); }; });
  };
  A.addnum = function () { var i = $('[data-help=num]'); $('#mynum').scrollIntoView({ block: 'start' }); i.focus(); };

  // ---------- Two short questions after two heavy weeks ----------
  // The PHQ-2, a first check that is free to use. Three or more is where doctors usually ask further. The answers are never saved, and no number is shown.
  var ASK = ['Little interest or pleasure in doing things', 'Feeling down, depressed or hopeless'], OFTEN = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];
  V.two = function (o) {
    if (!o.done) return { cls: 'long', html: bar('<button class="link" data-do="twoend">Close</button>') + '<div class="mini left" data-ball="hero"></div><h1 class="h">Over the last two weeks, how often have these bothered you?</h1>' +
      ASK.map(function (q, i) { return '<section class="ask2"><h2 class="h2">' + q + '</h2><div class="chips">' + OFTEN.map(function (a, n) { return '<button class="chip" data-do="often" data-id="' + i + '" data-v="' + n + '" aria-pressed="' + ((ui.two || [])[i] === n) + '">' + a + '</button>'; }).join('') + '</div></section>'; }).join('') +
      '<p class="small" style="margin-top:18px">Your answers aren’t saved.</p><div class="foot stick"><button class="main" data-do="twodone" id="twodone" disabled>Done</button></div>' };
    var a = o.done, sum = a[0] + a[1], most = function (n) { return n === 3 ? 'nearly every day' : n === 2 ? 'on most days' : 'on some days'; };
    var say = 'For the last two weeks ' + (a[1] && a[0] ? 'I’ve felt down ' + most(a[1]) + ', and I’ve had little interest in things ' + (a[0] === a[1] ? 'just as often' : most(a[0])) : a[1] ? 'I’ve felt down ' + most(a[1]) : 'I’ve had little interest in things ' + most(a[0])) + '. I’d like to talk about it.';
    return { cls: 'long', html: bar('<button class="link" data-do="twoend">Close</button>') + '<div class="mini left" data-ball="hero"></div>' + (sum > 2 ?
      '<h1 class="h">This is worth talking about with a doctor.</h1><p style="margin-top:12px">When people answer like this, doctors usually ask more. It isn’t a diagnosis, and it doesn’t mean something is wrong with you. There is good help for it.</p><div class="block" style="margin-top:22px"><h2 class="h2">Something you could say</h2><p class="me lead" style="margin-bottom:0">“' + say + '”</p></div><p class="small">Your backup can be read by a person too, if you’d like to show someone your last weeks. <button class="link strong in" data-do="backup">Save a backup</button></p>' :
      '<h1 class="h">It still looks like a hard stretch.</h1><p style="margin-top:12px">Your answers don’t point to more than that right now. Two questions can miss things, though, so trust how you feel. If it goes on, or gets in the way of your days, talk to a doctor or to someone you trust. You don’t have to wait until it’s worse.</p>') +
      '<div class="stack" style="margin-top:22px">' + (sum > 2 ? '<button class="main" data-do="numbers">Numbers to call</button><button class="other" data-do="twoend">Done</button>' : '<button class="main" data-do="twoend">Done</button><button class="other" data-do="numbers">Numbers to call</button>') + '</div>' };
  };
  AFTER.two = function () { var l = App.lookAt(74, 24, 0); App.hero(l); App.room(l); ready2(); };
  function ready2() { var b = $('#twodone'), t = ui.two || []; if (b) b.disabled = t[0] == null || t[1] == null; }
  function asked2() { App.data.two = App.today(); App.save(); }
  A.two = function () { ui.two = []; App.go('two'); };
  A.often = function (b) { var i = +b.dataset.id; ui.two[i] = +b.dataset.v; $$('[data-do=often][data-id="' + i + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); ready2(); };
  A.twodone = function () { var a = ui.two; ui.two = null; asked2(); App.go('two', { done: a, keepBack: true }); };
  A.twoend = function () { ui.two = null; asked2(); App.go('today', { keepBack: true }); };
  A.notwo = function () { asked2(); redraw(); };

  // ---------- Settings ----------
  function when(h, m) {
    var t = new Date(), s = new Date(t.getFullYear(), t.getMonth(), t.getDate(), h, m), f = function (d) { return d.getFullYear() + D.two(d.getMonth() + 1) + D.two(d.getDate()) + 'T' + D.two(d.getHours()) + D.two(d.getMinutes()) + '00'; }, z = ''; if (s < t) s.setDate(s.getDate() + 1); try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { z = ''; }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('How are you?') + '&details=' + encodeURIComponent('Open Selfhood, or just let it pass.\n' + location.origin + location.pathname) + '&dates=' + f(s) + '/' + f(new Date(s.getTime() + 3e5)) + '&recur=' + encodeURIComponent('RRULE:FREQ=DAILY') + (z ? '&ctz=' + encodeURIComponent(z) : '');
  }
  A.settings = function () {
    var s = App.data.set, ch = function (k, l) { return '<div class="chips">' + l.map(function (x) { return '<button class="chip" data-do="set" data-k="' + k + '" data-v="' + x[0] + '" aria-pressed="' + (String(s[k]) === String(x[0])) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }, row = function (d, t) { return '<button class="other" data-do="' + d + '">' + t + '</button>'; };
    App.panel('<h2 class="h2">Settings</h2><div class="set"><div><p>My diary</p>' + (App.data.saved ? '<p class="small">Last backup on ' + K.long(App.data.saved) + '.</p>' : '<p class="small">It’s only on this ' + App.DEV + '. A backup is a text file you can also read yourself.</p>') + '<div class="stack rows">' + row('backup', 'Save a backup') + row('restore', 'Bring a backup back') + (old() ? row('bringold', 'Bring in my version 1 diary') : '') + (['about', 'did'].some(function (k) { return App.data.mine[k].some(function (x) { return !x.off; }); }) ? row('mywords', 'My own words') : '') + '</div></div>' +
      '<div>' + (ios ? '<p>Remind me every day</p><p class="small" style="margin:4px 0 12px">The Reminders app on your ' + App.DEV + ' does this well: add “How are you?”, choose a time, and let it repeat every day.</p><p class="small"><label for="rtime">Or with Google Calendar, every day at</label></p>' : '<p><label for="rtime">Remind me every day at</label></p>') + '<div class="at"><input type="time" id="rtime" value="18:00" required><a class="chip" id="radd" target="_blank" rel="noopener" href="' + esc(when(18, 0)) + '">Add to my calendar</a></div><p class="small">' + (ios ? '' : 'Google Calendar does the reminding. ') + 'It’s 30 minutes early unless you set the notification there to ' + (phone ? '“At time of event”' : '0 minutes') + ' before you save. You can add more than one.</p></div>' +
      '<div><p>Light</p>' + ch('look', [['auto', 'Dark in the evening'], ['phone', 'Like my ' + App.DEV], ['light', 'Always light'], ['dark', 'Always dark']]) + '</div>' +
      '<div><p>Look back at the day from</p>' + ch('evening', [[17, '17:00'], [18, '18:00'], [20, '20:00'], [30, 'Never']]) + '</div><div><p>My week ends on</p>' + ch('week', [[5, 'Friday'], [6, 'Saturday'], [0, 'Sunday'], [9, 'Never']]) + '</div>' +
      '<div><p>Good to know</p>' + ch('know', [[1, 'On'], [0, 'Off']]) + '<p class="small" style="margin-top:9px">A short note from research after you save how you feel. Three a day at most.</p></div>' +
      '<div><p>This app</p><div class="stack rows">' + row('help', 'Help and my numbers') + (phone && !standalone() ? row('install', 'Add to home screen') : '') + row('wipe', 'Delete everything') + '</div></div><p class="small">Selfhood, version ' + VERSION + '. It’s a diary, not therapy. Everything stays on this ' + App.DEV + '.</p></div>');
    // Any time you like. The link always carries the time that's in the box.
    $('#rtime').addEventListener('input', function () { var t = /^(\d\d):(\d\d)/.exec(this.value); if (t) $('#radd').href = when(+t[1], +t[2]); });
  };

  // Words you added yourself. Taking one out only means it isn't offered any more.
  A.mywords = function () {
    var li = function (k, t) { var l = App.data.mine[k].filter(function (x) { return !x.off; }); return l.length ? '<h3>' + t + '</h3><ul class="owns">' + l.map(function (x) { return '<li><span>' + esc(x.label) + '</span><button class="link" data-do="delword" data-v="' + k + '" data-id="' + x.id + '" aria-label="Remove ' + esc(x.label) + '">Remove</button></li>'; }).join('') + '</ul>' : ''; }, all = li('about', 'Reasons') + li('did', 'Actions');
    App.panel('<h2 class="h2">My own words</h2><p class="small">' + (all ? 'A word you remove isn’t offered any more. Where you’ve used it, it stays.' : 'There are none left. You can add a new one whenever you like.') + '</p>' + all);
  };
  A.delword = function (b) { K.drop(App.data, b.dataset.v, b.dataset.id); App.save(); A.mywords(); };

  // ---------- Backup ----------
  // The phone's own share sheet where there is one, so the file can go to your drive or your mail. Otherwise a download.
  function give(name, text, done) {
    var file = null, link = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); done('Backup saved to your downloads.'); };
    try { file = new File([text], name, { type: 'text/plain' }); } catch (e) { file = null; }
    if (phone && file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: name }).then(function () { done('Backup made.'); }, function (e) { if (!e || e.name !== 'AbortError') link(); }); else link();
  }
  A.backup = function () { give(K.name(App.now()), K.write(App.data, App.now()), function (t) { App.data.saved = App.today(); if (App.save()) App.toast(t); if ($('#panel').open) App.shut(); redraw(); }); };
  A.nobackup = function () { App.data.nudge = App.today(); App.save(); redraw(); };
  A.restore = function () { var f = $('#file'); f.value = ''; f.click(); };
  function sorry(t, x) { App.panel('<h2 class="h2">' + t + '</h2><p style="margin:8px 0 18px">' + x + '</p><button class="main" data-do="shut">Okay</button>'); }
  function opened(f) {
    if (!f) return; if (f.size > 3e7) { sorry('That isn’t a backup', 'This file is far too large. A backup has “backup” in its name and ends in .txt.'); return; }
    var r = new FileReader(); r.onerror = function () { sorry('That didn’t work', 'The file couldn’t be opened. Try copying it to this ' + App.DEV + ' first.'); };
    r.onload = function () {
      var b = K.read(String(r.result)); if (!b) sorry('That isn’t a backup', 'A backup has “backup” in its name and ends in .txt. Nothing has changed.'); else if (b.newer) sorry('This backup is newer than the app', 'Close the app and open it again with internet, so it can update. Then try again.'); else if (b.broken) sorry('This backup is damaged', 'Its last line is missing or was changed, so it can’t be read. Nothing has changed.');
      else offer('Bring this backup back?', b.data, 'Saved on ' + (b.on ? K.long(b.on) : 'an unknown day') + '. What’s already here stays, what’s missing is added.' + (b.lost ? ' ' + D.cap(many(b.lost, 'entry', 'entries')) + ' couldn’t be read.' : ''), 'Bring it back');
    }; r.readAsText(f);
  }
  function offer(title, d, text, yes) { ui.bring = d; App.panel('<h2 class="h2">' + title + '</h2><p style="margin:8px 0">' + D.cap(many(d.moments.length, 'moment')) + ' ' + span(d) + '.</p><p class="small" style="margin-bottom:18px">' + text + '</p><div class="stack"><button class="main" data-do="bring">' + yes + '</button><button class="other" data-do="shut">Cancel</button></div>'); }
  A.bring = function () { var d = ui.bring, n = d ? K.add(App.data, d) : null; ui.bring = null; App.shut(); if (!n) return; if (!App.data.since) App.data.since = App.today(); var ok = App.save(); App.go('me', { keepBack: true }); if (ok) App.toast(n.moments ? D.cap(many(n.moments, 'moment')) + ' added.' : n.days || n.lines || n.plans ? 'What was missing is added.' : 'Everything in it was already here.'); };
  A.bringold = function () { var v1 = old(); if (v1) offer('Bring in version 1?', v1, 'Version 1 keeps its own diary, unchanged. If you’ve done this before, only new check-ins are added.', 'Bring it in'); else sorry('No version 1 diary here', 'This browser doesn’t have one. Open this page in the browser where you use version 1, and try again there.'); };

  // ---------- Delete everything ----------
  A.wipe = function () { App.panel('<h2 class="h2">Delete everything?</h2><p style="margin:8px 0">All your moments, sentences and plans on this ' + App.DEV + ' are deleted. That can’t be undone.</p><p class="small" style="margin-bottom:18px">Backups you saved stay where they are.' + (old() ? ' Version 1 isn’t touched.' : '') + '</p><div class="stack"><button class="main" data-do="shut">Keep my diary</button><button class="other" data-do="backup">Save a backup first</button><button class="other" data-do="wipesure">Delete everything</button></div>'); };
  A.wipesure = function () { var n = App.data.moments.length; App.panel('<h2 class="h2">Are you sure?</h2><p style="margin:8px 0 18px">' + (n ? D.cap(many(n, 'moment')) + ' will be gone for good.' : 'Everything will be gone for good.') + '</p><div class="stack"><button class="main" data-do="shut">Keep my diary</button><button class="other" data-do="wipeall">Yes, delete everything</button></div>'); };
  A.wipeall = function () { App.shut(); App.keep.wipe(); App.load(); ['fresh', 'note', 'before', 'word', 'gone', 'said', 'eve', 'eveList', 'last', 'unsaved', 'kept', 'seen', 'know', 'tip'].forEach(function (k) { ui[k] = null; }); App.go('welcome'); App.toast('Everything is deleted.'); };

  // ---------- The home screen ----------
  // Chrome, Samsung Internet and Edge can add it with one tap. The others get directions. A window inside another app can't do it at all, so that one leads to the real browser.
  // On an iPhone the app on the home screen keeps a diary of its own, apart from the browser's, and a browser there can clear a page nobody opened for a week. So it's said before anyone starts.
  var test = (location.search.match(/[?&]install=([a-z]+)/) || [])[1], ask = null, here = location.href.split('#')[0].replace(/[?&]install=[a-z]+/, '').replace(/\?$/, ''), LATER = 'mood-2-later';
  var kind = test || (/; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\/|Telegram|Snapchat|musical_ly|Bytedance|MicroMessenger|GSA\/|Twitter/i.test(ua) || (ios && !/Safari\//.test(ua)) ? 'inapp' : ios ? 'iphone' : /SamsungBrowser/i.test(ua) ? 'samsung' : /Firefox/i.test(ua) ? 'firefox' : /EdgA/i.test(ua) ? 'edge' : /OPR\//i.test(ua) ? 'opera' : 'chrome');
  var HOW = { chrome: 'Tap <b>⋮</b> at the top right, then <b>Add to home screen</b> or <b>Install app</b>.', samsung: 'Tap <b>☰</b> at the bottom right, then <b>Add page to</b>, then <b>Home screen</b>.', firefox: 'Tap <b>⋮</b>, then <b>Add app to Home screen</b>.', edge: 'Tap <b>⋯</b> at the bottom, then <b>Add to phone</b>.', opera: 'Tap <b>⋮</b>, then <b>Add to</b>, then <b>Home screen</b>.' };
  // Since version 26, Share is behind the three dots in Safari on an iPhone. Other browsers have it in their menu.
  var STEPS = [/CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo/i.test(ua) ? 'Open the browser’s menu and tap <b>Share</b>.' : +(/Version\/(\d+)/.exec(ua) || [0, 99])[1] < 26 || /iPad|Macintosh/.test(ua) ? 'Tap <b>Share</b>.' : 'Tap <b>⋯</b> next to the address, then <b>Share</b>.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Open it from there, and start.'];
  var waited = /^(iphone|inapp)$/.test(kind), chrome = 'intent://' + here.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function put(k) { try { sessionStorage.setItem(LATER, k); } catch (e) { none(); } } function got() { try { return sessionStorage.getItem(LATER); } catch (e) { return null; } }
  App.first = function () { return (phone || test) && !standalone() && !got() ? 'install' : 'welcome'; };
  function how() {
    var t = 'Put Selfhood on your home screen', x = 'It opens like an app, also without internet.', b = '';
    if (ui.added) { t = 'It’s on your home screen'; x = 'Open it from there from now on. What you save here comes with it.'; b = '<button class="other" data-do="notinstall">Stay here for now</button>'; }
    else if (ask) b = '<button class="main" data-do="addhome">Add to home screen</button>';
    else if (kind === 'inapp' && !ios) { t = 'Open this in Chrome first'; x = 'This window belongs to another app. What you write here wouldn’t be in your own app later.'; b = '<a class="main" href="' + esc(chrome) + '">Open in Chrome</a><button class="other" data-do="copylink">Copy the link</button>'; }
    else if (kind === 'inapp') { t = 'Open this in Safari first'; x = 'This window belongs to another app. What you write here wouldn’t be in your own app later. Use its menu to open the page in Safari.'; b = '<button class="other" data-do="copylink">Copy the link</button>'; }
    else if (kind === 'iphone') {
      var mine = ui.kept || App.keep.state === 'ok';
      return '<h1 class="h">' + t + '</h1><ol class="steps" style="margin:14px 0">' + STEPS.map(function (s) { return '<li><span>' + s + '</span></li>'; }).join('') + '</ol><p class="small" style="padding-bottom:' + (mine ? 0 : 14) + 'px">' + (mine ? 'The app there starts with an empty diary of its own. To take this one along, save a backup first. Then choose “Bring a backup back” in the app’s settings.' : 'What you write here in the browser doesn’t come along, and your ' + App.DEV + ' can delete it after a week without a visit.') + '</p>' + (mine ? '<div class="stack" style="margin-top:14px"><button class="other" data-do="backup">Save a backup first</button></div>' : '');
    }
    else if (waited) { x = HOW[kind] || HOW.chrome; if (android && kind === 'chrome') b = '<a class="other" href="' + esc(chrome) + '">No ⋮ menu? Open in Chrome</a>'; }
    return '<h1 class="h">' + t + '</h1><p style="margin:10px 0 20px">' + x + (waited && !ask && !ui.added && !/^inapp/.test(kind) ? ' Then it opens like an app, also without internet.' : '') + '</p><div class="stack">' + b + '</div><p class="small" id="copied" role="status" style="margin-top:12px"></p>';
  }
  function rehow() { if (ui.view === 'install') App.swap('#how', how()); }
  V.install = function () { return { cls: 'hi', html: bar('<span></span>', '<button class="link" data-do="notinstall">' + (ui.kept || App.keep.state === 'ok' ? 'Close' : 'Not now') + '</button>') + '<div class="orb" data-ball="hero"></div><div class="below" id="how">' + how() + '</div>' }; };
  AFTER.install = function () { var l = App.mixLook(SHOW[0]); App.hero(l); App.room(l); if (!waited) setTimeout(function () { waited = true; if (!ask && !ui.added) rehow(); }, 1200); };
  A.install = function () { App.shut(); App.go('install'); }; A.notinstall = function () { put('1'); App.go(App.keep.state === 'new' ? 'welcome' : 'today', { keepBack: true }); };
  A.addhome = function () { var p = ask; if (!p) return; ask = null; p.prompt(); (p.userChoice || Promise.resolve({})).then(function (c) { waited = true; if (c && c.outcome === 'accepted') ui.added = true; rehow(); }); };
  A.copylink = function () { var n = $('#copied'), ok = function () { n.textContent = 'Copied. Open ' + (ios ? 'Safari' : 'Chrome') + ', paste it into the address bar, and go.'; }, no = function () { n.textContent = here; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(here).then(ok, no); else no(); };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; rehow(); });
  window.addEventListener('appinstalled', function () { ask = null; ui.added = true; rehow(); });

  // ---------- Without internet, and new versions ----------
  // A new version is looked for whenever the app is opened or comes back, and the worker says which one it has. A newer one takes over right away, but only if nothing has been pressed yet. Otherwise it waits until you're done, also when it was already on its way.
  function worker() {
    if (!('serviceWorker' in navigator) || (local && !/[?&]sw/.test(location.search))) return;
    var sw = navigator.serviceWorker, last = 0, busy = false;
    ['pointerdown', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { busy = true; if (!ui.going) return; ui.going = false; window.stop(); try { sessionStorage.removeItem('mood-2-new'); } catch (e) { none(); } }, { passive: true, capture: true }); });
    sw.addEventListener('message', function (e) { if (!e.data || !e.data.page) return; ui.renew = e.data.page !== VERSION; if (ui.renew && !busy) App.later(); });
    sw.register('sw.js').then(function (r) {
      var check = function () { if (r.active) r.active.postMessage('check'); }, look = function () { if (document.hidden) { busy = false; return; } if (!navigator.onLine || Date.now() - last < 6e4) return; last = Date.now(); check(); r.update().catch(none); };
      sw.addEventListener('controllerchange', check); look(); document.addEventListener('visibilitychange', look); window.addEventListener('online', function () { last = 0; look(); });
    }).catch(none);
  }
  App.ready = function () { var f = document.createElement('input'); f.type = 'file'; f.id = 'file'; f.accept = '.txt,text/plain'; f.hidden = true; f.addEventListener('change', function () { opened(f.files[0]); }); document.body.appendChild(f); worker(); };
})();
