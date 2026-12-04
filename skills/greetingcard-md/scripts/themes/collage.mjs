// Hand-cut paper collage: scissor-cut shapes with white edges and soft shadows,
// a taped-on label for the headline, and chunky retro type.

import { hero, place, fitTo, scissors, pathD, svg, TAU } from '../lib/art.mjs';

const COBALT = '#2447c9';
const TANG = '#ff7a1a';
const MINT = '#79d4ae';
const LILAC = '#b9a5f5';
const SUN = '#ffc933';
const LEAF = '#2f9e6f';
const INK = '#1b1a22';

const FILL = { a: TANG, b: COBALT, c: SUN };

/** One cut-paper piece: a soft shadow, then the paper with a white edge. */
function paper(p, fill) {
  const d = pathD(p);
  const xs = p.pts.map((q) => q[0]);
  const ys = p.pts.map((q) => q[1]);
  // Thin pieces (needles, petals) get a fine edge and no shadow, or they turn to mush.
  if (Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < 6) {
    return `<path d="${d}" fill="${fill}" stroke="#fff" stroke-width=".3" stroke-linejoin="round"/>`;
  }
  return `<path d="${d}" transform="translate(.8 1.1)" fill="rgba(28,20,60,.24)"/><path d="${d}" fill="${fill}" stroke="#fff" stroke-width=".9" stroke-linejoin="round"/>`;
}

