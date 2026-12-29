// RdyDeck iOS app: the native side of the web app.
// copy-web.mjs puts this file first in the <head> of every page in the iOS build. The website
// and the Play app never load it. Everything here only runs inside the iOS app (Capacitor).
//
// What it does there:
//  1. Marks the page as an app page (PT_IOS, and the same "app" mark the Play app uses), so there
//     are no ads, no Install button, no store buy links and no links to other app stores. Error
//     report and grade flag controls are hidden too, since those only send from rdydeck.com.
//  2. Keeps every link inside the app: pages that open in a new tab on the website open in the
//     same view here (swipe from the left edge to go back). Other sites open in Safari.
//  3. Backs up saved decks and settings (localStorage) to a file in the app's Library folder,
//     which iOS keeps and iCloud backs up, and puts them back if iOS ever clears web storage.
//  4. Gets the weekly data files (meta, matchups, top lists) fresh from rdydeck.com when online,
//     keeps the last copy on the device, and falls back to the copy bundled in the app.
//  5. Uses the iOS share sheet for Share buttons, including grade pictures.
//  6. Adds light haptic taps in Prize Check, Quickest Win and the drills.
//  7. Opens rdydeck:// links (deck links and a few screens) inside the app.
// No data about the player is sent anywhere by this file.
(function () {
  var C = window.Capacitor;
  var ios = false;
  try { ios = !!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform() === 'ios'); } catch (_) {}
  window.PT_IOS = ios;
  if (!ios) return;
  // Without a bundler, each native plugin is named once here (capacitor.js, loaded just before
  // this file, gives registerPlugin). CapacitorHttp comes with capacitor.js itself.
  function plug(n) { try { return C.registerPlugin ? C.registerPlugin(n) : (C.Plugins || {})[n]; } catch (_) { return (C.Plugins || {})[n] || null; } }
  var P = {
    App: plug('App'), Filesystem: plug('Filesystem'), Haptics: plug('Haptics'), Share: plug('Share'),
    StatusBar: plug('StatusBar'), CapacitorHttp: (C.Plugins || {}).CapacitorHttp || null
  };
  var html = document.documentElement;
  html.classList.add('pt-ios');

  // ── 1. App mark: the Play app's rules (index.html PT_PLAY reads pt_channel) ──
  try { sessionStorage.setItem('pt_channel', 'play'); } catch (_) {}
  var css = document.createElement('style');
  // Error reports and This Grade Looks Off only send from rdydeck.com, so the app hides their
  // controls instead of offering something that never sends (the app collects nothing).
  css.textContent = '.pt-ios a[href*="play.google.com"], .pt-ios .an61, .pt-ios .rdpb, .pt-ios #pwa-install-btn,' +
    ' .pt-ios .gf80-btn, .pt-ios #st80-rep { display:none !important; }';
  (document.head || html).appendChild(css);

  // ── 2. Links ──
  function sameApp(u) { return u.protocol === location.protocol && u.host === location.host; }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download')) return;
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { return; }
    if (sameApp(u) && a.target && a.target !== '_self') {
      e.preventDefault();
      location.assign(u.href);
    }
  }, true);
  var openWas = window.open;
  window.open = function (url, target, features) {
    try {
      var u = new URL(url, location.href);
      if (sameApp(u)) { location.assign(u.href); return window; }
    } catch (_) {}
    return openWas.call(window, url, target, features);
  };

  // ── 3. Saved decks and settings: a copy in Library/rdydeck/storage.json ──
  var FS = P.Filesystem;
  var MARK = 'rd_ios_mark';
  var BACKUP = 'rdydeck/storage.json';
  var backupTimer = 0;
  function allStorage() {
    var o = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k !== MARK) o[k] = localStorage.getItem(k); } } catch (_) {}
    return o;
  }
  function writeBackup() {
    clearTimeout(backupTimer); backupTimer = 0;
    if (!FS) return Promise.resolve();
    return FS.writeFile({ path: BACKUP, data: JSON.stringify({ v: 1, at: Date.now(), items: allStorage() }), directory: 'LIBRARY', encoding: 'utf8', recursive: true })
      .catch(function () {});
  }
  function soon() { if (!backupTimer) backupTimer = setTimeout(writeBackup, 1500); }
  try {
    var SP = Storage.prototype, setWas = SP.setItem, removeWas = SP.removeItem, clearWas = SP.clear;
    SP.setItem = function (k, v) { setWas.call(this, k, v); if (this === localStorage) soon(); };
    SP.removeItem = function (k) { removeWas.call(this, k); if (this === localStorage) soon(); };
    // "Clear all data" in Settings: the copy is cleared at once too, so nothing comes back.
    SP.clear = function () { clearWas.call(this); if (this === localStorage) { try { setWas.call(localStorage, MARK, '1'); } catch (_) {} writeBackup(); } };
  } catch (_) {}
  function restoreIfCleared() {
    var marked = false;
    try { marked = localStorage.getItem(MARK) === '1'; } catch (_) {}
    if (marked || !FS) { try { localStorage.setItem(MARK, '1'); } catch (_) {} return; }
    // No mark: the first start, or iOS cleared this app's web storage. Put the copy back if there is one.
    FS.readFile({ path: BACKUP, directory: 'LIBRARY', encoding: 'utf8' }).then(function (r) {
      var saved = null;
      try { saved = JSON.parse(r.data).items; } catch (_) {}
      var keys = saved ? Object.keys(saved) : [];
      try { localStorage.setItem(MARK, '1'); } catch (_) {}
      if (!keys.length) return;
      keys.forEach(function (k) { try { if (localStorage.getItem(k) === null) setWas.call(localStorage, k, saved[k]); } catch (_) {} });
      location.reload();
    }, function () { try { localStorage.setItem(MARK, '1'); } catch (_) {} });
  }
  restoreIfCleared();
  if (P.App) P.App.addListener('pause', function () { writeBackup(); });

  // ── 4. Fresh weekly data from rdydeck.com ──
  var LIVE = /^(data|matchups|top-lists|accuracy|meta-stats|top-cut|meta-cards|builder|calendar|rogue-lists)\.json$/;
  var HTTP = P.CapacitorHttp;
  var fetchWas = window.fetch;
  function liveName(input) {
    try {
      var u = new URL(typeof input === 'string' ? input : input.url, location.href);
      if (!sameApp(u)) return '';
      var name = u.pathname.replace(/^\/+/, '');
      return LIVE.test(name) ? name : '';
    } catch (_) { return ''; }
  }
  function okJson(text, bundled) {
    // Only take a copy that reads, with the same schema as the copy this version of the app was built with.
    var d = JSON.parse(text);
    if (bundled && bundled.schema !== undefined && d.schema !== bundled.schema) throw new Error('schema');
    return d;
  }
  function jsonResponse(text) { return new Response(text, { status: 200, headers: { 'Content-Type': 'application/json' } }); }
  if (fetchWas && HTTP && FS) {
    window.fetch = function (input, init) {
      var name = liveName(input);
      var method = (init && init.method) || (input && input.method) || 'GET';
      if (!name || String(method).toUpperCase() !== 'GET') return fetchWas.apply(this, arguments);
      var args = arguments, self = this, bundledText = null, bundled = null;
      var bundledP = fetchWas.call(self, '/' + name).then(function (r) { return r.ok ? r.text() : null; }).then(function (t) {
        bundledText = t; try { bundled = t ? JSON.parse(t) : null; } catch (_) {}
      }, function () {});
      var cachePath = 'rdydeck/live/' + name;
      function local() {
        // The last copy from rdydeck.com if it still fits this app version, else the bundled copy.
        return FS.readFile({ path: cachePath, directory: 'LIBRARY', encoding: 'utf8' }).then(function (c) {
          okJson(c.data, bundled);
          return jsonResponse(c.data);
        }).catch(function () {
          return bundledText !== null ? jsonResponse(bundledText) : fetchWas.apply(self, args);
        });
      }
      return bundledP.then(function () {
        if (navigator.onLine === false) return local();
        // Ask rdydeck.com, but never keep the screen waiting more than 2.5 seconds: a slower answer
        // is still saved for next time, and this time the local copy is used.
        var net = HTTP.get({ url: 'https://rdydeck.com/' + name, responseType: 'text', connectTimeout: 5000, readTimeout: 8000, headers: { Accept: 'application/json' } })
          .then(function (r) {
            var text = typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
            if (r.status !== 200) throw new Error('status');
            okJson(text, bundled);
            FS.writeFile({ path: cachePath, data: text, directory: 'LIBRARY', encoding: 'utf8', recursive: true }).catch(function () {});
            return text;
          });
        var late = new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); });
        return Promise.race([net.catch(function () { return null; }), late]).then(function (text) {
          return text !== null ? jsonResponse(text) : local();
        });
      });
    };
  }

  // ── 5. Share sheet ──
  var SH = P.Share;
  function fileToBase64(f) {
    return new Promise(function (ok, bad) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).replace(/^data:[^,]*,/, '')); };
      r.onerror = bad;
      r.readAsDataURL(f);
    });
  }
  if (SH) {
    navigator.canShare = function () { return true; };
    navigator.share = function (d) {
      d = d || {};
      var list = Array.prototype.slice.call(d.files || []);
      return Promise.all(list.map(function (f, i) {
        var name = 'share/' + (f.name || ('rdydeck-' + i)).replace(/[^\w.\-]+/g, '-');
        return fileToBase64(f).then(function (b64) {
          return FS.writeFile({ path: name, data: b64, directory: 'CACHE', recursive: true }).then(function (w) { return w.uri; });
        });
      })).then(function (uris) {
        var o = {};
        if (d.title) o.title = d.title;
        if (d.text) o.text = d.text;
        if (d.url) o.url = d.url;
        if (uris.length) o.files = uris;
        return SH.share(o);
      }).then(function () {}, function (err) {
        var e = new Error(String((err && err.message) || 'Share canceled'));
        e.name = 'AbortError';
        throw e;
      });
    };
  }

  // ── 6. Haptics ──
  var HP = P.Haptics, lastTap = 0;
  var GAME = '#screen-game, #screen-puzzle, #screen-results';
  function tap(style) {
    var now = Date.now();
    if (!HP || now - lastTap < 60) return;
    lastTap = now;
    HP.impact({ style: style || 'LIGHT' }).catch(function () {});
  }
  window.rdHaptic = tap;
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button, [role="button"], .card, [onclick]') : null;
    if (t && t.closest(GAME)) tap('LIGHT');
  }, true);

  // ── 7. rdydeck:// links ──
  // rdydeck://open/<page>#<hash> opens that page of the app, like a link to rdydeck.com would.
  // rdydeck://screen/<name> opens one of a few home screen sections. Nothing else is accepted.
  var SCREENS = ['home', 'puzzle', 'stats', 'calendar', 'basics', 'tier', 'compare', 'topcut', 'rogue', 'learn'];
  function openLink(raw) {
    var u;
    try { u = new URL(raw); } catch (_) { return; }
    if (u.protocol !== 'rdydeck:') return;
    var path = (u.pathname || '').replace(/^\/+/, '');
    if (u.host === 'screen') {
      if (SCREENS.indexOf(path) < 0) return;
      var go = function () { if (typeof showScreen === 'function') { try { showScreen(path); } catch (_) {} } };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', function () { setTimeout(go, 300); }, { once: true });
      return;
    }
    if (u.host !== 'open' || !/^([\w-]+\/)*([\w-]+\.html)?$/.test(path)) return;
    var hash = /^#[\w=&%.\-]*$/.test(u.hash || '') ? u.hash : '';
    location.assign('/' + path + hash);
  }
  if (P.App) {
    P.App.addListener('appUrlOpen', function (ev) { openLink(ev && ev.url); });
    // A link that started the app: once per start, on the first page only.
    try {
      if (!sessionStorage.getItem('rd_ios_launch')) {
        sessionStorage.setItem('rd_ios_launch', '1');
        P.App.getLaunchUrl().then(function (r) { if (r && r.url) openLink(r.url); }, function () {});
      }
    } catch (_) {}
  }

  // ── Pages outside the app screen (guides, rules, privacy): keep them clear of the status bar ──
  // The app screen (index.html) already pads for it; the other pages were made for a browser.
  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('screen-home')) return;
    var vp = document.querySelector('meta[name="viewport"]');
    if (vp && !/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover';
    html.classList.add('pt-ios-page');
    var st = document.createElement('style');
    st.textContent = 'html.pt-ios-page body { padding-top: calc(env(safe-area-inset-top, 0px) + 0.75rem) !important; }' +
      'html.pt-ios-page::after { content:""; position:fixed; top:0; left:0; right:0; height:env(safe-area-inset-top, 0px); background:var(--rd-ios-top, #131210); z-index:2147483647; pointer-events:none; }';
    document.head.appendChild(st);
    try { html.style.setProperty('--rd-ios-top', getComputedStyle(document.body).backgroundColor); } catch (_) {}
  });

  // ── Last: status bar text, update log wording ──
  window.addEventListener('load', function () {
    // Light text on a dark page, dark text on a light page.
    try {
      var bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [19, 18, 16];
      var lum = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) / 255;
      if (P.StatusBar) P.StatusBar.setStyle({ style: lum < 0.5 ? 'DARK' : 'LIGHT' }).catch(function () {});
    } catch (_) {}
    // The update log keeps its Google Play lines on the website; the iOS app leaves them out.
    try {
      if (typeof WHATS_PREV !== 'undefined' && WHATS_PREV.forEach) {
        WHATS_PREV.forEach(function (w) { if (w && w.items) w.items = w.items.filter(function (it) { return !/Google Play|Android|Play app/i.test((it && (it.t + ' ' + (it.d || ''))) || ''); }); });
      }
    } catch (_) {}
  });
})();
