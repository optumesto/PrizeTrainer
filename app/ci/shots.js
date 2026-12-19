// Screenshot run for the cloud Simulator only. copy-web.mjs adds this file to index.html when
// CI_SHOTS=1 (the iOS build workflow); the app that ships never has it.
// It walks the app through a few screens. After each one it writes Documents/ci/ready-N, waits
// for screens.sh to take the screenshot and answer with Documents/ci/done-N, then goes on.
(function () {
  var C = window.Capacitor;
  if (!C || !C.registerPlugin || window.top !== window) return;
  var FS = C.registerPlugin('Filesystem');
  var LAST = 9;
  // The last step opens another page (copy-web adds this file there too): say it is ready from there.
  if (/rulings\.html$/.test(location.pathname)) {
    if (sessionStorage.getItem('rd_ci_step') === String(LAST)) window.addEventListener('load', function () { setTimeout(function () { write('ready-' + LAST + '-rules-page'); }, 5000); });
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
    ['rules-page', function () { location.assign('/rulings.html?src=play'); }]
  ];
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
