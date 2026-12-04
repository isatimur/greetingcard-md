// Bold riso pop: flat spot colours that overprint (pink, blue, yellow), halftone
// dots, a misregistered keyline, and fat rounded type.

import { hero, place, fitTo, draw, svg, star } from '../lib/art.mjs';

const PINK = '#ff4fa3';
const BLUE = '#1747d6';
const YEL = '#ffe53d';
const NAVY = '#0e1b5c';

const MULTIPLY = 'style="mix-blend-mode:multiply"';

// Colour slots for the hero: blue and yellow overprint the pink sun behind them.
function ink(p) {
  switch (p.role) {
    case 'a':
      return `fill="${BLUE}"`;
    case 'b':
      return `fill="${YEL}"`;
    case 'c':
      return `fill="${PINK}"`;
    case 'hi':
      return `fill="#fff" fill-opacity=".75"`;
    case 'fine':
      return `fill="none" stroke="${NAVY}" stroke-width=".25" stroke-linecap="round" opacity=".6"`;
    case 'line':
      return `fill="none" stroke="${NAVY}" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"`;
    default:
      return null;
  }
}

// The keyline: the same shapes, outlined in navy and nudged off register.
function key(p) {
  if (!p.closed || p.role === 'hi') return null;
  return `fill="none" stroke="${NAVY}" stroke-width=".55" stroke-linejoin="round"`;
}

const DEFS = `<defs>
<pattern id="rs-dots" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle cx="1.2" cy="1.2" r=".78" fill="${BLUE}"/></pattern>
<linearGradient id="rs-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="rs-mask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#rs-fade)"/></mask>
</defs>`;

