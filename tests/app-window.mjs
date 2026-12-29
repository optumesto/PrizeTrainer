// The whole app in a window with card data from the same card APIs a player's device reads, at a gentle pace. The weekly
// jobs that grade lists use it: tests/rogue-grades.mjs and tests/field-types.mjs.
//   openApp(upstream): upstream is a local stand-in for the card APIs (a function of a url that answers a Response).
// Needs jsdom, as grade-check.mjs does.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readAppHtml } from '../app-file.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { JSDOM, VirtualConsole } = createRequire(path.join(HERE, 'package.json'))('jsdom');

export async function openApp(upstream) {
  const saved = new Map();
  let line = Promise.resolve(), asked = 0;
  /** One card API answer, asked once a run: pokemontcg.io allows about 30 requests a minute without a key. */
  function cardFetch(url) {
    if (!saved.has(url)) saved.set(url, (line = line.then(async () => {
      if (upstream) { const r = await upstream(url); return { s: r.status, b: await r.text() }; }
      for (let i = 0; i < 3; i++) {
        await new Promise(r => setTimeout(r, /pokemontcg/.test(url) ? 2100 : 150));
        asked++;
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
          if (r.status !== 429 && r.status < 500) return { s: r.status, b: await r.text() };
        } catch (_) {}
        await new Promise(r => setTimeout(r, 8000 * (i + 1)));
      }
      return { s: 503, b: '' };
    })));
    return saved.get(url);
  }
  const dom = new JSDOM(readAppHtml(), {
    url: 'https://rdydeck.com/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      w.fetch = async input => {
        const url = typeof input === 'string' ? input : input.url;
        if (!/^https:\/\/(api\.pokemontcg\.io|api\.tcgdex\.net)\//.test(url)) return new Response('', { status: 404 });
        const r = await cardFetch(url);
        return new Response(r.b, { status: r.s, headers: { 'content-type': 'application/json' } });
      };
      w.Response = Response; w.Request = Request; w.Headers = Headers;
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      w.AbortSignal.timeout = () => new AbortController().signal;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.IntersectionObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.HTMLCanvasElement.prototype.getContext = () => null;
      Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true });
      try { delete w.indexedDB; } catch (_) {}
    },
  });
  await new Promise(r => setTimeout(r, 2500));
  return { w: dom.window, asked: () => asked };
}
