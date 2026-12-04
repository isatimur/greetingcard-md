// Art deco: gold on deep navy, a sunburst medallion, chamfered frames,
// corner fans, and tall display capitals.

import { hero, fitTo, draw, svg, TAU } from '../lib/art.mjs';

const NAVY = '#0b1736';
const GOLD = '#d9b45f';
const GOLD_D = '#9c7326';

const f = (n) => Math.round(n * 100) / 100;

function chamfer(x, y, w, h, c) {
  return `M${f(x + c)} ${f(y)}H${f(x + w - c)}L${f(x + w)} ${f(y + c)}V${f(y + h - c)}L${f(x + w - c)} ${f(y + h)}H${f(x + c)}L${f(x)} ${f(y + h - c)}V${f(y + c)}Z`;
}

const defs = (w, h) =>
  `<defs><linearGradient id="dc-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f(w)}" y2="${f(h)}"><stop offset="0" stop-color="#f6e19a"/><stop offset=".4" stop-color="#d4ab52"/><stop offset=".7" stop-color="#a67c2e"/><stop offset="1" stop-color="#e8c978"/></linearGradient></defs>`;

const G = 'url(#dc-gold)';

function frames(w, h, color, sw) {
  return [
    `<path d="${chamfer(3, 3, w - 6, h - 6, 7)}" fill="none" stroke="${color}" stroke-width="${sw * 1.5}"/>`,
    `<path d="${chamfer(6.4, 6.4, w - 12.8, h - 12.8, 5)}" fill="none" stroke="${color}" stroke-width="${sw * 0.6}"/>`,
  ].join('');
}

/** Concentric quarter rings in the four corners. */
function cornerFans(w, h, color, sw) {
  const out = [];
  const u = Math.min(1, w / 120);
  for (const [cx, cy, a0] of [[0, 0, 0], [w, 0, 90], [w, h, 180], [0, h, 270]]) {
    for (const r of [13 * u, 17 * u, 21 * u]) {
      const a1 = (a0 * Math.PI) / 180;
      const a2 = a1 + Math.PI / 2;
      out.push(`<path d="M${f(cx + Math.cos(a1) * r)} ${f(cy + Math.sin(a1) * r)}A${r} ${r} 0 0 1 ${f(cx + Math.cos(a2) * r)} ${f(cy + Math.sin(a2) * r)}" fill="none" stroke="${color}" stroke-width="${sw}"/>`);
    }
  }
  return out.join('');
}

/** Rays and rings around a centre, upper half. */
function sunburst(cx, cy, r1, r2, color, sw, half = true) {
  const out = [];
  const n = 17;
  for (let i = 0; i <= n; i++) {
    const a = (half ? -Math.PI : 0) + (i / n) * (half ? Math.PI : TAU);
    const r = i % 2 ? r2 * 0.82 : r2;
    out.push(`<path d="M${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)}L${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="butt"/>`);
  }
  return out.join('');
}

function diamondRule(cx, y, half, color) {
  return `<path d="M${f(cx - half)} ${y}H${f(cx - 4)}M${f(cx + 4)} ${y}H${f(cx + half)}" stroke="${color}" stroke-width=".5"/><path d="M${cx} ${y - 2.4}L${f(cx + 2.4)} ${y}L${cx} ${f(y + 2.4)}L${f(cx - 2.4)} ${y}Z" fill="${color}"/>`;
}

function goldInk(p) {
  switch (p.role) {
    case 'a':
      return `fill="${G}"`;
    case 'b':
      return `fill="none" stroke="${G}" stroke-width=".55" stroke-linejoin="round"`;
    case 'c':
      return `fill="#f3dc95"`;
    case 'fine':
      return `fill="none" stroke="${NAVY}" stroke-width=".3" stroke-linecap="round"`;
    case 'line':
      return `fill="none" stroke="${G}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"`;
    default:
      return null;
  }
}