const circle = (cx, cy, r, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;

function art(role, { w, h, hero: kind, rnd, hasText }) {
  let inner = '';
  if (role === 'front') {
    const band = h * 0.57;
    inner += `<g style="isolation:isolate">`;
    inner += circle(w * 0.52, h * 0.26, w * 0.4, PINK);
    inner += `<clipPath id="rs-sun"><circle cx="${w * 0.52}" cy="${h * 0.26}" r="${w * 0.4}"/></clipPath>`;
    inner += `<g clip-path="url(#rs-sun)"><rect x="0" y="${h * 0.26}" width="${w}" height="${h * 0.2}" fill="url(#rs-dots)" mask="url(#rs-mask)" style="mix-blend-mode:multiply"/></g>`;
    const hp = fitTo(hero(kind, rnd), { cx: w * 0.5, cy: h * 0.285, w: w * 0.64, h: h * 0.4 });
    inner += `<g style="mix-blend-mode:multiply">${draw(hp, ink)}</g>`;
    inner += draw(place(hp, { x: 0.9, y: 0.7 }), key);
    inner += `</g>`;
    inner += `<rect x="0" y="${band - 2.2}" width="${w}" height="2.2" fill="${PINK}"/>`;
    inner += `<rect x="0" y="${band}" width="${w}" height="${h - band}" fill="${BLUE}"/>`;
    inner += circle(w * 0.94, band + 8, 3.2, YEL) + circle(w * 0.06, h - 9, 2.2, PINK);
  } else if (role === 'back') {
    inner += `<rect width="${w}" height="${h}" fill="${YEL}"/>`;
    inner += `<g style="isolation:isolate">`;
    inner += circle(w / 2, h * 0.46, w * 0.34, PINK);
    inner += `<g style="mix-blend-mode:multiply">${draw(fitTo(hero(kind, rnd), { cx: w / 2, cy: h * 0.46, w: w * 0.5, h: h * 0.3 }), ink)}</g>`;
    inner += `</g>`;
    inner += `<rect x="0" y="${h - 5}" width="${w}" height="5" fill="${BLUE}"/>`;
  } else if (!hasText) {
    // inside-1 with no text: three overprinting circles and a halftone field
    inner += `<rect x="0" y="${h * 0.5}" width="${w}" height="${h * 0.5}" fill="url(#rs-dots)" mask="url(#rs-mask)" transform="rotate(180 ${w / 2} ${h * 0.75})" opacity=".9"/>`;
    inner += `<g style="isolation:isolate">`;
    const r = w * 0.27;
    const cx = w / 2;
    const cy = h * 0.42;
    [[PINK, -90], [BLUE, 30], [YEL, 150]].forEach(([c, deg]) => {
      const a = (deg * Math.PI) / 180;
      inner += circle(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r, c, MULTIPLY);
    });
    inner += `</g>`;
    inner += draw(place([star(4, 7, 1.6, 'a')], { x: w * 0.82, y: h * 0.14 }), () => `fill="${NAVY}"`);
    inner += draw(place([star(4, 4.6, 1.1, 'a')], { x: w * 0.16, y: h * 0.76 }), () => `fill="${PINK}"`);
  } else {
    inner += `<g style="isolation:isolate">`;
    inner += circle(w * 0.88, 4, 26, PINK);
    inner += circle(w * 0.7, 14, 13, BLUE, MULTIPLY);
    inner += circle(w * 0.12, h - 8, 12, YEL, MULTIPLY);
    inner += `</g>`;
    inner += `<rect x="0" y="${h - 4}" width="${w}" height="4" fill="${BLUE}"/><rect x="0" y="${h - 6.2}" width="${w}" height="1.4" fill="${PINK}"/>`;
  }
  return svg(w, h, inner, DEFS);
}

const S = '.theme-riso';
const css = `
${S}{color:${NAVY};font-family:"Bricolage Grotesque","Avenir Next","Helvetica Neue",Arial,sans-serif;border-radius:5mm}
${S}.role-front{color:${YEL}}
${S}.role-front .txt{top:57%;padding:0 7mm 8mm}
${S}.role-front .in{margin:auto 0;text-align:left}
${S}.role-front .in:lang(en)::before{content:attr(data-occ);display:inline-block;background:${YEL};color:${BLUE};font-weight:800;font-size:.72em;letter-spacing:.14em;text-transform:uppercase;padding:.28em .7em;border-radius:99px;margin-bottom:.9em}
${S} .headline{font-family:"Bagel Fat One","Arial Rounded MT Bold","Avenir Next",sans-serif;font-weight:400;font-size:3.5em;line-height:.96;color:${YEL};text-shadow:.45mm .45mm 0 ${PINK};text-wrap:balance}
${S}.fold-quarter .headline{font-size:2.7em}
${S} .subhead{margin-top:.9em;font-weight:700;font-size:.95em;line-height:1.3;color:#fff;letter-spacing:.01em}
${S}.role-back .txt{top:auto;height:34%;padding:0 8mm 8mm}
${S}.role-back .in{margin:auto 0 0;text-align:center}
${S} .credit{font-weight:800;font-size:.95em;line-height:1.3;color:${NAVY};text-wrap:balance}
${S}.role-inside-1 .txt,${S}.role-inside-2 .txt{top:15%;bottom:6%;padding:0 8mm}
${S}.role-inside-1 .in,${S}.role-inside-2 .in{margin:auto 0}
${S} .msg{font-size:1.04em;line-height:1.5;font-weight:500}
${S} .msg h2{font-family:"Bagel Fat One","Arial Rounded MT Bold",sans-serif;font-weight:400;font-size:1.75em;line-height:1.05;color:${BLUE};margin-bottom:.45em}
${S} .msg strong{font-weight:800;background:linear-gradient(transparent 55%,${YEL} 55%)}
${S} .msg blockquote{font-weight:700;padding:.5em .9em;border-inline-start:1.2mm solid ${PINK};background:#fff0f7}
${S} .msg .sign{margin-top:1.1em;font-family:"Bagel Fat One","Arial Rounded MT Bold",sans-serif;font-size:1.45em;line-height:1.1;color:${PINK}}
${S} .msg hr.orn{border:0;height:1.4mm;margin:1.2em 0;background:repeating-linear-gradient(90deg,${PINK} 0 3mm,transparent 3mm 4.5mm);width:40%}
`;

export default {
  id: 'riso',
  label: 'Bold riso pop',
  mood: 'overprinted pink, blue and yellow with halftone dots',
  fonts: ['Bagel+Fat+One', 'Bricolage+Grotesque:opsz,wght@12..96,400..800'],
  css,
  art,
};
