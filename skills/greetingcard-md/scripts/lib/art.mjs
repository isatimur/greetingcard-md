// Shared ornament kit. Every shape is a list of points in millimetres, so each
// theme can draw the same hero in its own way: engraved lines, flat riso
// colour, one brush stroke, gold on navy, or hand-cut paper.
//
// A primitive is { pts: [[x, y], ...], closed: boolean, role: string }.
// Roles: 'a', 'b', 'c' are colour slots; 'line' is a stem or string; 'fine' is
// a hairline detail (a leaf vein); 'hi' is a highlight.

export const TAU = Math.PI * 2;

/** A small, fast hash so the same card always gets the same art. */
export function hash(text) {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a seeded random number generator. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const prim = (pts, role, closed = true) => ({ pts, role, closed });

function bez(p0, p1, p2, p3, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

/** Move, rotate (radians) and scale a list of primitives. */
export function place(prims, { x = 0, y = 0, s = 1, rot = 0, flip = false } = {}) {
  const c = Math.cos(rot);
  const sn = Math.sin(rot);
  return prims.map((p) => ({
    ...p,
    pts: p.pts.map(([px, py]) => {
      const fx = flip ? -px : px;
      return [(fx * c - py * sn) * s + x, (fx * sn + py * c) * s + y];
    }),
  }));
}

export function bounds(prims) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of prims) {
    for (const [x, y] of p.pts) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

/** Scale and move prims so they sit centred inside a box (never larger than it). */
export function fitTo(prims, { cx, cy, w, h }) {
  const b = bounds(prims);
  const s = Math.min(w / b.w, h / b.h);
  const mx = (b.x0 + b.x1) / 2;
  const my = (b.y0 + b.y1) / 2;
  return place(place(prims, { x: -mx, y: -my }), { s, x: cx, y: cy });
}

export function ellipse(rx, ry, role, n = 40, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
  }
  return place([prim(pts, role)], { rot })[0];
}

export function star(n, ro, ri, role, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = rot + (i / (n * 2)) * TAU;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return prim(pts, role);
}

/** A leaf along +x from the origin, with a vein. */
export function leaf(len, wid, role = 'a', vein = true) {
  const pts = [
    ...bez([0, 0], [len * 0.22, -wid], [len * 0.72, -wid * 1.1], [len, 0], 12),
    ...bez([len, 0], [len * 0.72, wid * 1.1], [len * 0.22, wid], [0, 0], 12).slice(1, -1),
  ];
  const out = [prim(pts, role)];
  if (vein) out.push(prim([[len * 0.05, 0], [len * 0.88, 0]], 'fine', false));
  return out;
}

/** A curved stem with leaves in pairs. Grows upward from the origin. */
export function sprig({ len = 60, leafLen = 12, leafWid = 4.2, pairs = 6, bend = 8, roles = ['a', 'b'], vein = true } = {}) {
  const at = (t) => {
    const u = 1 - t;
    return [2 * u * t * bend + t * t * bend * 0.3, -len * t];
  };
  const stem = [];
  for (let i = 0; i <= 24; i++) stem.push(at(i / 24));
  const out = [prim(stem, 'line', false)];
  const angleAt = (t) => {
    const [x1, y1] = at(Math.max(0, t - 0.01));
    const [x2, y2] = at(Math.min(1, t + 0.01));
    return Math.atan2(y2 - y1, x2 - x1);
  };
  for (let i = 0; i < pairs; i++) {
    const t = 0.2 + 0.7 * (i / Math.max(1, pairs - 1));
    const [px, py] = at(t);
    const th = angleAt(t);
    const sc = 1 - 0.5 * t;
    for (const side of [-1, 1]) {
      out.push(...place(leaf(leafLen * sc, leafWid * sc, roles[(i + (side > 0 ? 1 : 0)) % roles.length], vein), { x: px, y: py, rot: th + side * 0.9 }));
    }
  }
  const [tx, ty] = at(1);
  out.push(...place(leaf(leafLen * 0.7, leafWid * 0.7, roles[0], vein), { x: tx, y: ty, rot: angleAt(0.99) }));
  return out;
}

/** A flower seen from above: two rings of petals around a centre. */
export function bloom({ r = 10, petals = 7, roles = ['a', 'b', 'c'] } = {}) {
  const out = [];
  for (let i = 0; i < petals; i++) {
    out.push(...place(leaf(r, r * 0.46, roles[0], true), { x: 0, y: 0, rot: (i / petals) * TAU }));
  }
  for (let i = 0; i < petals; i++) {
    out.push(...place(leaf(r * 0.66, r * 0.3, roles[1], false), { x: 0, y: 0, rot: ((i + 0.5) / petals) * TAU }));
  }
  out.push(ellipse(r * 0.2, r * 0.2, roles[2], 24));
  return out;
}

export function balloon({ r = 11, role = 'a' } = {}) {
  const ry = r * 1.2;
  const body = ellipse(r, ry, role, 44);
  const knot = prim([[-r * 0.16, ry + r * 0.24], [0, ry - r * 0.02], [r * 0.16, ry + r * 0.24]], role);
  const str = [];
  for (let i = 0; i <= 16; i++) str.push([Math.sin(i * 0.9) * r * 0.18, ry + r * 0.22 + (i / 16) * r * 2.2]);
  const hi = place([ellipse(r * 0.16, r * 0.36, 'hi', 16)], { x: -r * 0.42, y: -ry * 0.34, rot: 0.5 })[0];
  return [body, knot, prim(str, 'line', false), hi];
}

/** A crescent moon, horns to the right. */
export function crescent({ R = 14, role = 'a' } = {}) {
  const r2 = R * 0.82;
  const d = R * 0.5;
  const x0 = (d * d + R * R - r2 * r2) / (2 * d);
  const y0 = Math.sqrt(R * R - x0 * x0);
  const th0 = Math.acos(x0 / R);
  const ph1 = Math.atan2(y0, x0 - d);
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = th0 + (i / 40) * (TAU - 2 * th0);
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  for (let i = 1; i < 40; i++) {
    const a = TAU - ph1 - (i / 40) * (TAU - 2 * ph1);
    pts.push([d + Math.cos(a) * r2, Math.sin(a) * r2]);
  }
  return prim(pts, role);
}

export function heart(size = 10, role = 'a') {
  const pts = [];
  for (let i = 0; i < 56; i++) {
    const t = (i / 56) * TAU;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([(x / 34) * size, (y / 34) * size]);
  }
  return prim(pts, role);
}

/** A fir branch: a stem with narrow needles and a few berries. */
export function pine({ len = 70, roles = ['a', 'b', 'c'] } = {}) {
  const stem = [];
  for (let i = 0; i <= 20; i++) stem.push([Math.sin(i * 0.16) * 3, -len * (i / 20)]);
  const out = [prim(stem, 'line', false)];
  const n = 17;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const [px, py] = [Math.sin(t * 20 * 0.16) * 3, -len * t];
    const l = (1 - t * 0.78) * len * 0.34;
    for (const side of [-1, 1]) {
      out.push(...place(leaf(l, l * 0.17, roles[i % 2], false), { x: px, y: py, rot: -Math.PI / 2 + side * (0.95 - t * 0.25) }));
      out.push(...place(leaf(l * 0.62, l * 0.11, roles[(i + 1) % 2], false), { x: px, y: py - 1.2, rot: -Math.PI / 2 + side * (0.5 - t * 0.12) }));
    }
  }
  for (const [bx, by] of [[-4, -len * 0.3], [3, -len * 0.42], [-1, -len * 0.55]]) out.push(place([ellipse(1.7, 1.7, roles[2], 16)], { x: bx, y: by })[0]);
  return out;
}

