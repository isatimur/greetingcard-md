// Render a card to one self-contained, print-ready HTML file.
// The page size is the sheet (@page), every panel is placed in millimetres, and a
// small inline script shrinks any text that does not fit its panel
// (data-fit="ok" on <html> when everything fits).

import { esc, langDir } from './text.mjs';
import { renderMarkdown, splitPages } from './markdown.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { layout, foldGuide, INSET, MARK_FROM, MARK_LEN, DEFAULT_FOLD } from './layout.mjs';
import { OCCASIONS, DEFAULT_OCCASION, heroFor } from './occasions.mjs';
import { hash, rng } from './art.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9d9d3;min-height:100vh;display:flex;flex-direction:column;align-items:center;gap:36px;padding:32px 16px 56px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d1f22}
.guide{max-width:46rem;background:#fff;border-radius:10px;padding:18px 22px;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.guide h2{font-size:1.05rem;margin-bottom:8px}
.guide ol{padding-inline-start:1.3em}
.guide li+li{margin-top:4px}
.sheetwrap{display:flex;flex-direction:column;align-items:center;gap:10px;max-width:100%}
.cap{font-size:.85rem;color:#4b4f55}
.sheet{position:relative;flex:none;width:var(--sw);height:var(--sh);background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 18px 44px rgba(0,0,0,.16)}
.panel{position:absolute;left:var(--x);top:var(--y);width:var(--pw);height:var(--ph)}
.panel[data-rot="180"]{transform:rotate(180deg)}
.plate{position:absolute;inset:${INSET}mm;overflow:hidden;font-size:calc(var(--k) * var(--scale,1) * var(--base))}
.art{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.txt{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;overflow:hidden;overflow-wrap:anywhere}
.in{margin:auto 0;width:100%}
.mark{position:absolute;background:#8d8f93}
.msg p+p,.msg p+ul,.msg ul+p,.msg p+blockquote,.msg blockquote+p,.msg h2+p{margin-top:.7em}
.msg ul{list-style:none}
.msg li{position:relative;padding-inline-start:1.2em}
.msg li+li{margin-top:.2em}
.pvrow{display:flex;gap:28px;align-items:flex-start;zoom:.5}
.pvrow .panel{position:relative;left:auto;top:auto;flex:none}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px;background:#fff;border-radius:12px;padding:22px}
.preview figcaption{font:600 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
.previews{display:flex;flex-wrap:wrap;gap:26px;justify-content:center}
@media print{
  html,body{width:var(--sw)}
  body{background:none;padding:0;display:block;min-height:0}
  .guide,.cap{display:none}
  .sheetwrap{display:block;break-after:page}
  .sheetwrap:last-of-type{break-after:auto}
  .sheet{box-shadow:none}
}`;

// Shrink the text of any panel that overflows, in small steps. Runs again after
// web fonts load and before printing. data-fit and data-min-scale feed the checks.
const FIT_SCRIPT = `(function(){function fit(){var bad=0,min=1;document.querySelectorAll('.plate').forEach(function(p){var t=p.querySelector('.txt');if(!t)return;function over(){var a=t.getBoundingClientRect(),b=t.firstElementChild.getBoundingClientRect();return t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1||b.left<a.left-1||b.right>a.right+1||b.top<a.top-1||b.bottom>a.bottom+1}var s=1;p.style.setProperty('--scale','1');while(over()&&s>0.5){s=Math.round((s-0.03)*100)/100;p.style.setProperty('--scale',String(s));}p.setAttribute('data-scale',String(s));if(s<min)min=s;if(over())bad++;});document.documentElement.setAttribute('data-min-scale',String(min));document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Resolve a card and the options into everything the panels need. */
function context(card, opts = {}) {
  const data = card.data || {};
  const fold = opts.fold || data.fold || DEFAULT_FOLD;
  const paper = opts.paper || data.paper || DEFAULT_PAPER;
  if (!PAPERS[paper]) throw new Error(`unknown paper "${paper}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  const lang = data.lang || 'en';
  const rtl = langDir(lang) === 'rtl';
  const occasion = OCCASIONS[data.occasion] ? data.occasion : DEFAULT_OCCASION;
  const pages = splitPages(card.body);
  const msg = (md) => (md ? `<div class="msg">${renderMarkdown(md)}</div>` : '');
  return {
    data,
    lang,
    rtl,
    occasion,
    occasionLabel: OCCASIONS[occasion].label,
    hero: heroFor(occasion, data.art),
    fold,
    paper,
    L: layout(fold, paper, rtl),
    seed: hash(`${data.headline}|${occasion}`),
    inside1: pages.length === 2 ? msg(pages[0]) : '',
    inside2: msg(pages.length === 2 ? pages[1] : pages[0]),
  };
}

function textFor(role, ctx) {
  const { data } = ctx;
  switch (role) {
    case 'front':
      return `<h1 class="headline" dir="auto">${esc(data.headline)}</h1>${data.subhead ? `<p class="subhead" dir="auto">${esc(data.subhead)}</p>` : ''}`;
    case 'back':
      return data.back ? `<p class="credit" dir="auto">${esc(data.back)}</p>` : '';
    case 'inside-1':
      return ctx.inside1;
    default:
      return ctx.inside2;
  }
}

/** One panel. Every user string is escaped here or in renderMarkdown. */
function panel(p, ctx, theme, { flow = false } = {}) {
  const { L, fold } = ctx;
  const k = (L.plateW / (fold === 'half' ? 120 : 88)).toFixed(4);
  const art = theme.art(p.role, {
    w: L.plateW,
    h: L.plateH,
    role: p.role,
    hero: ctx.hero,
    occasion: ctx.occasion,
    rtl: ctx.rtl,
    lang: ctx.lang,
    fold,
    hasText: p.role === 'front' || p.role === 'inside-2' || Boolean(p.role === 'back' ? ctx.data.back : ctx.inside1),
    rnd: rng(ctx.seed ^ hash(p.role)),
  });
  const pos = flow ? '' : `--x:${p.x}mm;--y:${p.y}mm;`;
  const occ = p.role === 'front' ? ` data-occ="${esc(ctx.occasionLabel)}"` : '';
  return `<div class="panel" data-role="${p.role}" data-rot="${flow ? 0 : p.rot}" style="${pos}--pw:${L.panelW}mm;--ph:${L.panelH}mm">
<div class="plate theme-${theme.id} role-${p.role} fold-${fold}" style="--k:${k}">${art}<div class="txt"><div class="in"${occ}>${textFor(p.role, ctx)}</div></div></div>
</div>`;
}

function marks(sheet, L) {
  const t = 0.25;
  const out = [];
  for (const m of sheet.marks) {
    const spots =
      m.axis === 'x'
        ? [
            [m.at - t / 2, MARK_FROM, t, MARK_LEN],
            [m.at - t / 2, L.sheetH - MARK_FROM - MARK_LEN, t, MARK_LEN],
          ]
        : [
            [MARK_FROM, m.at - t / 2, MARK_LEN, t],
            [L.sheetW - MARK_FROM - MARK_LEN, m.at - t / 2, MARK_LEN, t],
          ];
    for (const [x, y, w, h] of spots) {
      out.push(`<i class="mark" data-axis="${m.axis}" data-at="${m.at}" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm"></i>`);
    }
  }
  return out.join('');
}

function sheets(ctx, theme, withMarks) {
  const { L } = ctx;
  return L.sheets
    .map(
      (s) => `<div class="sheetwrap"><p class="cap">${esc(s.title)}${L.sheets.length > 1 ? ` (page ${L.sheets.indexOf(s) + 1} of ${L.sheets.length})` : ''}</p>
<section class="sheet" data-sheet="${s.id}" style="--sw:${L.sheetW}mm;--sh:${L.sheetH}mm">
${s.panels.map((p) => panel(p, ctx, theme)).join('\n')}
${withMarks ? marks(s, L) : ''}
</section></div>`,
    )
    .join('\n');
}

function page({ ctx, themes, body, webfonts }) {
  const { L, lang, data } = ctx;
  const base = ctx.fold === 'half' ? '12pt' : '11pt';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending" data-fold="${ctx.fold}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(data.headline)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${L.sheetW}mm ${L.sheetH}mm;margin:0}
:root{--sw:${L.sheetW}mm;--sh:${L.sheetH}mm;--base:${base}}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Render one print-ready card. Options override the card's own settings. */
export function renderCard(card, { theme, paper, fold, marks: withMarks = true, webfonts = true } = {}) {
  const t = pickTheme(theme || card.data?.theme || DEFAULT_THEME);
  const ctx = context(card, { paper, fold });
  const guide = `<aside class="guide" lang="en" dir="ltr"><h2>How to print and fold: ${ctx.fold}-fold card on ${esc(PAPERS[ctx.paper].label)}</h2><ol>${foldGuide(ctx.fold, ctx.rtl)
    .map((s) => `<li>${esc(s)}</li>`)
    .join('')}</ol></aside>`;
  return page({ ctx, themes: [t], body: `${guide}\n${sheets(ctx, t, withMarks)}`, webfonts });
}

/** Render the cover and the message page in several themes side by side, for picking one. */
export function renderPreview(card, { themes = THEME_IDS, paper, fold, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  const ctx = context(card, { paper, fold });
  const roles = ['front', 'inside-2'];
  const body = `<div class="previews">${list
    .map((t) => {
      const panels = roles.map((r) => panel(ctx.L.sheets.flatMap((s) => s.panels).find((p) => p.role === r), ctx, t, { flow: true })).join('\n');
      return `<figure class="preview"><div class="pvrow">${panels}</div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
    })
    .join('\n')}</div>`;
  return page({ ctx, themes: list, body, webfonts });
}
