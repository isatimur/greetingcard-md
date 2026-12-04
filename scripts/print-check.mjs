// Prove the print layout. Every example x theme x paper x fold is rendered,
// measured in Chromium, and printed to PDF. A layout passes only when:
//   - the PDF has the right page count and the right sheet size;
//   - every panel sits where the fold says (an independent table below, not the engine's);
//   - the fold marks sit exactly on the panel edges, at the middle of the sheet;
//   - panels in a quarter-fold's top row are turned 180 degrees, all others are upright;
//   - every piece of text lies inside its panel's 10 mm safe area, and reads at 8 pt or more.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderCard } from '../skills/greetingcard-md/scripts/lib/render.mjs';
import { parseCard } from '../skills/greetingcard-md/scripts/lib/markdown.mjs';
import { validate } from '../skills/greetingcard-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/greetingcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

const PAPERS = { a4: [210, 297], letter: [215.9, 279.4] };
const FOLDS = ['half', 'quarter'];
const PX = 96 / 25.4; // CSS pixels per millimetre
const PT = 72 / 25.4; // PDF points per millimetre
const SAFE_MM = 10; // empty paper around every panel's art
const MIN_PT = 8; // smallest readable text
const MIN_SCALE = 0.7; // the fit script may shrink text this far, no further
const TOL = 0.6; // pixels

/** The expected sheets, written from the physical fold, not from the engine. [role, rotation] per cell, rows top to bottom. */
function expected(fold, paper, rtl) {
  const [pw, ph] = PAPERS[paper];
  const flip = (row) => (rtl ? [...row].reverse() : row);
  if (fold === 'half') {
    return {
      pages: 2,
      sheetW: ph,
      sheetH: pw,
      sheets: [
        { rows: [flip([['back', 0], ['front', 0]])] },
        { rows: [flip([['inside-1', 0], ['inside-2', 0]])] },
      ],
    };
  }
  return {
    pages: 1,
    sheetW: pw,
    sheetH: ph,
    sheets: [{ rows: [flip([['inside-2', 180], ['inside-1', 180]]), flip([['back', 0], ['front', 0]])] }],
  };
}

// Runs inside the page. Returns plain numbers in CSS pixels, relative to each sheet.
function measure() {
  const out = { fit: document.documentElement.dataset.fit, minScale: Number(document.documentElement.dataset.minScale), sheets: [] };
  for (const sheet of document.querySelectorAll('.sheet')) {
    const s = sheet.getBoundingClientRect();
    const rel = (r) => ({ x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height });
    const panels = [...sheet.querySelectorAll('.panel')].map((p) => {
      const plate = p.querySelector('.plate');
      const tr = getComputedStyle(p).transform;
      const m = tr === 'none' ? [1, 0, 0, 1] : tr.match(/-?[\d.e-]+/g).map(Number);
      const texts = [...plate.querySelectorAll('.in, .in *')]
        .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
        .map((el) => ({ rect: rel(el.getBoundingClientRect()), pt: (parseFloat(getComputedStyle(el).fontSize) * 72) / 96, tag: el.tagName.toLowerCase() }));
      return {
        role: p.dataset.role,
        rot: Number(p.dataset.rot),
        matrix: m.slice(0, 4),
        rect: rel(p.getBoundingClientRect()),
        plate: rel(plate.getBoundingClientRect()),
        texts,
        scale: Number(plate.dataset.scale),
      };
    });
    const marks = [...sheet.querySelectorAll('.mark')].map((el) => ({ axis: el.dataset.axis, rect: rel(el.getBoundingClientRect()) }));
    out.sheets.push({ rect: { w: s.width, h: s.height }, panels, marks });
  }
  return out;
}

