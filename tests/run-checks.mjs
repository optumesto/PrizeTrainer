// Runs the checks in tests/ together, several at a time, and says which failed and what they said.
// The grade and Standard checks have their own workflows. The photo import checks need pictures made first
// (.github/workflows/art-index.yml), so they are not run here.
//
// gtg-check grades every Guess the Grade list, which takes over half an hour. Here it grades its first 6 (its own
// --quick); add --full to grade them all, for example before a release that changes the grader.
//
// Usage: node tests/run-checks.mjs [--full] [--shard=1/3] [--jobs=4] [--timeout=600] [name ...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const names = process.argv.slice(2).filter(a => !a.startsWith('--'));
const [part, parts] = arg('shard', '1/1').split('/').map(Number), jobs = +arg('jobs', Math.max(2, os.cpus().length)), limit = +arg('timeout', 600) * 1000;
const QUICK = process.argv.includes('--full') ? {} : { 'gtg-check.mjs': ['--quick'] };
const ELSEWHERE = /^(grade-check|standard-check|photo-.*)\.(mjs|cjs)$/;

const all = fs.readdirSync(HERE).filter(f => /-check\.(mjs|cjs)$/.test(f) && !ELSEWHERE.test(f)).sort();
const queue = (names.length ? all.filter(f => names.some(n => f.startsWith(n))) : all).filter((_, i) => i % parts === part - 1);
if (!queue.length) { console.error('No checks matched.'); process.exit(1); }

const failed = [], total = queue.length;
const one = f => new Promise(done => {
  const t = Date.now(), c = spawn(process.execPath, [path.join('tests', f), ...(QUICK[f] || [])], { cwd: ROOT });
  let out = '', late = false;
  const timer = setTimeout(() => { late = true; c.kill('SIGKILL'); }, limit);
  c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
  c.on('close', code => {
    clearTimeout(timer);
    const ok = code === 0 && !late;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${f}${QUICK[f] ? ' ' + QUICK[f].join(' ') : ''} (${Math.round((Date.now() - t) / 1000)} s)${late ? `, stopped after ${limit / 1000} s` : ''}`);
    if (!ok) failed.push({ f, out });
    done();
  });
});
await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) await one(queue.shift()); }));
for (const { f, out } of failed) console.log(`\n=== ${f} ===\n${out.split('\n').slice(-40).join('\n')}`);
console.log(`\n${total - failed.length} of ${total} checks passed.`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${total - failed.length} of ${total} checks passed.${failed.length ? ' Failed: ' + failed.map(x => x.f).join(', ') : ''}\n`);
if (failed.length) process.exit(1);