function navyInk(p) {
  switch (p.role) {
    case 'a':
      return `fill="${NAVY}"`;
    case 'b':
      return `fill="none" stroke="${NAVY}" stroke-width=".5" stroke-linejoin="round"`;
    case 'c':
      return `fill="${GOLD_D}"`;
    case 'fine':
      return `fill="none" stroke="#fff" stroke-width=".28" stroke-linecap="round"`;
    case 'line':
      return `fill="none" stroke="${NAVY}" stroke-width=".8" stroke-linecap="round"`;
    default:
      return null;
  }
}

function art(role, { w, h, hero: kind, rnd, hasText }) {
  let inner = '';
  if (role === 'front') {
    inner += `<rect width="${w}" height="${h}" fill="${NAVY}"/>`;
    inner += cornerFans(w, h, G, 0.35);
    inner += frames(w, h, G, 0.5);
    const cx = w / 2;
    const cy = h * 0.37;
    inner += sunburst(cx, cy, w * 0.285, w * 0.44, G, 0.55);
    inner += `<circle cx="${cx}" cy="${cy}" r="${w * 0.27}" fill="#0f2150" stroke="${G}" stroke-width=".9"/><circle cx="${cx}" cy="${cy}" r="${w * 0.25}" fill="none" stroke="${G}" stroke-width=".3"/><circle cx="${cx}" cy="${cy}" r="${w * 0.225}" fill="none" stroke="${G}" stroke-width=".2" stroke-dasharray=".6 1.6" stroke-linecap="round"/>`;
    inner += draw(fitTo(hero(kind, rnd), { cx, cy, w: w * 0.4, h: w * 0.44 }), goldInk);
    inner += diamondRule(cx, h * 0.665, w * 0.3, G);
  } else if (role === 'back') {
    inner += `<rect width="${w}" height="${h}" fill="${NAVY}"/>`;
    inner += frames(w, h, G, 0.5);
    inner += sunburst(w / 2, h * 0.5, 6, 20, G, 0.5);
    inner += `<circle cx="${w / 2}" cy="${h * 0.5}" r="4" fill="${G}"/>`;
    inner += diamondRule(w / 2, h * 0.66, w * 0.18, G);
  } else if (!hasText) {
    inner += frames(w, h, NAVY, 0.5);
    inner += cornerFans(w, h, GOLD_D, 0.35);
    inner += sunburst(w / 2, h * 0.62, w * 0.1, w * 0.4, GOLD_D, 0.6);
    inner += `<circle cx="${w / 2}" cy="${h * 0.62}" r="${w * 0.085}" fill="${NAVY}"/><circle cx="${w / 2}" cy="${h * 0.62}" r="${w * 0.05}" fill="${GOLD}"/>`;
    inner += diamondRule(w / 2, h * 0.84, w * 0.2, GOLD_D);
    inner += draw(fitTo(hero(kind, rnd), { cx: w / 2, cy: h * 0.22, w: w * 0.25, h: h * 0.14 }), navyInk);
  } else {
    inner += frames(w, h, NAVY, 0.5);
    inner += cornerFans(w, h, GOLD_D, 0.3);
    const ty = Math.min(26, h * 0.13);
    inner += sunburst(w / 2, ty, 3, 11, GOLD_D, 0.5);
    inner += `<circle cx="${w / 2}" cy="${ty}" r="2" fill="${NAVY}"/>`;
    inner += diamondRule(w / 2, h - 16, w * 0.12, GOLD_D);
  }
  return svg(w, h, inner, defs(w, h));
}

