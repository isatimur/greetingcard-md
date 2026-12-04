// Engine tests: front matter, Markdown, validation, fold layout, rendering,
// direction, and schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCard, renderMarkdown, splitPages, inline } from '../skills/greetingcard-md/scripts/lib/markdown.mjs';
import { validate, LIMITS, REQUIRED, FIELDS } from '../skills/greetingcard-md/scripts/lib/validate.mjs';
import { renderCard, renderPreview } from '../skills/greetingcard-md/scripts/lib/render.mjs';
import { layout, foldGuide, INSET } from '../skills/greetingcard-md/scripts/lib/layout.mjs';
import { langDir, esc } from '../skills/greetingcard-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS } from '../skills/greetingcard-md/scripts/lib/papers.mjs';
import { OCCASION_IDS, HEROES, heroFor } from '../skills/greetingcard-md/scripts/lib/occasions.mjs';
import { THEMES, THEME_IDS } from '../skills/greetingcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md'));
const load = (f) => parseCard(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { data: { headline: 'Happy Birthday' }, body: 'Many happy returns.' };
const withData = (extra, body = base.body) => ({ data: { ...base.data, ...extra }, body });

test('there are at least five examples, and every example is valid', () => {
  assert.ok(examples.length >= 5, `${examples.length} examples`);
  for (const f of examples) {
    const card = load(f);
    assert.deepEqual(validate(card), { errors: [], warnings: [] }, f);
  }
});

test('the examples cover every theme and both folds', () => {
  const cards = examples.map(load);
  for (const id of THEME_IDS) assert.ok(cards.some((c) => c.data.theme === id), `no example uses ${id}`);
  for (const fold of ['half', 'quarter']) assert.ok(cards.some((c) => c.data.fold === fold), `no ${fold}-fold example`);
});

test('front matter: keys, quotes, comments, BOM and CRLF', () => {
  const src = '﻿---\r\n# a comment\r\nheadline: "Hello: world"\r\nsubhead: \'It\'\'s here\'\r\nback: plain # not a comment\r\n---\r\n\r\nBody one.\r\n';
  const { data, body, errors } = parseCard(src);
  assert.deepEqual(errors, []);
  assert.deepEqual(data, { headline: 'Hello: world', subhead: "It's here", back: 'plain # not a comment' });
  assert.equal(body, 'Body one.');
});

test('front matter: every mistake says how to fix it', () => {
  assert.match(parseCard('no front matter').errors[0], /must start with a front matter block/);
  assert.match(parseCard('---\nheadline: x\n').errors[0], /never closes/);
  assert.match(parseCard('---\nheadline x\n---\nbody').errors[0], /not "key: value"/);
  assert.match(parseCard('---\nheadline: a\nheadline: b\n---\nbody').errors[0], /"headline" twice/);
});

test('validate: required fields, unknown settings, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ data: {}, body: 'x' }).errors.join(), /"headline" is required/);
  assert.match(validate(withData({ headline: '  ' })).errors.join(), /"headline" is required/);
  assert.match(validate(withData({ colour: 'red' })).errors.join(), /unknown setting "colour"/);
  assert.match(validate(withData({ headline: 'x'.repeat(61) })).errors.join(), /61 characters; the limit is 60/);
  assert.match(validate(withData({ theme: 'neon' })).errors.join(), /"theme" is "neon"/);
  assert.match(validate(withData({ paper: 'a3' })).errors.join(), /"paper" is "a3"/);
  assert.match(validate(withData({ fold: 'tri' })).errors.join(), /"fold" is "tri"/);
  assert.match(validate(withData({ occasion: 'party' })).errors.join(), /"occasion" is "party"/);
  assert.match(validate(withData({ art: 'dragon' })).errors.join(), /"art" is "dragon"/);
  assert.match(validate(withData({ lang: 'english!' })).errors.join(), /"lang"/);
  assert.match(validate(withData({}, '   ')).errors.join(), /inside message is empty/);
  assert.match(validate(withData({}, 'a\n+++\nb\n+++\nc')).errors.join(), /more than one "\+\+\+"/);
  assert.match(validate({ data: base.data, body: 'x'.repeat(2401) }).errors.join(), /limit is 2400/);
  assert.match(validate({ data: {}, body: '', errors: ['front matter broke'] }).errors.join(), /front matter broke/);
});

