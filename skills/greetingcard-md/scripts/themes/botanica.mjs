// Letterpress botanical: two inks (bottle green and rose), engraved line
// work with fine hatching, a double rule, and old-style Fell type.

import { hero, place, fitTo, leaf, sprig, star, draw, svg } from '../lib/art.mjs';

const INK = '#1f4a3a';
const ROSE = '#b8475f';
const WASH = '#f8e9eb';

function style(p) {
  switch (p.role) {
    case 'a':
      return `fill="url(#bt-hatch)" stroke="${INK}" stroke-width=".3" stroke-linejoin="round"`;
    case 'b':
      return `fill="none" stroke="${INK}" stroke-width=".3" stroke-linejoin="round"`;
    case 'c':
      return `fill="${ROSE}" stroke="none"`;
    case 'fine':
      return `fill="none" stroke="${INK}" stroke-width=".16" stroke-linecap="round"`;
    case 'line':
      return `fill="none" stroke="${INK}" stroke-width=".5" stroke-linecap="round" stroke-linejoin="round"`;
    default:
      return null;
  }
}

const DEFS = `<defs><pattern id="bt-hatch" width="1.1" height="1.1" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="1.1" stroke="${INK}" stroke-width=".14"/></pattern></defs>`;

function frame(w, h) {
  const rect = (i, sw, c = INK) => `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
  const pairs = [];
  for (const [cx, cy, a] of [[3.6, 3.6, Math.PI / 4], [w - 3.6, 3.6, (3 * Math.PI) / 4], [w - 3.6, h - 3.6, (-3 * Math.PI) / 4], [3.6, h - 3.6, -Math.PI / 4]]) {
    for (const d of [-0.5, 0.5]) pairs.push(...place(leaf(8, 2.2, 'b', false), { x: cx, y: cy, rot: a + d }));
  }
  const dots = [[3.6, 3.6], [w - 3.6, 3.6], [w - 3.6, h - 3.6], [3.6, h - 3.6]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="${ROSE}"/>`)
    .join('');
  return rect(0.5, 0.55) + rect(2.2, 0.2) + draw(pairs, style) + dots;
}

function art(role, { w, h, hero: kind, rnd, hasText }) {
  let inner = frame(w, h);
  const garland = (len, y, spread = 0.2) =>
    [-1, 1].flatMap((sx) =>
      place(sprig({ len, leafLen: len * 0.17, leafWid: len * 0.055, pairs: 6, bend: 6 * sx, roles: ['a', 'b'] }), {
        x: w / 2 + sx * w * 0.38,
        y,
        rot: -sx * spread,
      }),
    );
  if (role === 'front') {
    // A rose-washed medallion with a ringed edge holds the hero, so the cover reads as finished.
    const cx = w / 2;
    const cy = h * 0.29;
    const R = w * 0.31;
    const beads = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return `<circle cx="${(cx + Math.cos(a) * (R + 2.6)).toFixed(2)}" cy="${(cy + Math.sin(a) * (R + 2.6)).toFixed(2)}" r=".6" fill="${ROSE}"/>`;
    }).join('');
    inner += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${WASH}" stroke="${INK}" stroke-width=".5"/><circle cx="${cx}" cy="${cy}" r="${R - 2}" fill="none" stroke="${INK}" stroke-width=".18"/>${beads}`;
    inner += draw(garland(h * 0.3, h * 0.5), style);
    inner += draw(fitTo(hero(kind, rnd), { cx, cy, w: R * 1.4, h: R * 1.62 }), style);
    const spark = [[0.2, 0.1, 3.4], [0.8, 0.12, 2.6], [0.17, 0.46, 2.4], [0.83, 0.44, 3.2]].flatMap(([fx, fy, s]) => place([star(4, s, s * 0.28, 'c')], { x: w * fx, y: h * fy }));
    inner += draw(spark, style);
  } else if (role === 'back') {
    inner += draw(place(sprig({ len: h * 0.34, leafLen: 10, leafWid: 3.4, pairs: 6, bend: 5, roles: ['a', 'b'] }), { x: w / 2, y: h * 0.56 }), style);
  } else if (!hasText) {
    // inside-1 with no text: a fan of sprigs rising from the bottom edge
    const base = (len, dx, rot, bend) => place(sprig({ len, leafLen: len * 0.24, leafWid: len * 0.08, pairs: 8, bend, roles: ['a', 'b'] }), { x: w / 2 + dx, y: h - 12, rot });
    inner += draw([...base(h * 0.6, 0, 0, 9), ...base(h * 0.42, -12, -0.36, -6), ...base(h * 0.36, 12, 0.4, 6)], style);
  } else {
    const sp = place(sprig({ len: 16, leafLen: 5.4, leafWid: 1.9, pairs: 3, bend: 2, roles: ['a', 'b'] }), { x: w / 2, y: Math.min(22, h * 0.13) });
    inner += draw(sp, style);
    inner += draw(place(sprig({ len: 11, leafLen: 4, leafWid: 1.4, pairs: 3, bend: 2, roles: ['a', 'b'] }), { x: w / 2, y: h - 7, rot: Math.PI }), style);
  }
  return svg(w, h, inner, DEFS);
}