function verify(m, fold, paper, rtl) {
  const exp = expected(fold, paper, rtl);
  const bad = [];
  const near = (a, b, what) => {
    if (Math.abs(a - b) > TOL) bad.push(`${what}: ${a.toFixed(2)} px, expected ${b.toFixed(2)}`);
  };
  if (m.fit !== 'ok') bad.push(`text overflows its panel (fit=${m.fit})`);
  if (!(m.minScale >= MIN_SCALE)) bad.push(`text shrank to ${m.minScale}, below ${MIN_SCALE}`);
  if (m.sheets.length !== exp.sheets.length) bad.push(`${m.sheets.length} sheets, expected ${exp.sheets.length}`);
  const pwPx = (exp.sheetW / 2) * PX;
  const phPx = (fold === 'half' ? exp.sheetH : exp.sheetH / 2) * PX;
  exp.sheets.forEach((es, si) => {
    const sheet = m.sheets[si];
    if (!sheet) return;
    near(sheet.rect.w, exp.sheetW * PX, `sheet ${si + 1} width`);
    near(sheet.rect.h, exp.sheetH * PX, `sheet ${si + 1} height`);
    es.rows.forEach((row, r) =>
      row.forEach(([role, rot], c) => {
        const p = sheet.panels.find((q) => q.role === role);
        const where = `sheet ${si + 1} ${role}`;
        if (!p) return bad.push(`${where}: panel missing`);
        near(p.rect.x, c * pwPx, `${where} left`);
        near(p.rect.y, r * phPx, `${where} top`);
        near(p.rect.w, pwPx, `${where} width`);
        near(p.rect.h, phPx, `${where} height`);
        const up = p.matrix[0] > 0.99 && p.matrix[3] > 0.99;
        const down = p.matrix[0] < -0.99 && p.matrix[3] < -0.99;
        if (rot === 180 ? !down : !up) bad.push(`${where}: should be turned ${rot} degrees, matrix is ${p.matrix.map((n) => Math.round(n)).join(',')}`);
        // Safe area: the plate is the panel minus 10 mm all round.
        near(p.plate.x - p.rect.x, SAFE_MM * PX, `${where} left margin`);
        near(p.plate.y - p.rect.y, SAFE_MM * PX, `${where} top margin`);
        near(p.rect.w - p.plate.w, 2 * SAFE_MM * PX, `${where} horizontal margins`);
        near(p.rect.h - p.plate.h, 2 * SAFE_MM * PX, `${where} vertical margins`);
        for (const t of p.texts) {
          const inside = t.rect.x >= p.plate.x - TOL && t.rect.y >= p.plate.y - TOL && t.rect.x + t.rect.w <= p.plate.x + p.plate.w + TOL && t.rect.y + t.rect.h <= p.plate.y + p.plate.h + TOL;
          if (!inside) bad.push(`${where}: <${t.tag}> sticks out of the safe area`);
          if (t.pt < MIN_PT) bad.push(`${where}: <${t.tag}> is ${t.pt.toFixed(1)} pt, below ${MIN_PT} pt`);
        }
      }),
    );
    // Fold marks: one pair per fold, centred on the panel edge.
    const xs = sheet.marks.filter((k) => k.axis === 'x');
    const ys = sheet.marks.filter((k) => k.axis === 'y');
    if (xs.length !== 2) bad.push(`sheet ${si + 1}: ${xs.length} vertical fold marks, expected 2`);
    for (const k of xs) near(k.rect.x + k.rect.w / 2, pwPx, `sheet ${si + 1} vertical fold mark`);
    const wantY = fold === 'quarter' ? 2 : 0;
    if (ys.length !== wantY) bad.push(`sheet ${si + 1}: ${ys.length} horizontal fold marks, expected ${wantY}`);
    for (const k of ys) near(k.rect.y + k.rect.h / 2, phPx, `sheet ${si + 1} horizontal fold mark`);
    for (const k of sheet.marks) {
      const edge = Math.min(k.rect.x, k.rect.y, sheet.rect.w - k.rect.x - k.rect.w, sheet.rect.h - k.rect.y - k.rect.h);
      if (edge < 6 * PX) bad.push(`sheet ${si + 1}: a fold mark is ${(edge / PX).toFixed(1)} mm from the paper edge; home printers clip there`);
    }
  });
  return { bad, exp };
}

/** The first page's size in millimetres, from the PDF's MediaBox. */
function mediaBox(buf) {
  const m = buf.toString('latin1').match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
  return m ? [Number(m[1]) / PT, Number(m[2]) / PT] : null;
}

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md')).sort();
if (!examples.length) throw new Error('no examples/*.md to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const card = parseCard(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(card);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const rtl = /^(ar|he|fa|ur)/.test(card.data.lang || 'en');
  for (const theme of THEME_IDS) {
    for (const paper of Object.keys(PAPERS)) {
      for (const fold of FOLDS) {
        const name = `${path.basename(file, '.md')}-${theme}-${fold}-${paper}`;
        if (process.env.PRINT_CHECK_ONLY && !name.includes(process.env.PRINT_CHECK_ONLY)) continue;
        const html = path.join(outDir, `${name}.html`);
        writeFileSync(html, renderCard(card, { theme, paper, fold }));
        await openCard(page, html);
        await page.emulateMedia({ media: 'print' });
        const m = await page.evaluate(measure);
        const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
        await page.emulateMedia({ media: 'screen' });
        const { bad, exp } = verify(m, fold, paper, rtl);
        const pages = countPdfPages(pdf);
        if (pages !== exp.pages) bad.push(`PDF has ${pages} page${pages === 1 ? '' : 's'}, expected ${exp.pages}`);
        const box = mediaBox(pdf);
        if (!box) bad.push('PDF page size not found');
        else if (Math.abs(box[0] - exp.sheetW) > 1.5 || Math.abs(box[1] - exp.sheetH) > 1.5) {
          bad.push(`PDF sheet is ${box[0].toFixed(1)} x ${box[1].toFixed(1)} mm, expected ${exp.sheetW} x ${exp.sheetH}`);
        }
        total++;
        if (bad.length) failures++;
        console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}: ${pages} page${pages === 1 ? '' : 's'}, min text scale ${m.minScale}`);
        for (const b of bad) console.log(`       - ${b}`);
      }
    }
  }
}
await browser.close();
console.log(
  failures
    ? `${failures} of ${total} layouts failed`
    : `all ${total} layouts pass: right page count and sheet size, panels and fold marks in place, top row turned 180 degrees, text inside the safe area (PDFs in ${path.relative(root, outDir) || outDir})`,
);
process.exit(failures ? 1 : 0);