test('validate: a long page warns, more for a quarter fold', () => {
  const words = (n) => Array.from({ length: n }, () => 'word').join(' ');
  assert.equal(validate(withData({}, words(150))).warnings.length, 0);
  assert.equal(validate(withData({}, words(250))).warnings.length, 1);
  assert.equal(validate(withData({ fold: 'quarter' }, words(120))).warnings.length, 1);
  assert.equal(validate(withData({ fold: 'quarter' }, `${words(60)}\n+++\n${words(60)}`)).warnings.length, 0);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate(withData({ subhead: '🌱'.repeat(80) })).errors, []);
  assert.equal(validate(withData({ subhead: '🌱'.repeat(81) })).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/greetingcard-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/greetingcard-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/greetingcard-md.schema.json to skills/greetingcard-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.occasion.enum, OCCASION_IDS);
  assert.deepEqual(schema.properties.art.enum, HEROES);
  assert.deepEqual(schema.properties.fold.enum, ['half', 'quarter']);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties).sort(), [...FIELDS].sort());
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('markdown: paragraphs, headings, quotes, lists, rules, signature, verse', () => {
  const html = renderMarkdown('# Dear you\n\nLine one\nline two\n\n> quoted\n> twice\n\n- a\n- b\n\n* * *\n\n~ Yours');
  assert.equal(
    html,
    [
      '<h2 dir="auto">Dear you</h2>',
      '<p dir="auto">Line one<br>line two</p>',
      '<blockquote dir="auto">quoted<br>twice</blockquote>',
      '<ul><li dir="auto">a</li><li dir="auto">b</li></ul>',
      '<hr class="orn">',
      '<p class="sign" dir="auto">Yours</p>',
    ].join('\n'),
  );
  assert.equal(renderMarkdown(''), '');
  assert.equal(renderMarkdown('a\r\n\r\nb'), '<p dir="auto">a</p>\n<p dir="auto">b</p>');
});

test('markdown: inline emphasis, escapes, and no raw HTML', () => {
  assert.equal(inline('**bold** and *soft* and _also_'), '<strong>bold</strong> and <em>soft</em> and <em>also</em>');
  assert.equal(inline('2 * 3 * 4'), '2 * 3 * 4');
  assert.equal(inline('snake_case_name'), 'snake_case_name');
  assert.equal(inline('\\*not italic\\*'), '&#42;not italic&#42;');
  assert.equal(inline('<b>x</b> & "y"'), '&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;');
});

test('markdown: a line of +++ splits the message into two inside pages', () => {
  assert.deepEqual(splitPages('left\n\n+++\n\nright'), ['left', 'right']);
  assert.deepEqual(splitPages('only'), ['only']);
  const html = renderCard({ data: base.data, body: 'LEFTPAGE\n+++\nRIGHTPAGE' }, { webfonts: false });
  assert.match(html, /data-role="inside-1"[\s\S]*LEFTPAGE[\s\S]*data-role="inside-2"/);
  assert.match(html, /data-role="inside-2"[\s\S]*RIGHTPAGE/);
  const one = renderCard(base, { webfonts: false });
  assert.match(one, /data-role="inside-2"[\s\S]*Many happy returns/);
  assert.doesNotMatch(one.split('data-role="inside-2"')[0], /Many happy returns/);
});

const cellOf = (L, sheet, role) => {
  const p = L.sheets[sheet].panels.find((q) => q.role === role);
  return [p.col, p.row, p.rot];
};

test('layout: half-fold prints back and front on side 1, inside-1 and inside-2 on side 2, all upright', () => {
  const L = layout('half', 'a4');
  assert.equal(L.orientation, 'landscape');
  assert.deepEqual([L.sheetW, L.sheetH, L.panelW, L.panelH], [297, 210, 148.5, 210]);
  assert.equal(L.sheets.length, 2);
  assert.deepEqual(cellOf(L, 0, 'back'), [0, 0, 0]);
  assert.deepEqual(cellOf(L, 0, 'front'), [1, 0, 0]);
  assert.deepEqual(cellOf(L, 1, 'inside-1'), [0, 0, 0]);
  assert.deepEqual(cellOf(L, 1, 'inside-2'), [1, 0, 0]);
  assert.deepEqual(L.sheets[0].marks, [{ axis: 'x', at: 148.5 }]);
  assert.equal(L.plateW, 148.5 - 2 * INSET);
});

test('layout: quarter-fold is one portrait sheet; the top row turns 180 degrees; the front is bottom right', () => {
  const L = layout('quarter', 'letter');
  assert.equal(L.orientation, 'portrait');
  assert.deepEqual([L.sheetW, L.sheetH, L.panelW, L.panelH], [215.9, 279.4, 107.95, 139.7]);
  assert.equal(L.sheets.length, 1);
  assert.deepEqual(cellOf(L, 0, 'front'), [1, 1, 0]);
  assert.deepEqual(cellOf(L, 0, 'back'), [0, 1, 0]);
  assert.deepEqual(cellOf(L, 0, 'inside-1'), [1, 0, 180]);
  assert.deepEqual(cellOf(L, 0, 'inside-2'), [0, 0, 180]);
  assert.deepEqual(L.sheets[0].marks.map((m) => m.axis), ['x', 'y']);
});

test('layout: right-to-left languages mirror every sheet', () => {
  const half = layout('half', 'a4', true);
  assert.deepEqual(cellOf(half, 0, 'front'), [0, 0, 0]);
  assert.deepEqual(cellOf(half, 0, 'back'), [1, 0, 0]);
  assert.deepEqual(cellOf(half, 1, 'inside-1'), [1, 0, 0]);
  const quarter = layout('quarter', 'a4', true);
  assert.deepEqual(cellOf(quarter, 0, 'front'), [0, 1, 0]);
  assert.deepEqual(cellOf(quarter, 0, 'inside-1'), [0, 0, 180]);
  assert.match(foldGuide('quarter', true).join(' '), /right half/);
  assert.match(foldGuide('quarter', false).join(' '), /left half/);
  assert.throws(() => layout('tri', 'a4'), /unknown fold/);
  assert.throws(() => layout('half', 'a3'), /unknown paper/);
});