const S = '.theme-botanica';
const css = `
${S}{color:${INK};font-family:"IM Fell English","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-variant-ligatures:common-ligatures;text-shadow:0 0 .2px currentColor}
${S} .txt{padding:9mm 7mm}
${S}.role-front .txt{top:55%;padding-top:0}
${S}.role-front .in{margin:auto 0 4mm;text-align:center}
${S}.role-front .in:lang(en)::before{content:attr(data-occ);display:block;font-family:"IM Fell English SC","IM Fell English",Georgia,serif;font-size:.82em;letter-spacing:.34em;text-transform:uppercase;color:${ROSE};margin-bottom:.9em;text-shadow:none}
${S} .headline{font-style:italic;font-weight:400;font-size:2.9em;line-height:1.02;letter-spacing:-.005em;text-wrap:balance}
${S} .subhead{margin-top:1em;font-size:1.05em;line-height:1.35;text-wrap:balance}
${S} .subhead::before{content:"";display:block;width:16mm;height:0;border-top:.25mm solid ${ROSE};margin:0 auto .9em}
${S}.role-back .txt{top:66%}
${S}.role-back .in{margin:auto 0 2mm;text-align:center}
${S} .credit{font-style:italic;font-size:.95em;line-height:1.4;text-wrap:balance}
${S}.role-inside-1 .in,${S}.role-inside-2 .in{margin:0 0 auto}
${S}.role-inside-1 .txt,${S}.role-inside-2 .txt{top:17%;padding-top:0}
${S} .msg{font-size:1.05em;line-height:1.52;text-align:left;hyphens:auto}
${S} .msg h2{font-family:"IM Fell English SC","IM Fell English",Georgia,serif;font-weight:400;font-size:1.25em;letter-spacing:.14em;text-transform:uppercase;text-align:center;color:${ROSE};margin-bottom:.6em;text-shadow:none}
${S} .msg blockquote{font-style:italic;padding-inline-start:1em;border-inline-start:.3mm solid ${ROSE}}
${S} .msg strong{font-weight:400;font-family:"IM Fell English SC","IM Fell English",Georgia,serif;letter-spacing:.06em}
${S} .msg .sign{margin-top:1.1em;text-align:end;font-style:italic;font-size:1.3em;color:${ROSE};text-shadow:none}
${S} .msg hr.orn{border:0;height:.9em;width:3.6em;margin:1em auto;background:radial-gradient(circle,${ROSE} 1.2px,transparent 1.5px) center/1.2em .9em repeat-x}
`;

export default {
  id: 'botanica',
  label: 'Letterpress botanical',
  mood: 'engraved leaves, two inks, quiet and warm',
  fonts: ['IM+Fell+English:ital@0;1', 'IM+Fell+English+SC'],
  css,
  art,
};
