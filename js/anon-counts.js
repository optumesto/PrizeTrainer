// ═══════════ 3.6.19: anonymous usage counts ═══════════
// A few actions are counted, so we can see which parts of RdyDeck get used:
//   grade  a deck's grade was shown on the Grade tab (once per deck each time its page is opened)
//   game   a game was finished, with which one (from GAMES below)
//   share  a share sheet was opened, with what it shares (from SHARES below)
//   back   this device opened RdyDeck on a new day after an earlier visit (once a day)
// Each count is one small POST to rdydeck.com/api/report (the site's own Cloudflare
// Worker) holding only { kind: 'count', event, game, src }, where src is 'web' or 'play'
// (the Google Play app, PT_PLAY). Never a deck, card name, deck name, id, random token,
// version, time, screen or browser. The Worker keeps only a total per day for each
// (event, game, src); see worker/rdydeck-worker.js.
//
// The one thing kept on the device is the date of the last visit (rd_last_visit, like
// "2026-11-20"), so 'back' goes once a day and only when an earlier day was seen here.
// Settings, Clear all data deletes it with the rest.
//
// Only from rdydeck.com (never the github.io copy, the stream card or a test browser),
// only when online, never waiting on the answer, and at most 50 a page load.
(function () {
  const EVENTS = ['grade', 'game', 'share', 'back'];
  const GAMES = ['prize', 'daily-challenge', 'daily-puzzle', 'rare-pull', 'guess-the-grade', 'goldfish', 'sparring', 'resource-count', 'prize-read'];
  const SHARES = ['grade', 'daily-challenge', 'daily-puzzle', 'rare-pull', 'guess-the-grade'];
  const HOSTS = ['rdydeck.com', 'www.rdydeck.com'];
  const LAST = 'rd_last_visit';
  const MAX = 50;
  let sent = 0;

  function on() {
    if (typeof location === 'undefined' || HOSTS.indexOf(location.hostname) < 0) return false;
    if (/[?&]overlay=1(&|$)/.test(location.search || '')) return false;       // the Creator kit's stream card
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || nav.onLine === false) return false;
    if (/jsdom|HeadlessChrome|bot|crawl|spider/i.test(nav.userAgent || '') || nav.webdriver) return false;
    return true;
  }
  function src() {
    try { if (typeof PT_PLAY !== 'undefined') return PT_PLAY ? 'play' : 'web'; } catch (_) {}
    // The Sparring page has no PT_PLAY of its own; the Play app's mark is kept for the visit.
    try { return sessionStorage.getItem('pt_channel') === 'play' ? 'play' : 'web'; } catch (_) { return 'web'; }
  }
  /** The body for one count, or null when the event or game is not on the lists. */
  function body(event, game) {
    if (EVENTS.indexOf(event) < 0) return null;
    const list = event === 'game' ? GAMES : event === 'share' ? SHARES : null;
    if (list ? list.indexOf(game) < 0 : game != null) return null;
    const b = { kind: 'count', event: event };
    if (list) b.game = game;
    b.src = src();
    return b;
  }
  function post(text) {
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/report', new Blob([text], { type: 'application/json' }))) return;
    } catch (_) {}
    try {
      const p = fetch('/api/report', { method: 'POST', body: text, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit' });
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }
  /** Send one count. Returns true when it went out. Never throws. */
  function count(event, game) {
    try {
      if (sent >= MAX || !on()) return false;
      const b = body(event, game);
      if (!b) return false;
      sent++;
      post(JSON.stringify(b));
      return true;
    } catch (_) { return false; }
  }
  function today() {
    const d = new Date(), p = n => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  /** 'back' once a day, only when this device saw an earlier day. Offline, nothing is read or written. */
  function backMark() {
    try {
      if (!on()) return;
      const t = today();
      let last = '';
      try { last = localStorage.getItem(LAST) || ''; } catch (_) { return; }
      if (last === t) return;
      try { localStorage.setItem(LAST, t); } catch (_) { return; }
      if (/^\d{4}-\d\d-\d\d$/.test(last) && last < t) count('back');
    } catch (_) {}
  }

  // Wrap a global function: pre() runs before it, post(pre's result) after it (after the
  // promise settles for an async one). The original's answer and errors are kept as they were.
  function hook(name, pre, post) {
    const orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      let t; try { t = pre ? pre.apply(this, arguments) : undefined; } catch (_) {}
      const r = orig.apply(this, arguments);
      const done = () => { try { post(t); } catch (_) {} };
      if (r && typeof r.then === 'function') r.then(done, () => {}); else done();
      return r;
    };
  }

  // grade: once per deck while its page stays open (leaving the deck's page starts a new view).
  let gradedFor = null;
  hook('renderGrade', null, () => {
    const id = typeof state !== 'undefined' && state ? state.activeDeckId : null;
    const scr = document.getElementById('screen-review'), tab = document.getElementById('rv-tab-grade');
    if (!id || id === gradedFor || !scr || !scr.classList.contains('active') || (tab && !tab.classList.contains('active'))) return;
    if (!document.querySelector('#grade-body .g-ring')) return;      // no grade shown (no card data yet)
    gradedFor = id;
    count('grade');
  });
  hook('showScreen', null, () => {
    const scr = document.getElementById('screen-review');
    if (!scr || !scr.classList.contains('active')) gradedFor = null;
  });

  // game: the prize game and the Daily challenge (a prize game on the day's deck).
  const lastGame = () => {
    const deck = typeof findDeck === 'function' && typeof state !== 'undefined' ? findDeck(state.activeDeckId) : null;
    return { deck, top: deck && deck.history ? deck.history[0] : undefined };
  };
  hook('revealPrizes', lastGame, before => {
    const now = lastGame();
    if (!now.deck || !now.top || now.top === before.top) return;  // asked to keep guessing, or not finished
    count('game', typeof DAILY_ID !== 'undefined' && now.deck.id === DAILY_ID ? 'daily-challenge' : 'prize');
  });
  // Goldfish and the two Practice drills each save one result when a round ends.
  const DRILLS = { gold: 'goldfish', res: 'resource-count', read: 'prize-read' };
  hook('drillStat', function (deck, key) { return DRILLS[key]; }, g => { if (g) count('game', g); });
  hook('pzFinish', () => typeof pzS !== 'undefined' && pzS && !pzS.over, was => { if (was) count('game', 'daily-puzzle'); });
  hook('rpEnd', () => typeof rpG !== 'undefined' && rpG && !rpG.over, was => { if (was) count('game', 'rare-pull'); });
  const gtgDone = () => {
    try { const r = gtgStore().results[_gtgKey]; return !!(r && r.done); } catch (_) { return true; }
  };
  hook('gtgGuess', () => gtgDone(), was => { if (!was && gtgDone()) count('game', 'guess-the-grade'); });

  // share: the share sheets. The grade card only counts when its sheet opened.
  hook('v45ShareGrade', null, () => { if (document.getElementById('gs261-pic')) count('share', 'grade'); });
  hook('shareDaily', null, () => count('share', 'daily-challenge'));
  hook('sharePuzzle', null, () => count('share', 'daily-puzzle'));
  hook('rpShare', null, () => count('share', 'rare-pull'));
  hook('shareGtg', null, () => count('share', 'guess-the-grade'));

  // Clear all data deletes the last visit date too.
  hook('clearAllStorage', null, () => { try { localStorage.removeItem(LAST); } catch (_) {} });

  // Sparring (opponent/play.html) calls rdCount itself when a game ends.
  window.rdCount = count;
  // For tests: the body a count would send, or null.
  window.rdCountBody = body;
  backMark();
})();
