// Screenshot run for the cloud Simulator only. copy-web.mjs adds this file to index.html when
// CI_SHOTS=1 (the iOS build workflow); the app that ships never has it.
// It walks the app through a few screens. After each one it writes Documents/ci/ready-N, waits
// for screens.sh to take the screenshot and answer with Documents/ci/done-N, then goes on.
(function () {
  var C = window.Capacitor;
  if (!C || !C.registerPlugin || window.top !== window) return;
  var FS = C.registerPlugin('Filesystem');
  var LAST = 12;
  // The last step opens another page (copy-web adds this file there too): say it is ready from there.
  if (/opponent\/play\.html$/.test(location.pathname)) {
    if (sessionStorage.getItem('rd_ci_step') === String(LAST)) window.addEventListener('load', function () { setTimeout(function () { write('ready-' + LAST + '-sparring'); }, 5000); });
    return;
  }
  if (location.pathname.replace(/\/index\.html$/, '/') !== '/' || sessionStorage.getItem('rd_ci_ran')) return;
  sessionStorage.setItem('rd_ci_ran', '1');
  var LIST = __DECK_LIST__;
  var steps = [
    ['home', function () {}],
    ['import', function () { openImportModal(); document.getElementById('import-name').value = LIST.name; var ta = document.getElementById('import-list'); ta.value = LIST.list; ta.dispatchEvent(new Event('input')); }],
    ['grade', function () { _v45GradeAfterImport = true; importDeck(); }, 25000],
    ['odds', function () { showReviewTab('odds'); }],
    ['cards', function () { showReviewTab('cards'); }],
    ['prize-trainer', function () { startGameFromReview(); }],
    ['quickest-win', function () { showScreen('home'); openPuzzle(); }, 12000],
    ['meta-stats', function () { showScreen('home'); openMetaStats(); }],
    ['settings', function () { showScreen('home'); openSettings(); }],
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
        var form = document.getElementById('bl99-box'); if (form && form.scrollIntoView) form.scrollIntoView({ block: 'start' });
      }, 1500);
    }, 8000],
    ['goldfish', function () { closeSheet(); openReview(state.activeDeckId); showReviewTab('hand'); setHandMode('gold'); setTimeout(function () { try { gfEndTurn(); } catch (_) {} }, 1500); }, 7000],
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