/** A burst of confetti around a starburst. */
export function burst({ r = 18, roles = ['a', 'b', 'c'] } = {}, rnd = Math.random) {
  const out = [star(12, r, r * 0.62, roles[0], 0.1), star(12, r * 0.62, r * 0.4, roles[1], 0.1 + Math.PI / 12), ellipse(r * 0.22, r * 0.22, roles[2], 24)];
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU;
    const d = r * (1.25 + rnd() * 0.9);
    const w = 0.9 + rnd() * 0.8;
    const h = 3 + rnd() * 2.6;
    const bit = prim([[-w, -h], [w, -h], [w, h], [-w, h]], roles[i % 3]);
    out.push(...place([bit], { x: Math.cos(a) * d, y: Math.sin(a) * d, rot: rnd() * TAU }));
  }
  return out;
}

/** Build the hero ornament for a kind. Local units are millimetres, origin near the middle. */
export function hero(kind, rnd) {
  switch (kind) {
    case 'balloons':
      return [
        ...place(balloon({ r: 11, role: 'a' }), { x: -13, y: 4, rot: -0.12 }),
        ...place(balloon({ r: 12, role: 'b' }), { x: 4, y: -6, rot: 0.04 }),
        ...place(balloon({ r: 10, role: 'c' }), { x: 19, y: 6, rot: 0.14 }),
      ];
    case 'moon':
      return [
        ...place([crescent({ R: 16, role: 'a' })], { x: -4, y: 0, rot: -0.5 }),
        ...place([star(5, 4.2, 1.8, 'b')], { x: 17, y: -13, rot: 0.2 }),
        ...place([star(4, 3, 0.8, 'c')], { x: 20, y: 8 }),
        ...place([star(4, 2.2, 0.6, 'b')], { x: 9, y: 16 }),
        ...place([heart(6, 'c')], { x: -16, y: 17, rot: -0.2 }),
      ];
    case 'sprig':
      return [
        ...place(sprig({ len: 62, leafLen: 15, leafWid: 4.8, pairs: 7, bend: 9 }), { x: 0, y: 30 }),
        ...place(leaf(8, 3, 'b', true), { x: 18, y: -6, rot: 2.4 }),
        ...place(leaf(7, 2.6, 'a', true), { x: -18, y: 10, rot: 0.6 }),
        ...place(leaf(6, 2.2, 'b', true), { x: 14, y: 20, rot: 1.2 }),
      ];
    case 'pine':
      return [
        ...place(pine({ len: 66, roles: ['a', 'b', 'c'] }), { x: 0, y: 33 }),
        ...place([star(5, 5, 2.2, 'c')], { x: 17, y: -22, rot: 0.3 }),
        ...place([star(4, 3, 0.9, 'b')], { x: -16, y: -10 }),
        ...place([star(4, 2.4, 0.7, 'b')], { x: 16, y: 6 }),
      ];
    case 'burst':
      return burst({ r: 18 }, rnd);
    case 'hearts':
      return [
        ...place([heart(26, 'a')], { x: -4, y: 2, rot: -0.14 }),
        ...place([heart(15, 'b')], { x: 18, y: -13, rot: 0.3 }),
        ...place([heart(9, 'c')], { x: -20, y: -14, rot: -0.35 }),
      ];
    case 'bloom':
    default:
      return [
        ...place(sprig({ len: 56, leafLen: 12, leafWid: 4, pairs: 5, bend: -7, roles: ['b', 'a'] }), { x: 0, y: 34 }),
        ...place(bloom({ r: 15, petals: 8 }), { x: -6, y: -14, rot: 0.2 }),
        ...place(bloom({ r: 8, petals: 6, roles: ['b', 'a', 'c'] }), { x: 16, y: 6, rot: 0.6 }),
      ];
  }
}