function cutHero(prims, rnd) {
  let out = '';
  for (const p of scissors(prims, rnd, { keep: 16, wobble: 0.28 })) {
    if (p.role === 'fine') continue;
    if (p.role === 'line') out += `<path d="${pathD(p)}" fill="none" stroke="${LEAF}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (p.role === 'hi') out += `<path d="${pathD(p)}" fill="#fff" fill-opacity=".55"/>`;
    else if (p.closed) out += paper(p, FILL[p.role] || TANG);
  }
  return out;
}

/** A wobbly round blob, cut with scissors. */
function blob(cx, cy, r, rnd, fill, n = 11) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const rr = r * (0.84 + rnd() * 0.3);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return paper({ pts, closed: true }, fill);
}

/** A rotated, slightly skewed rectangle of paper. */
function strip(cx, cy, w, h, rot, rnd, fill) {
  const j = () => (rnd() - 0.5) * 1.4;
  const pts = place([{ pts: [[-w / 2 + j(), -h / 2 + j()], [w / 2 + j(), -h / 2 + j()], [w / 2 + j(), h / 2 + j()], [-w / 2 + j(), h / 2 + j()]], closed: true, role: 'a' }], { x: cx, y: cy, rot })[0].pts;
  return paper({ pts, closed: true }, fill);
}

function art(role, { w, h, hero: kind, rnd, hasText }) {
  let inner = '';
  if (role === 'front') {
    inner += blob(w * 0.18, h * 0.1, w * 0.46, rnd, COBALT, 12);
    inner += strip(w * 0.84, h * 0.2, w * 0.5, h * 0.12, -0.28, rnd, LILAC);
    inner += blob(w * 0.74, h * 1.02, w * 0.62, rnd, MINT, 13);
    inner += blob(w * 0.9, h * 0.5, w * 0.09, rnd, SUN, 8);
    inner += blob(w * 0.08, h * 0.56, w * 0.06, rnd, TANG, 8);
    inner += cutHero(fitTo(hero(kind, rnd), { cx: w * 0.5, cy: h * 0.31, w: w * 0.62, h: h * 0.4 }), rnd);
  } else if (role === 'back') {
    inner += blob(w * 0.5, h * 0.4, w * 0.34, rnd, LILAC, 12);
    inner += blob(w * 0.3, h * 0.28, w * 0.1, rnd, SUN, 8);
    inner += cutHero(fitTo(hero(kind, rnd), { cx: w * 0.5, cy: h * 0.4, w: w * 0.44, h: h * 0.26 }), rnd);
    inner += strip(w * 0.5, h * 0.94, w * 0.6, 2.4, 0.01, rnd, COBALT);
  } else if (!hasText) {
    inner += blob(w * 0.5, h * 0.4, w * 0.42, rnd, MINT, 13);
    inner += strip(w * 0.3, h * 0.72, w * 0.7, h * 0.1, 0.35, rnd, COBALT);
    inner += blob(w * 0.82, h * 0.18, w * 0.13, rnd, SUN, 9);
    inner += blob(w * 0.16, h * 0.14, w * 0.1, rnd, TANG, 8);
    inner += cutHero(fitTo(hero(kind, rnd), { cx: w * 0.5, cy: h * 0.4, w: w * 0.6, h: h * 0.36 }), rnd);
  } else {
    inner += blob(0, 0, 21, rnd, COBALT, 10);
    inner += blob(w * 0.2, 4, 7, rnd, SUN, 8);
    inner += strip(w * 0.9, 6, 36, 7, 0.5, rnd, LILAC);
    inner += blob(w, h, 24, rnd, MINT, 10);
    inner += blob(w * 0.8, h - 3, 7, rnd, TANG, 8);
    inner += strip(7, h - 6, 26, 6, -0.45, rnd, SUN);
  }
  return svg(w, h, inner);
}

const S = '.theme-collage';
const css = `
${S}{color:${INK};font-family:Figtree,"Avenir Next","Helvetica Neue",Arial,sans-serif}
${S}.role-front .txt{top:56%;padding:0 6mm 9mm}
${S}.role-front .in{margin:auto 0;text-align:center}
${S}.role-front .in:lang(en)::before{content:attr(data-occ);display:inline-block;font-weight:800;font-size:.72em;letter-spacing:.16em;text-transform:uppercase;background:${TANG};color:#fff;padding:.3em .8em;transform:rotate(-2deg);box-shadow:.5mm .7mm 0 rgba(28,20,60,.22);margin-bottom:1.1em}
${S} .headline{display:inline-block;font-family:Caprasimo,"Cooper Black","Arial Rounded MT Bold",Georgia,serif;font-weight:400;font-size:2.35em;line-height:1.05;background:#fff;color:${INK};padding:.32em .5em .38em;transform:rotate(-1.6deg);box-shadow:.7mm .9mm 0 rgba(28,20,60,.24);text-wrap:balance}
${S} .subhead{display:block;margin:1em auto 0;width:fit-content;max-width:100%;font-weight:700;font-size:.98em;line-height:1.3;text-wrap:balance;background:${SUN};padding:.3em .8em;transform:rotate(1.2deg);box-shadow:.5mm .7mm 0 rgba(28,20,60,.2)}
${S}.role-back .txt{top:auto;height:24%;padding:0 10mm 8mm}
${S}.role-back .in{margin:auto 0 0;text-align:center}
${S} .credit{font-weight:700;font-size:.95em;line-height:1.35;text-wrap:balance}
${S}.role-inside-1 .txt,${S}.role-inside-2 .txt{top:11%;bottom:12%;padding:0 12mm}
${S}.role-inside-1 .in,${S}.role-inside-2 .in{margin:auto 0}
${S} .msg{font-size:1.04em;line-height:1.5;font-weight:500}
${S} .msg h2{font-family:Caprasimo,"Cooper Black",Georgia,serif;font-weight:400;font-size:1.6em;line-height:1.1;color:${COBALT};margin-bottom:.45em}
${S} .msg strong{font-weight:800;background:linear-gradient(transparent 58%,${SUN} 58%)}
${S} .msg blockquote{font-weight:700;padding:.45em .9em;background:#efeaff;border-inline-start:1.2mm solid ${LILAC}}
${S} .msg .sign{margin-top:1.1em;font-family:Caprasimo,"Cooper Black",Georgia,serif;font-size:1.4em;line-height:1.15;color:${TANG}}
${S} .msg hr.orn{border:0;height:3mm;width:22mm;margin:1.1em auto;background:radial-gradient(circle,${COBALT} 0 1.1mm,transparent 1.2mm) 0 0/7.3mm 3mm repeat-x}
`;

export default {
  id: 'collage',
  label: 'Hand-cut paper collage',
  mood: 'scissor-cut shapes, white edges, taped-on labels',
  fonts: ['Caprasimo', 'Figtree:wght@500;700;800'],
  css,
  art,
};
