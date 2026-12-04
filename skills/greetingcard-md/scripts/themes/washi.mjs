// Minimal Japanese: sumi ink on white paper, a vertical headline, one
// vermilion seal, and a great deal of empty space.

import { hero, fitTo, draw, svg, TAU } from '../lib/art.mjs';

const SUMI = '#1b1b1d';
const VERM = '#d8321f';

// One brush, three strengths: dark, wash, and a single vermilion accent.
function ink(p) {
  switch (p.role) {
    case 'a':
      return `fill="${SUMI}" fill-opacity=".82"`;
    case 'b':
      return `fill="${SUMI}" fill-opacity=".22"`;
    case 'c':
      return `fill="${VERM}"`;
    case 'fine':
      return `fill="none" stroke="#fff" stroke-width=".3" stroke-linecap="round" opacity=".7"`;
    case 'line':
      return `fill="none" stroke="${SUMI}" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round"`;
    default:
      return null;
  }
}

/** A brush circle that is thick where the brush lands and thin where it lifts. */
function enso(cx, cy, r, rnd) {
  const n = 90;
  const a0 = -1.9;
  const sweep = TAU * 0.93;
  const outer = [];
  const inner = [];
  const wob = rnd() * TAU;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + t * sweep;
    const wid = 0.4 + 2.5 * Math.pow(1 - t, 0.7) * (0.8 + 0.2 * Math.sin(t * 9 + wob)) + 0.2;
    const rr = r + Math.sin(t * 5 + wob) * 0.6 + t * 1.4;
    outer.push([cx + Math.cos(a) * (rr + wid / 2), cy + Math.sin(a) * (rr + wid / 2)]);
    inner.push([cx + Math.cos(a) * (rr - wid / 2), cy + Math.sin(a) * (rr - wid / 2)]);
  }
  const pts = [...outer, ...inner.reverse()];
  return `<path d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')}Z" fill="${SUMI}" fill-opacity=".86"/>`;
}

const seal = (x, y, s) =>
  `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${VERM}"/><rect x="${x + s * 0.22}" y="${y + s * 0.22}" width="${s * 0.56}" height="${s * 0.56}" fill="none" stroke="#fff" stroke-width="${s * 0.08}"/>`;

function art(role, { w, h, hero: kind, rnd, hasText }) {
  let inner = '';
  if (role === 'front') {
    inner += `<circle cx="${w * 0.3}" cy="${h * 0.2}" r="${w * 0.085}" fill="${VERM}"/>`;
    inner += draw(fitTo(hero(kind, rnd), { cx: w * 0.36, cy: h * 0.7, w: w * 0.5, h: h * 0.36 }), ink);
    inner += `<path d="M${w * 0.1} ${h * 0.93}L${w * 0.62} ${h * 0.93}" stroke="${SUMI}" stroke-width=".5" stroke-linecap="round"/>`;
  } else if (role === 'back') {
    inner += `<path d="M${w / 2 - 9} ${h * 0.7}L${w / 2 + 9} ${h * 0.7}" stroke="${SUMI}" stroke-width=".4" stroke-linecap="round"/>`;
    inner += seal(w / 2 - 3.5, h * 0.56, 7);
  } else if (!hasText) {
    inner += enso(w / 2, h * 0.42, w * 0.25, rnd);
    inner += `<circle cx="${w * 0.74}" cy="${h * 0.7}" r="2.6" fill="${VERM}"/>`;
  } else {
    inner += `<path d="M8 28L8 78" stroke="${SUMI}" stroke-width=".4" stroke-linecap="round"/>`;
    inner += `<circle cx="${w - 8}" cy="${h - 8}" r="1.5" fill="${VERM}"/>`;
  }
  return svg(w, h, inner);
}

const S = '.theme-washi';
const css = `
${S}{color:${SUMI};font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",Georgia,serif}
${S}.role-front .txt{overflow:hidden}
${S}.role-front .in{position:absolute;top:8mm;right:10mm;width:auto;max-height:56%;margin:0;writing-mode:vertical-rl;text-align:start}
${S}.role-front .in:lang(ar),${S}.role-front .in:lang(he),${S}.role-front .in:lang(fa),${S}.role-front .in:lang(ur){writing-mode:horizontal-tb;max-height:none;width:calc(100% - 20mm);left:10mm}
${S} .headline{font-weight:500;font-size:2.05em;line-height:1.35;letter-spacing:.1em;font-feature-settings:"palt"}
${S} .subhead{font-size:.95em;line-height:1.9;letter-spacing:.2em;margin-inline-end:1.4em;color:#4b4b4f;font-weight:400}
${S}.role-back .txt{top:auto;height:26%;padding:0 9mm 6mm}
${S}.role-back .in{margin:auto 0 0;text-align:center}
${S} .credit{font-size:.82em;line-height:1.8;letter-spacing:.14em;color:#4b4b4f}
${S}.role-inside-1 .txt,${S}.role-inside-2 .txt{top:15%;bottom:7%;padding:0 11mm 0 15mm}
${S}.role-inside-1 .in,${S}.role-inside-2 .in{margin:0 0 auto}
${S} .msg{font-size:1.02em;line-height:1.9;letter-spacing:.03em;font-weight:400;text-align:start}
${S} .msg h2{font-weight:700;font-size:1.12em;letter-spacing:.14em;margin-bottom:.7em}
${S} .msg h2::before{content:"";display:inline-block;width:.46em;height:.46em;background:${VERM};margin-inline-end:.7em;vertical-align:.08em}
${S} .msg blockquote{padding-inline-start:1.2em;border-inline-start:.25mm solid ${SUMI};color:#3b3b3e}
${S} .msg .sign{margin-top:1.2em;text-align:end;font-size:1.08em;letter-spacing:.12em}
${S} .msg hr.orn{border:0;border-top:.2mm solid ${SUMI};width:12mm;margin:1.4em 0}
`;

export default {
  id: 'washi',
  label: 'Minimal Japanese',
  mood: 'sumi ink, vertical type, one red seal, wide silence',
  fonts: ['Shippori+Mincho:wght@400;500;700'],
  css,
  art,
};
