// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html        every example, with its own settings
//   site/examples/theme-<theme>.html    the birthday example in every theme
//   site/shots/<theme>.jpg              the cover of the birthday example in each theme
//   site/shots/<theme>-inside.jpg       its message page
//   site/shots/ex-<example>.jpg         the cover of each example, in its own theme
//   site/shots/sheet-*.jpg              whole sheets: half-fold outside and inside, quarter-fold
//   site/sitemap.xml                    the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCard } from '../skills/greetingcard-md/scripts/lib/render.mjs';
import { parseCard } from '../skills/greetingcard-md/scripts/lib/markdown.mjs';
import { validate } from '../skills/greetingcard-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/greetingcard-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/greetingcard-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const names = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md')).sort().map((f) => path.basename(f, '.md'));
const cards = {};
for (const name of names) {
  cards[name] = parseCard(readFileSync(path.join(root, 'examples', `${name}.md`), 'utf8'));
  const { errors } = validate(cards[name]);
  if (errors.length) throw new Error(`${name}.md: ${errors.join('; ')}`);
}

const pages = [];
for (const name of names) {
  const out = path.join(exDir, `${name}.html`);
  writeFileSync(out, renderCard(cards[name]));
  pages.push({ out, kind: 'example', name });
}
for (const theme of THEME_IDS) {
  const out = path.join(exDir, `theme-${theme}.html`);
  writeFileSync(out, renderCard(cards.birthday, { theme, fold: 'half', paper: 'a4' }));
  pages.push({ out, kind: 'theme', name: theme });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(
  pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`),
);
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 2 });
  const jpg = (el, name, quality = 84) => el.screenshot({ path: path.join(shotDir, name), type: 'jpeg', quality });
  const open = async (p) => {
    await openCard(page, p.out);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${p.out}: the text does not fit its panel`);
  };
  const panel = (role) => page.$(`.panel[data-role="${role}"]`);
  for (const p of pages) {
    await open(p);
    if (p.kind === 'theme') {
      await jpg(await panel('front'), `${p.name}.jpg`);
      await jpg(await panel('inside-2'), `${p.name}-inside.jpg`);
    } else {
      await jpg(await panel('front'), `ex-${p.name}.jpg`);
    }
    if (p.kind === 'example' && p.name === 'thank-you') {
      const [outside, inside] = await page.$$('.sheet');
      await jpg(outside, 'sheet-half-outside.jpg');
      await jpg(inside, 'sheet-half-inside.jpg');
    }
    if (p.kind === 'example' && p.name === 'holiday') await jpg(await page.$('.sheet'), 'sheet-quarter.jpg');
    console.log(`shot ${p.kind} ${p.name}`);
  }
  await browser.close();
}
