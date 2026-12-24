// Copies the RdyDeck website from the repo root into app/www for the iOS app.
// I keep one codebase: the site files stay where they are, and each iOS build takes a fresh copy.
// Then I add js/capacitor.js (Capacitor's own runtime) and js/native.js (the iOS side, from
// app/native.js) to the <head> of every page, before any other script, so the pages know they are inside the iOS app.
// Nothing in the repo root changes. Run from app/: node copy-web.mjs
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(here, 'www');

// What the app never needs: build and data scripts, notes, tests, the Worker, CI files,
// search engine files and this folder itself.
const SKIP_DIRS = new Set(['.git', '.github', '.well-known', 'app', 'node_modules', 'tests', 'worker']);
const SKIP_FILE = name =>
  /\.(mjs|md|patch|bundle)$/i.test(name) ||
  /^google[0-9a-f]+\.html$/i.test(name) ||
  ['ads.txt', 'robots.txt', 'sitemap.xml', 'llms.txt', 'CNAME', 'LICENSE', '.nojekyll', 'sw.js', 'offline.html'].includes(name);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

let files = 0, pages = 0, bytes = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const from = join(dir, name);
    const rel = relative(root, from);
    const st = statSync(from);
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(name) && dirname(rel) === '.') continue;
      if (SKIP_DIRS.has(name) && name.startsWith('.')) continue;
      walk(from);
      continue;
    }
    if (SKIP_FILE(name)) continue;
    const to = join(out, rel);
    mkdirSync(dirname(to), { recursive: true });
    if (/\.html$/i.test(name)) {
      writeFileSync(to, addNative(readFileSync(from, 'utf8'), rel));
      pages++;
    } else {
      copyFileSync(from, to);
    }
    files++;
    bytes += st.size;
  }
}

const TAG = '<script src="/js/capacitor.js"></script><script src="/js/native.js"></script>';
function addNative(html, rel) {
  const m = /<head[^>]*>/i.exec(html);
  if (!m) throw new Error('No <head> in ' + rel);
  // Right after <meta charset> when it comes first, so the page still reads as UTF-8.
  const after = html.slice(m.index + m[0].length);
  const cs = /^\s*<meta charset[^>]*>/i.exec(after);
  const at = m.index + m[0].length + (cs ? cs[0].length : 0);
  return html.slice(0, at) + '\n' + TAG + html.slice(at);
}

walk(root);
mkdirSync(join(out, 'js'), { recursive: true });
copyFileSync(join(here, 'native.js'), join(out, 'js', 'native.js'));
copyFileSync(join(here, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js'), join(out, 'js', 'capacitor.js'));
if (!existsSync(join(out, 'index.html'))) throw new Error('index.html missing from the copy');

// Cloud Simulator screenshot run only (CI_SHOTS=1): add ci/shots.js to index.html, with the
// newest first place list from top-lists.json to import. The app that ships never has it.
if (process.env.CI_SHOTS === '1') {
  const t = JSON.parse(readFileSync(join(root, 'top-lists.json'), 'utf8'));
  const d = Object.values(t.decks || {}).find(x => x && x.list && x.place === 1);
  const js = readFileSync(join(here, 'ci', 'shots.js'), 'utf8').replace('__DECK_LIST__', JSON.stringify({ name: d.name, list: d.list }));
  writeFileSync(join(out, 'js', 'ci-shots.js'), js);
  for (const name of ['index.html', join('opponent', 'play.html')]) {
    const page = join(out, name);
    writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', '<script src="/js/ci-shots.js"></script>\n</body>'));
  }
  console.log('Added the screenshot run (ci-shots.js) for ' + d.name);
}
console.log(`Copied ${files} files (${pages} pages, ${(bytes / 1048576).toFixed(1)} MB) into app/www`);
