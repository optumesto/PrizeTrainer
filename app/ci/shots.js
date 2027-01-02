// Screenshot run for the cloud Simulator only. copy-web.mjs adds this file to index.html when
// CI_SHOTS=1 (the iOS build workflow); the app that ships never has it.
// It walks the app through a few screens. After each one it writes Documents/ci/ready-N, waits
// for screens.sh to take the screenshot and answer with Documents/ci/done-N, then goes on.
(function () {
  var C = window.Capacitor;
  if (!C || !C.registerPlugin || window.top !== window) return;
  var FS = C.registerPlugin('Filesystem');
  var LAST = 21;
  // The last step opens another page (copy-web adds this file there too): say it is ready from there.
  if (/opponent\/play\.html$/.test(location.pathname)) {
    // Step LAST is the Sparring menu (its dropdowns); step LAST + 1 is a game at Take it back.
    if (sessionStorage.getItem('rd_ci_step') === String(LAST)) window.addEventListener('load', function () {
      setTimeout(function () {
        if (sessionStorage.getItem('rd_ci_menu')) { sparToTakeBack(); return; }
        sessionStorage.setItem('rd_ci_menu', '1');
        write('ready-' + LAST + '-sparring-menu').then(function () { return waitDone(LAST, 240); }).then(sparToTakeBack);
      }, 3000);
    });
    return;
  }
  if (location.pathname.replace(/\/index\.html$/, '/') !== '/' || sessionStorage.getItem('rd_ci_ran')) return;
  sessionStorage.setItem('rd_ci_ran', '1');
  var LIST = __DECK_LIST__;
  var steps = [
    ['home', function () {}],
    ['import', function () { openImportModal(); document.getElementById('import-name').value = LIST.name; var ta = document.getElementById('import-list'); ta.value = LIST.list; ta.dispatchEvent(new Event('input')); }],
    ['grade', function () { _v45GradeAfterImport = true; importDeck(); }, 25000],
    ['grade-explained', function () {
      // Open How this grade was worked out and the folds under it, and bring it to the top of the screen.
      var all = Array.prototype.slice.call(document.querySelectorAll('#screen-review details')), top = null;
      all.forEach(function (d) { var t = d.querySelector('summary'); if (t && /How this grade was worked out/.test(t.textContent)) { d.open = true; top = top || d; } });
      if (top) { top.querySelectorAll('details').forEach(function (d) { d.open = true; }); window.scrollBy(0, top.getBoundingClientRect().top - 120); }
      log('grade explained ' + !!top + ' of ' + all.length);
    }, 4000],
    ['odds', function () { showReviewTab('odds'); }],
    ['cards', function () { showReviewTab('cards'); }],
    ['prize-trainer', function () { startGameFromReview(); }],
    ['quickest-win', function () { showScreen('home'); openPuzzle(); }, 12000],
    ['meta-stats', function () { showScreen('home'); openMetaStats(); }],
    ['rogue-decks', function () { showScreen('home'); openRogueDecks(); }, 8000],
    ['learn', function () { showScreen('home'); openLearn(); }, 7000],
    ['lesson-question', function () { openLearn('prizes'); }, 7000],
    ['lesson-score', function () { playLesson('en'); }, 25000],
    ['lesson-question-de', function () { rdI18n.set('de', true); setTimeout(function () { openLearn('prizes'); }, 2500); }, 10000],
    ['lesson-score-de', function () { playLesson('de'); }, 25000],
    ['settings', function () { rdI18n.set('en', true); showScreen('home'); setTimeout(openSettings, 1500); }, 6000],
    ['strategy-scout', function () {
      closeSheet(); showScreen('home'); openGtd();
      setTimeout(function () { var f = document.getElementById('gtd-find'); if (f) { f.value = 'Drag'; gtdFindSet('Drag'); } }, 4000);
    }, 9000],
    ['battle-log', function () {
      closeSheet(); showScreen('home'); openTlog(state.activeDeckId); openTlogForm();
      setTimeout(function () {
        var b = document.querySelector('#bl99-box .bl99-paste'); if (b) b.click();
        var t = document.getElementById('bl99-text'); if (t) t.value = battleLog();
        var go = Array.prototype.slice.call(document.querySelectorAll('#bl99-box button')).filter(function (x) { return x.textContent === 'Read Log'; })[0];
        if (go) go.click();
        // Scroll the sheet partway, so the bottom bar shows over the middle of the form.
        var sheet = document.querySelector('#x-modal .modal'); if (sheet) sheet.scrollTop = Math.round((sheet.scrollHeight - sheet.clientHeight) * 0.45);
        setTimeout(function () {
          var hs = ['tl-day', 'tl-event', 'tl-round', 'tl-deck', 'tl-opp'].map(function (id) { var e = document.getElementById(id); if (!e) return id + ' none'; var r = e.getBoundingClientRect(); return id + ' h=' + r.height.toFixed(1) + ' top=' + r.top.toFixed(1) + ' left=' + r.left.toFixed(1) + ' w=' + r.width.toFixed(1); });
          FS.writeFile({ path: 'ci/field-sizes.txt', data: hs.join('\n'), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }).catch(function () {});
        }, 800);
      }, 1500);
    }, 8000],
    ['goldfish', function () {
      closeSheet(); openReview(state.activeDeckId); showReviewTab('hand'); setHandMode('gold');
      setTimeout(function () {
        try { goldfishToNextTurn(); } catch (e) { log('goldfish ' + e); }
        setTimeout(function () {
          // Scroll whichever box around Next Turn scrolls, so the button sits mid screen, without moving the page.
          var b = document.getElementById('gf-next'), box = b && b.parentElement, why = [];
          while (box && box !== document.body) { var cs = getComputedStyle(box); if (/(auto|scroll)/.test(cs.overflowY) && box.scrollHeight > box.clientHeight) break; box = box.parentElement; }
          if (b && box && box !== document.body) { box.scrollTop += b.getBoundingClientRect().top - window.innerHeight / 2; why.push('box ' + (box.id || box.className)); }
          else if (b) { window.scrollBy(0, b.getBoundingClientRect().top - window.innerHeight / 2); why.push('page scrolled'); }
          else why.push('no button');
          if (b) why.push('text ' + b.textContent.trim() + ' top ' + b.getBoundingClientRect().top.toFixed(0) + ' doc ' + document.scrollingElement.scrollTop);
          FS.writeFile({ path: 'ci/goldfish-debug.txt', data: why.join('\n'), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }).catch(function () {});
        }, 3500);
      }, 1500);
    }, 9000],
    ['goldfish-turn2', function () {
      // Next turn: attach an Energy from the hand to the Active, then play Ultra Ball so its discard picker shows.
      var did = [];
      try {
        gfEndTurn(); did.push('turn ' + gf.turn);
        setTimeout(function () {
          try {
            // For the picture only: bring an Energy and an Ultra Ball from the deck into the hand if the deal has none.
            var fromDeck = function (ok) { if (gf.hand.some(ok)) return; var i = gf.deck.findIndex(ok); if (i >= 0) { gf.hand.push(gf.deck.splice(i, 1)[0]); did.push('moved from deck'); } };
            fromDeck(function (x) { return cardCategory(x.card) === 'energy'; });
            fromDeck(function (x) { return /Ultra Ball/.test(x.card.name); });
            var e = gf.hand.filter(function (x) { return cardCategory(x.card) === 'energy'; })[0];
            if (e && gf.active) { gfAttach(e.uid, gf.active.id); did.push('attached ' + e.card.name); }
            var ub = gf.hand.filter(function (x) { return /Ultra Ball/.test(x.card.name); })[0];
            if (ub) { gfTrainer(ub.uid); did.push('ultra ball'); } else did.push('no ultra ball in hand');
          } catch (err) { did.push('error ' + err); }
          setTimeout(function () {
            var pick = document.querySelector('#screen-review .gf-helper');
            var b = pick || document.getElementById('gf-next');
            if (b) window.scrollBy(0, b.getBoundingClientRect().top - window.innerHeight / 3);
            did.push('picker ' + !!pick);
            FS.writeFile({ path: 'ci/goldfish-turn2.txt', data: did.join('\n'), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }).catch(function () {});
          }, 1500);
        }, 1500);
      } catch (err) { did.push('error ' + err); }
    }, 8000],
    ['turn1-line', function () { window.scrollTo(0, 0); setHandMode('line'); }, 5000],
    ['sparring', function () { location.assign('/opponent/play.html?deck=' + encodeURIComponent(String(state.activeDeckId))); }]
  ];

  // A made up game in the shape TCG Live copies a battle log, using card names from the imported list.
  function battleLog() {
    var names = [];
    LIST.list.split('\n').forEach(function (l) { var m = /^\d+\s+(.+?)\s+[A-Z0-9]{2,4}\s+\d+\s*$/.exec(l.trim()); if (m && names.indexOf(m[1]) < 0) names.push(m[1]); });
    var c = names.concat(names).slice(0, 20), ME = 'PlayerOne', TH = 'RivalTwo';
    var T = function (n, w) { return 'Turn # ' + n + ' - ' + w + "'s Turn"; };
    return ['Setup', ME + ' chose heads for the opening coin flip.', ME + ' won the coin toss.', ME + ' decided to go first.',
      ME + ' drew 7 cards for the opening hand.', '- 7 drawn cards.', '   \u2022 ' + c.slice(0, 7).join(', '),
      TH + ' drew 7 cards for the opening hand.', '- 7 drawn cards.', TH + ' took a mulligan.',
      ME + ' played ' + c[0] + ' to the Active Spot.', TH + ' played Charmander to the Active Spot.', '',
      T(1, ME), ME + ' drew ' + c[7] + '.', ME + ' played ' + c[8] + '.', '- ' + ME + ' drew 2 cards.', '- ' + c[9] + ', ' + c[10], ME + ' ended their turn.', '',
      T(1, TH), TH + ' drew a card.', TH + ' evolved Charmander to Charmeleon in the Active Spot.',
      TH + "'s Charmeleon used Combustion on " + ME + "'s " + c[0] + ' for 40 damage.', ME + "'s " + c[0] + ' was Knocked Out!',
      TH + ' took a Prize card.', 'A card was added to ' + TH + "'s hand.", TH + ' ended their turn.', '',
      T(2, ME), ME + ' drew ' + c[11] + '.', ME + "'s " + c[1] + ' used Attack on ' + TH + "'s Charmeleon for 200 damage.",
      TH + "'s Charmeleon was Knocked Out!", ME + ' took 2 Prize cards.', '- 2 cards were added to ' + ME + "'s hand.", '   \u2022 ' + c[12] + ', ' + c[13],
      TH + "'s Pidgey is now in the Active Spot.", '',
      T(2, TH), TH + ' drew a card.', TH + ' ended their turn.', '',
      T(3, ME), ME + ' drew ' + c[14] + '.', ME + "'s " + c[1] + ' used Attack on ' + TH + "'s Pidgey for 300 damage.",
      TH + "'s Pidgey was Knocked Out!", ME + ' took 4 Prize cards.', '- 4 cards were added to ' + ME + "'s hand.",
      '   \u2022 ' + c[15] + ', ' + c[16] + ', ' + c[17] + ', ' + c[18],
      'Opponent took all of their Prize cards. ' + ME + ' wins.'].join('\n');
  }

  // Sparring: start an easy game and play it, the way tests/sparring.mjs presses buttons, until a card asks
  // for its discard first, which is when Take it back shows. Then that screen is the screenshot.
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function sparToTakeBack() {
    var P = window.RdyPlay, lvl = document.getElementById('m-level'), go = document.getElementById('m-go');
    if (lvl) lvl.value = 'easy';
    if (go) go.click();
    var n = 0, dbg = ['start ' + location.href + ' P=' + !!P + ' go=' + !!go];
    (function step() {
      var app = document.getElementById('app'), h = app ? app.innerHTML : '';
      if (/id="take-back"/.test(h) || n++ > 400) {
        var t = document.getElementById('take-back'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'center' });
        setTimeout(function () { write('ready-' + (LAST + 1) + '-sparring-take-back'); }, 1500);
        return;
      }
      if (/class="result"/.test(h)) { try { P.again(); } catch (e) {} setTimeout(step, 600); return; }
      var did = '';
      try { did = press(P, h) || ''; } catch (e) { did = 'error ' + e; }
      dbg.push(n + ' ' + did);
      if (n % 10 === 1) FS.writeFile({ path: 'ci/spar-debug.txt', data: dbg.join('\n') + '\n---\n' + h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 1500), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }).catch(function () {});
      setTimeout(step, 350);
    })();
  }
  function press(P, h) {
    var m, list;
    if (/RdyPlay\.su\(/.test(h)) {
      // Setup: tap the buttons themselves, as a player would, then start the game in the same step.
      var q = function (sel) { return document.querySelector('#app [onclick^="' + sel + '"]'); };
      var go1 = q('RdyPlay.sgo(');
      if (!go1) { var b1 = q('RdyPlay.su('); if (b1) b1.click(); go1 = q('RdyPlay.sgo('); }
      if (!go1) return 'su no start ' + ((h.match(/RdyPlay\.su\([^)]*\)/g) || []).join(','));
      document.querySelectorAll('#app [onclick^="RdyPlay.sb("]').forEach(function (b) { if (rnd() < 0.6) b.click(); });
      go1 = q('RdyPlay.sgo('); if (go1) go1.click(); return 'sgo';
    }
    if (/RdyPlay\.go\(\)/.test(h)) { P.go(); return; }
    if (/RdyPlay\.tog\(/.test(h)) {
      var none = h.match(/RdyPlay\.do\((\d+)\)">(?:Take|Discard) nothing/), any = h.match(/RdyPlay\.do\((\d+)\)/);
      if (none || any) { P.do(+(none || any)[1]); return 'tog-do'; }
      var chips = []; var rt = /RdyPlay\.tog\(&quot;(.*?)&quot;\)/g; while ((m = rt.exec(h))) chips.push(m[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
      P.tog(JSON.parse('"' + chips[Math.floor(rnd() * chips.length)] + '"')); return 'tog';
    }
    var btn = []; var rd = /RdyPlay\.do\((\d+)\)">([\s\S]*?)<\/button>/g; while ((m = rd.exec(h))) btn.push({ i: +m[1], l: m[2].replace(/<[^>]+>/g, '') });
    if (!btn.length) return 'none';
    // Prefer playing a card from hand (where a discard cost can come up) over ending the turn.
    // Ultra Ball asks for its discard first, which is when Take it back shows, so I play it whenever I can.
    var ub = btn.filter(function (b) { return /Ultra Ball/.test(b.l); });
    if (ub.length) { P.do(ub[0].i); return 'do ' + ub[0].l; }
    var nonEnd = btn.filter(function (b) { return !/End your turn/.test(b.l); });
    var b = nonEnd.length && rnd() < 0.9 ? nonEnd[Math.floor(rnd() * nonEnd.length)] : btn[btn.length - 1];
    P.do(b.i); return 'do ' + b.l;
  }

  // Goldfish: deal going second until the hand has a Basic Pokemon with an attack that needs no Energy, make it
  // Active, start turn 1 and attack. The attack ends the turn, so the button reads Next Turn.
  function goldfishToNextTurn() {
    for (var k = 0; k < 60; k++) {
      gfDeal(false);
      var pick = null, ai = -1;
      gf.hand.forEach(function (x) {
        if (pick || !gfIsBasic(x)) return;
        (x.card.attacks || []).forEach(function (a, i) { if (!pick && (!a.cost || !a.cost.length)) { pick = x; ai = i; } });
      });
      if (pick) {
        gfPlayBasic(pick.uid, 'active');
        setTimeout(function () { gfEndTurn(); setTimeout(function () { gfAttack(ai); log('goldfish attack ' + ai); }, 900); }, 700);
        return;
      }
    }
    log('goldfish: no free attack found');
  }
  // A lesson, played through by tapping as a player would: the first choice left, then Check, then Next,
  // until the score screen (no choice, Check or Next left).
  function playLesson(tag) {
    var n = 0, did = [];
    (function step() {
      var scr = document.getElementById('screen-learn') || document;
      var q = function (sel) { return Array.prototype.slice.call(scr.querySelectorAll(sel)).filter(function (b) { return !b.disabled; }); };
      var next = q('[onclick="ln101Next()"]')[0], check = q('[onclick="ln101Check()"]')[0], taps = q('[onclick^="ln101Tap"]');
      var on = taps.filter(function (b) { return b.getAttribute('aria-pressed') === 'true' || /\bon\b/.test(b.className); });
      if (next) { next.click(); did.push('next'); }
      else if (check && (on.length || !taps.length || n % 6 === 5)) { check.click(); did.push('check'); }
      else if (taps.length) { var t = taps.filter(function (b) { return on.indexOf(b) < 0; })[0] || taps[0]; t.click(); did.push('tap'); }
      else { did.push('end'); FS.writeFile({ path: 'ci/lesson-' + tag + '.txt', data: did.join(' '), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }).catch(function () {}); window.scrollTo(0, 0); return; }
      if (n++ < 300) setTimeout(step, 350);
      else FS.writeFile({ path: 'ci/lesson-' + tag + '.txt', data: 'gave up: ' + did.join(' '), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }).catch(function () {});
    })();
  }
  function log(m) { console.log('[shots] ' + m); }
  function write(name) { return FS.writeFile({ path: 'ci/' + name, data: String(Date.now()), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }); }
  function waitDone(n, tries) {
    return FS.stat({ path: 'ci/done-' + n, directory: 'DOCUMENTS' }).then(function () {}, function () {
      if (tries <= 0) return;
      return new Promise(function (ok) { setTimeout(ok, 500); }).then(function () { return waitDone(n, tries - 1); });
    });
  }
  function run(i) {
    if (i >= steps.length) return;
    var s = steps[i];
    sessionStorage.setItem('rd_ci_step', String(i));
    if (i === LAST) { s[1](); return; }
    try { s[1](); log('step ' + i + ' ' + s[0]); } catch (e) { log('step ' + i + ' ' + s[0] + ' failed: ' + e); }
    setTimeout(function () {
      write('ready-' + i + '-' + s[0]).then(function () { return waitDone(i, 120); }).then(function () { run(i + 1); }, function (e) { log('write failed ' + e); });
    }, s[2] || 5000);
  }
  window.addEventListener('load', function () { setTimeout(function () { run(0); }, 6000); });
})();