const S = '.theme-deco';
const css = `
${S}{color:${NAVY};font-family:"Josefin Sans","Avenir Next","Gill Sans","Helvetica Neue","Noto Naskh Arabic","Geeza Pro","Segoe UI",Tahoma,sans-serif}
${S}:lang(ar),${S}:lang(fa),${S}:lang(ur){font-family:"Noto Naskh Arabic","Geeza Pro","Segoe UI",Tahoma,"Josefin Sans",sans-serif}
${S}:lang(ar) .headline,${S}:lang(fa) .headline,${S}:lang(ur) .headline,${S}:lang(ar) .msg h2,${S}:lang(ar) .msg .sign{font-family:"Noto Naskh Arabic","Geeza Pro","Segoe UI",Tahoma,serif;font-weight:700}
${S}:lang(ar) *,${S}:lang(fa) *,${S}:lang(ur) *{letter-spacing:0!important;text-transform:none!important}
${S}:lang(ar) .headline{font-size:2.5em;line-height:1.4}
${S}:lang(ar) .subhead{font-size:1.05em}
${S}:lang(ar) .credit{font-size:.95em}
${S}:lang(ar) .msg{font-size:1.14em;line-height:1.95}
${S}.role-front{color:${GOLD}}
${S}.role-front .txt{top:69%;padding:0 15mm 11mm}
${S}.role-front .in{margin:auto 0;text-align:center}
${S}.role-front .in:lang(en)::before{content:attr(data-occ);display:block;font-weight:600;font-size:.7em;letter-spacing:.42em;text-transform:uppercase;color:#f1d98e;margin-bottom:.7em}
${S} .headline{font-family:Limelight,"Poiret One","Didot","Bodoni 72",serif;font-weight:400;font-size:2.15em;line-height:1.12;letter-spacing:.03em;color:${GOLD};text-wrap:balance}
${S}.fold-quarter.role-front .txt{top:68%;padding:0 10mm 8mm}
${S}.fold-quarter .headline{font-size:1.65em}
${S}.fold-quarter .subhead{font-size:.86em;letter-spacing:.1em}
${S} .subhead{margin-top:.9em;font-weight:400;font-size:.9em;line-height:1.5;letter-spacing:.18em;text-transform:uppercase;color:#f1e4bd;text-wrap:balance}
${S}.role-back{color:${GOLD}}
${S}.role-back .txt{top:70%;padding:0 12mm 10mm}
${S}.role-back .in{margin:0 0 auto;text-align:center}
${S} .credit{font-weight:300;font-size:.78em;line-height:1.7;letter-spacing:.22em;text-transform:uppercase;color:${GOLD};text-wrap:balance}
${S}.role-inside-1 .txt,${S}.role-inside-2 .txt{top:20%;bottom:12%;padding:0 13mm}
${S}.role-inside-1 .in,${S}.role-inside-2 .in{margin:auto 0}
${S} .msg{font-size:1.02em;line-height:1.62;font-weight:400;text-align:start}
${S} .msg h2{font-family:Limelight,"Poiret One",Didot,serif;font-weight:400;font-size:1.3em;letter-spacing:.05em;text-align:center;margin-bottom:.7em}
${S} .msg strong{font-weight:700;letter-spacing:.02em}
${S} .msg blockquote{padding-inline-start:1.1em;border-inline-start:.5mm solid ${GOLD_D};font-weight:300;font-style:italic}
${S} .msg .sign{margin-top:1.1em;text-align:end;font-family:Limelight,"Poiret One",Didot,serif;font-size:1.15em;color:${GOLD_D}}
${S} .msg hr.orn{border:0;height:2.4mm;width:30mm;margin:1.1em auto;background:linear-gradient(${GOLD_D},${GOLD_D}) left center/11mm .3mm no-repeat,linear-gradient(${GOLD_D},${GOLD_D}) right center/11mm .3mm no-repeat,radial-gradient(circle at center,${GOLD_D} 0 1.1mm,transparent 1.2mm)}
`;

export default {
  id: 'deco',
  label: 'Art deco gold on navy',
  mood: 'gold sunburst, deep navy, tall capitals',
  fonts: ['Limelight', 'Josefin+Sans:ital,wght@0,300;0,400;0,600;0,700;1,300'],
  css,
  art,
};