test('render: the right page size, panels, marks and fit script for every theme, fold and paper', () => {
  for (const theme of THEME_IDS) {
    for (const fold of ['half', 'quarter']) {
      for (const paper of PAPER_IDS) {
        const html = renderCard(base, { theme, fold, paper });
        const L = layout(fold, paper);
        assert.match(html, new RegExp(`@page\\{size:${L.sheetW}mm ${L.sheetH}mm;margin:0\\}`));
        assert.equal((html.match(/<section class="sheet"/g) || []).length, L.sheets.length);
        assert.equal((html.match(/<div class="panel"/g) || []).length, 4);
        assert.equal((html.match(/<i class="mark"/g) || []).length, 4, 'one pair of ticks per fold line on each sheet');
        assert.equal((html.match(/<div class="panel" data-role="[^"]+" data-rot="180"/g) || []).length, fold === 'quarter' ? 2 : 0);
        assert.match(html, new RegExp(`theme-${theme}`));
        assert.match(html, /data-fit="pending"/);
        assert.match(html, /<title>Happy Birthday<\/title>/);
      }
    }
  }
});

test('render: options override the card; marks and fonts can be turned off; bad options throw', () => {
  assert.match(renderCard(withData({ theme: 'riso' })), /theme-riso/);
  assert.match(renderCard(withData({ theme: 'riso' }), { theme: 'deco' }), /plate theme-deco/);
  assert.match(renderCard(withData({ fold: 'quarter' })), /data-fold="quarter"/);
  assert.match(renderCard(withData({ fold: 'quarter' }), { fold: 'half' }), /data-fold="half"/);
  assert.throws(() => renderCard(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderCard(base, { paper: 'a3' }), /unknown paper/);
  assert.throws(() => renderCard(base, { fold: 'tri' }), /unknown fold/);
  assert.doesNotMatch(renderCard(base, { marks: false }), /<i class="mark"/);
  assert.doesNotMatch(renderCard(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderCard(base), /fonts\.googleapis/);
});

test('render: the occasion picks the hero, and `art` overrides it', () => {
  assert.equal(heroFor('birthday'), 'balloons');
  assert.equal(heroFor('birthday', 'moon'), 'moon');
  assert.equal(heroFor('nonsense'), 'bloom');
  const a = renderCard(withData({ occasion: 'birthday' }), { webfonts: false });
  const b = renderCard(withData({ occasion: 'birthday', art: 'pine' }), { webfonts: false });
  assert.notEqual(a, b);
  assert.equal(renderCard(withData({ occasion: 'birthday' }), { webfonts: false }), a, 'the art is deterministic');
});

test('preview: one figure per theme, each with the cover and the message page', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  assert.equal((html.match(/data-role="front"/g) || []).length, THEME_IDS.length);
  assert.equal((html.match(/data-role="inside-2"/g) || []).length, THEME_IDS.length);
  assert.doesNotMatch(renderPreview(base, { fold: 'quarter' }), /<div class="panel" data-role="[^"]+" data-rot="180"/, 'previews read upright, even for a quarter fold');
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['deco'], fold: 'quarter' }).match(/<figure/g) || []).length, 1);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const ar = load('congratulations-ar.md');
  assert.deepEqual(validate(ar).errors, []);
  const html = renderCard(ar, { webfonts: false });
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 class="headline" dir="auto">ألف مبروك يا ليلى<\/h1>/);
  assert.match(html, /<p dir="auto">سهرتِ الليالي/);
  assert.ok(html.indexOf('data-role="front"') < html.indexOf('data-role="back"'), 'an Arabic card puts the cover on the left');
  const ja = renderCard(load('thank-you-ja.md'), { webfonts: false });
  assert.match(ja, /ありがとう、さくら/);
  assert.match(ja, /<html lang="ja" dir="ltr"/);
  const ru = renderCard({ data: { headline: 'С днём рождения, Ёжик', subhead: 'Café naïve Zoë' }, body: 'Желаем счастья.' }, { webfonts: false });
  assert.match(ru, /С днём рождения, Ёжик/);
  assert.match(ru, /Café naïve Zoë/);
});

test('every theme has an id, label, mood, fonts, an art function and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts));
    assert.equal(typeof t.art, 'function');
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
    for (const role of ['front', 'back', 'inside-1', 'inside-2']) {
      const svg = t.art(role, { w: 120, h: 190, role, hero: 'bloom', occasion: 'general', rnd: () => 0.5, hasText: true });
      assert.match(svg, /^<svg class="art" viewBox="0 0 120 190"/, `${id}/${role}`);
    }
  }
});

test('papers: A4 and US Letter', () => {
  assert.deepEqual(PAPER_IDS, ['a4', 'letter']);
  assert.equal(PAPERS.letter.w, 215.9);
});
