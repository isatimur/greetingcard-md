// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/greetingcard-md/scripts/greetingcard-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'greetingcard-md.mjs');
const ENGINE = path.join(root, 'skills', 'greetingcard-md', 'scripts', 'greetingcard-md.mjs');
const example = path.join(root, 'examples', 'birthday.md');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'greetingcard-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, text) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, text);
  return p;
};

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /quarter/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.md', '---\nheadline:\ntheme: neon\nextra: 1\n---\n\n')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  assert.match(bad.stderr, /unknown setting "extra"/);
  const broken = run(['validate', write('broken.md', 'just words')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /must start with a front matter block/);
  assert.match(run(['validate', 'missing.md']).stderr, /no such file/);
  const bom = run(['validate', write('bom.md', String.fromCharCode(0xfeff) + '---\nheadline: T\n---\nB')]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate warns about a long page without failing', () => {
  const long = write('long.md', `---\nheadline: T\nfold: quarter\n---\n${'word '.repeat(150)}`);
  const r = run(['validate', long]);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /warning: inside page 2 has 150 words/);
});

test('render writes the HTML file; flags apply; the fold guide is printed', () => {
  const out = path.join(tmp, 'out', 'card.html');
  const r = run(['render', example, '--theme', 'deco', '--fold', 'quarter', '--paper', 'letter', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme deco, quarter-fold, US Letter portrait, 1 page/);
  assert.match(r.stdout, /Fold the top half back/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /plate theme-deco/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
  const half = run(['render', example, '--out', path.join(tmp, 'half.html')]);
  assert.match(half.stdout, /half-fold, A4 landscape, 2 pages/);
  assert.match(half.stdout, /flip on short edge/);
});

test('render without --out writes next to the input; --no-marks and --no-webfonts apply', () => {
  const card = write('next.md', '---\nheadline: Next to me\n---\nHello.');
  const r = run(['render', card, '--no-marks', '--no-webfonts']);
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(path.join(tmp, 'next.html'), 'utf8');
  assert.doesNotMatch(html, /<i class="mark"/);
  assert.doesNotMatch(html, /fonts\.googleapis/);
});

test('render uses the theme, fold and paper from the front matter', () => {
  const card = write('settings.md', '---\nheadline: Settings\ntheme: collage\nfold: quarter\npaper: letter\n---\nHi.');
  const r = run(['render', card, '--out', path.join(tmp, 'settings.html')]);
  assert.match(r.stdout, /theme collage, quarter-fold, US Letter/);
});

test('render: bad flags exit 2, bad cards exit 1', () => {
  const badTheme = run(['render', example, '--theme', 'neon']);
  assert.equal(badTheme.status, 2);
  assert.match(badTheme.stderr, /--theme needs one of: botanica, riso, washi, deco, collage/);
  assert.equal(run(['render', example, '--fold', 'third']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', write('empty.md', '---\nheadline: T\n---\n')]).status, 1);
  assert.equal(run(['bogus']).status, 2);
});

test('preview writes one figure per theme; --themes narrows the list', () => {
  const out = path.join(tmp, 'previews.html');
  const r = run(['preview', example, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 theme previews \(botanica, riso, washi\)/);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  const two = run(['preview', example, '--themes', 'deco,collage', '--out', out]);
  assert.match(two.stdout, /2 theme previews \(deco, collage\)/);
  assert.equal(run(['preview', example, '--themes', 'deco,neon']).status, 2);
});

test('pdf: a missing file exits 1; no file exits 2', () => {
  assert.equal(run(['pdf', 'nope.html']).status, 1);
  assert.equal(run(['pdf']).status, 2);
});

test('every example renders through the CLI', () => {
  for (const f of fs.readdirSync(path.join(root, 'examples')).filter((x) => x.endsWith('.md'))) {
    const r = run(['render', path.join(root, 'examples', f), '--out', path.join(tmp, `${f}.html`)]);
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
  }
});
