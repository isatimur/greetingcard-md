// A card file is Markdown with front matter. This file reads both parts.
// Every piece of text goes through esc() before it becomes HTML.

import { esc } from './text.mjs';

/**
 * Split a card file into front matter and body.
 * Front matter is a block of `key: value` lines between two `---` lines.
 * Values are plain text, or text in single or double quotes. Lines that start
 * with # are comments. Returns { data, body, errors }.
 */
export function parseCard(source) {
  const errors = [];
  const text = String(source ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  let i = 0;
  while (i < lines.length && lines[i].trim() === '') i++;
  if (lines[i]?.trim() !== '---') {
    return { data: {}, body: '', errors: ['the file must start with a front matter block: a line of "---", your settings, then another line of "---"'] };
  }
  const start = i + 1;
  let end = -1;
  for (let j = start; j < lines.length; j++) {
    if (lines[j].trim() === '---') {
      end = j;
      break;
    }
  }
  if (end === -1) {
    return { data: {}, body: '', errors: ['the front matter block never closes: add a line of "---" after your settings'] };
  }
  const data = {};
  for (let j = start; j < end; j++) {
    const line = lines[j];
    if (line.trim() === '' || line.trim().startsWith('#')) continue;
    const m = /^([A-Za-z][A-Za-z0-9_-]*)\s*:\s*(.*)$/.exec(line);
    if (!m) {
      errors.push(`front matter line ${j - start + 1} is not "key: value": ${JSON.stringify(line.slice(0, 60))}`);
      continue;
    }
    const [, key, raw] = m;
    if (Object.hasOwn(data, key)) {
      errors.push(`front matter has "${key}" twice; keep one`);
      continue;
    }
    data[key] = unquote(raw.trim());
  }
  return { data, body: lines.slice(end + 1).join('\n').trim(), errors };
}

function unquote(v) {
  if (v.length >= 2 && v[0] === '"' && v.at(-1) === '"') return v.slice(1, -1).replace(/\\(["\\])/g, '$1');
  if (v.length >= 2 && v[0] === "'" && v.at(-1) === "'") return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

const PAGE_BREAK = /^[ \t]*\+\+\+[ \t]*$/m;

/** Split the message into pages at a line that holds only "+++". */
export function splitPages(body) {
  const parts = String(body ?? '').split(new RegExp(PAGE_BREAK.source, 'gm')).map((s) => s.trim());
  return parts;
}

/** Inline Markdown: **bold**, *italic*, _italic_. Escapes first, so no tag can come from user text. */
export function inline(text) {
  let t = esc(text);
  t = t.replace(/\\([*_\\~#>+-])/g, (_, c) => `&#${c.charCodeAt(0)};`);
  t = t.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*\w])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1<em>$2</em>');
  t = t.replace(/(^|[^\w])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1<em>$2</em>');
  return t;
}

const RULE = /^\s*((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/;
const HEADING = /^#{1,6}\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;
const BULLET = /^[-*+•]\s+(.*)$/;
const SIGN = /^~\s*(.*)$/;

/**
 * Message Markdown to safe HTML.
 * Paragraphs, headings (#), quotes (>), lists (-), a rule (* * *), and a
 * signature line (~). A single line break stays a line break, so verse works.
 */
export function renderMarkdown(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p dir="auto">${para.map(inline).join('<br>')}</p>`);
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') {
      flush();
    } else if (RULE.test(line)) {
      flush();
      out.push('<hr class="orn">');
    } else if (HEADING.test(line)) {
      flush();
      out.push(`<h2 dir="auto">${inline(HEADING.exec(line)[1])}</h2>`);
    } else if (SIGN.test(line)) {
      flush();
      out.push(`<p class="sign" dir="auto">${inline(SIGN.exec(line)[1])}</p>`);
    } else if (QUOTE.test(line)) {
      flush();
      const q = [];
      while (i < lines.length && QUOTE.test(lines[i])) q.push(QUOTE.exec(lines[i++])[1]);
      i--;
      out.push(`<blockquote dir="auto">${q.map(inline).join('<br>')}</blockquote>`);
    } else if (BULLET.test(line)) {
      flush();
      const items = [];
      while (i < lines.length && BULLET.test(lines[i]) && !RULE.test(lines[i])) items.push(BULLET.exec(lines[i++])[1]);
      i--;
      out.push(`<ul>${items.map((t) => `<li dir="auto">${inline(t)}</li>`).join('')}</ul>`);
    } else {
      para.push(line.trim());
    }
  }
  flush();
  return out.join('\n');
}
