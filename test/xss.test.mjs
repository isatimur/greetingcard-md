// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme, fold and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCard, renderPreview } from '../skills/greetingcard-md/scripts/lib/render.mjs';
import { parseCard } from '../skills/greetingcard-md/scripts/lib/markdown.mjs';
import { THEME_IDS } from '../skills/greetingcard-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/greetingcard-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '- <b onmouseover=alert(1)>list item</b>',
  '**<i onclick=alert(1)>x</i>** *<u>y</u>* _<s>z</s>_',
  '> <a href="javascript:alert(1)">quote</a>',
  '# <h1 onfocus=alert(1) autofocus>',
  '&lt;script&gt; already escaped &amp; stays text',
];

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(page, label) {
  assert.equal((page.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  assert.equal((page.match(/<style\b/gi) || []).length, 1, `${label}: one style block only`);
  // The page's own script and style are ours; look at the markup around them.
  const html = page.replace(/<script>[\s\S]*?<\/script>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b|u|s|a)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
  // The page's own <i class="mark"> and <svg class="art"> are the only i and svg tags.
  for (const [tag] of html.matchAll(/<(i|svg|em)\b[^>]*>/gi)) {
    assert.match(tag, /^<(i class="mark"|svg class="art"|em>)/, `${label}: unexpected ${tag.slice(0, 60)}`);
  }
}

const cardWith = (field, attack) => {
  const data = { headline: 'T', subhead: 'S', back: 'B' };
  let body = 'Body text.';
  if (field === 'body') body = attack;
  else data[field] = attack;
  return { data, body };
};

test('attack strings in every field, theme, fold and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of ['headline', 'subhead', 'back', 'body']) {
      for (const theme of THEME_IDS) {
        for (const fold of ['half', 'quarter']) {
          for (const paper of PAPER_IDS) {
            assertSafe(renderCard(cardWith(field, attack), { theme, fold, paper }), `${field}/${theme}/${fold}/${paper}: ${attack}`);
          }
        }
      }
    }
  }
});

test('attack strings in the first and second inside page are escaped', () => {
  for (const attack of ATTACKS) assertSafe(renderCard({ data: { headline: 'T' }, body: `${attack}\n+++\n${attack}` }), `pages: ${attack}`);
});

test('a card file with hostile front matter renders safely', () => {
  const card = parseCard(`---\nheadline: ${ATTACKS[0]}\nsubhead: ${ATTACKS[2]}\nback: ${ATTACKS[3]}\nlang: en\n---\n${ATTACKS[1]}\n`);
  assert.deepEqual(card.errors, []);
  assertSafe(renderCard(card), 'file');
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderCard({ data: { headline: 'T', lang: 'en" onload="alert(1)' }, body: 'B' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview({ data: { headline: ATTACKS[0], subhead: ATTACKS[2], back: ATTACKS[3] }, body: ATTACKS[1] }), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', '- ', '> ', '# ', '**', '*', '_', '\\', '~ ', '+++', '* * *', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261204;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const card = { data: { headline: text(12), subhead: text(8), back: text(8) }, body: text(60) };
    const theme = THEME_IDS[i % THEME_IDS.length];
    const fold = i % 2 ? 'half' : 'quarter';
    try {
      assertSafe(renderCard(card, { theme, fold }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, card ${JSON.stringify(card)})`;
      throw e;
    }
  }
});