/** Small accents (stars, sparkles, dots) scattered inside a region, away from a keep-out box. */
export function scatter(rnd, n, { x, y, w, h }, keep, roles = ['a', 'b', 'c']) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const px = x + rnd() * w;
    const py = y + rnd() * h;
    if (keep && px > keep.x0 && px < keep.x1 && py > keep.y0 && py < keep.y1) continue;
    const kind = Math.floor(rnd() * 3);
    const role = roles[Math.floor(rnd() * roles.length)];
    const sz = 1.2 + rnd() * 2.8;
    if (kind === 0) out.push(...place([star(4, sz * 1.6, sz * 0.4, role)], { x: px, y: py }));
    else if (kind === 1) out.push(...place([ellipse(sz * 0.55, sz * 0.55, role, 14)], { x: px, y: py }));
    else out.push(...place([star(5, sz * 1.2, sz * 0.55, role)], { x: px, y: py, rot: rnd() * TAU }));
  }
  return out;
}

/** Straight-cut, slightly wobbly shapes: the look of paper cut with scissors. */
export function scissors(prims, rnd, { keep = 14, wobble = 0.35 } = {}) {
  return prims.map((p) => {
    if (!p.closed || p.pts.length <= keep) return p;
    const step = p.pts.length / keep;
    const pts = [];
    for (let i = 0; i < keep; i++) {
      const [x, y] = p.pts[Math.floor(i * step)];
      pts.push([x + (rnd() - 0.5) * wobble * 2, y + (rnd() - 0.5) * wobble * 2]);
    }
    return { ...p, pts };
  });
}

const f = (n) => Math.round(n * 100) / 100;

/** Path data for one primitive. */
export function pathD(p) {
  return p.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('') + (p.closed ? 'Z' : '');
}

/**
 * Draw prims as SVG. `style(prim)` returns an attribute string, or a falsy
 * value to skip the primitive. Attribute strings are built by themes, never
 * from user text.
 */
export function draw(prims, style) {
  let out = '';
  for (const p of prims) {
    const attrs = style(p);
    if (attrs) out += `<path d="${pathD(p)}" ${attrs}/>`;
  }
  return out;
}

export function svg(w, h, inner, extra = '') {
  return `<svg class="art" viewBox="0 0 ${f(w)} ${f(h)}" preserveAspectRatio="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${extra}${inner}</svg>`;
}
