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

/** Japanese and Chinese covers set the headline top to bottom; every other language sets it across. */
const isVertical = (lang) => /^(ja|zh)(-|$)/i.test(lang || '');

function art(role, { w, h, hero: kind, rnd, hasText, lang }) {
  let inner = '';
  if (role === 'front' && isVertical(lang)) {
    inner += `<circle cx="${w * 0.3}" cy="${h * 0.22}" r="${w * 0.1}" fill="${VERM}"/>`;
    inner += draw(fitTo(hero(kind, rnd), { cx: w * 0.4, cy: h * 0.69, w: w * 0.62, h: h * 0.44 }), ink);
    inner += `<path d="M${w * 0.1} ${h * 0.94}L${w * 0.7} ${h * 0.94}" stroke="${SUMI}" stroke-width=".5" stroke-linecap="round"/>`;
  } else if (role === 'front') {
    inner += `<circle cx="${w * 0.68}" cy="${h * 0.5}" r="${w * 0.14}" fill="${VERM}"/>`;
    inner += draw(fitTo(hero(kind, rnd), { cx: w * 0.46, cy: h * 0.69, w: w * 0.62, h: h * 0.42 }), ink);
    inner += `<path d="M${w * 0.1} ${h * 0.94}L${w * 0.9} ${h * 0.94}" stroke="${SUMI}" stroke-width=".5" stroke-linecap="round"/>`;
  } else if (role === 'back') {
    inner += `<path d="M${w / 2 - 9} ${h * 0.7}L${w / 2 + 9} ${h * 0.7}" stroke="${SUMI}" stroke-width=".4" stroke-linecap="round"/>`;
    inner += seal(w / 2 - 3.5, h * 0.56, 7);
  } else if (!hasText) {
    inner += enso(w / 2, h * 0.42, w * 0.25, rnd);
    inner += `<circle cx="${w * 0.74}" cy="${h * 0.7}" r="2.6" fill="${VERM}"/>`;
  } else {
    inner += `<circle cx="${w - 8}" cy="${h - 8}" r="1.5" fill="${VERM}"/>`;
  }
  return svg(w, h, inner);
}

const S = '.theme-washi';
const css = `
${S}{color:${SUMI};font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",Georgia,serif}
${S}.role-front .txt{overflow:hidden}
${S}.role-front .in{position:absolute;top:11mm;left:11mm;right:11mm;width:auto;margin:0;text-align:start}
${S}.role-front .in:lang(ja),${S}.role-front .in:lang(zh){left:auto;top:8mm;right:10mm;max-height:60%;writing-mode:vertical-rl}
${S} .headline{font-weight:500;font-size:2.4em;line-height:1.25;letter-spacing:.04em;font-feature-settings:"palt";text-wrap:balance}
${S} .headline:lang(ja),${S} .headline:lang(zh){font-size:2.05em;line-height:1.35;letter-spacing:.1em;text-wrap:wrap}
${S} .subhead{margin-top:.8em;font-size:1.05em;line-height:1.7;letter-spacing:.06em;color:#4b4b4f;font-weight:400;text-wrap:balance}
${S} .subhead:lang(ja),${S} .subhead:lang(zh){margin-top:0;margin-inline-end:1.4em;line-height:1.9;letter-spacing:.2em;text-wrap:wrap}
${S}.role-back .txt{top:auto;height:26%;padding:0 9mm 6mm}
${S}.role-back .in{margin:auto 0 0;text-align:center}
${S} .credit{font-size:.82em;line-height:1.8;letter-spacing:.1em;color:#4b4b4f;text-wrap:balance}
${S}.role-inside-1 .txt,${S}.role-inside-2 .txt{top:15%;bottom:7%;padding:0 11mm}
${S}.role-inside-1 .in,${S}.role-inside-2 .in{margin:0 0 auto}
${S} .msg{font-size:1.02em;line-height:1.9;letter-spacing:.02em;font-weight:400;text-align:start;padding-inline-start:4.5mm;border-inline-start:.25mm solid ${SUMI};overflow-wrap:break-word;text-wrap:pretty}
${S} .in:lang(ja),${S} .in:lang(zh){height:100%}
${S} .msg:lang(ja),${S} .msg:lang(zh){writing-mode:vertical-rl;height:100%;padding:0;border:0;line-break:strict;line-height:2.1;letter-spacing:.06em;font-size:1.08em;margin-inline:auto 0}
${S} .msg:lang(ja) p+p,${S} .msg:lang(zh) p+p,${S} .msg:lang(ja) h2+p,${S} .msg:lang(zh) h2+p{margin-top:0;margin-block-start:.9em}
${S} .msg:lang(ja) p,${S} .msg:lang(zh) p{text-wrap:balance}
${S} .msg:lang(ja) h2,${S} .msg:lang(zh) h2{margin-bottom:0;letter-spacing:.2em}
${S} .msg:lang(ja) h2::before,${S} .msg:lang(zh) h2::before{margin-inline-end:.9em}
${S} .msg:lang(ja) .sign,${S} .msg:lang(zh) .sign{margin-top:0;margin-block-start:1.4em}
${S}:lang(ar) *,${S}:lang(fa) *,${S}:lang(ur) *{letter-spacing:0}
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
