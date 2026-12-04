#!/usr/bin/env node
// greetingcard-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCard } from './lib/markdown.mjs';
import { validate } from './lib/validate.mjs';
import { renderCard, renderPreview } from './lib/render.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER } from './lib/papers.mjs';
import { FOLDS, DEFAULT_FOLD, layout, foldGuide } from './lib/layout.mjs';
import { OCCASION_IDS } from './lib/occasions.mjs';
import { langDir } from './lib/text.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `greetingcard-md ${VERSION}: write a greeting in Markdown, print a folded card

Usage:
  greetingcard-md validate <card.md>
  greetingcard-md render   <card.md> [--theme <id>] [--fold half|quarter] [--paper a4|letter] [--out card.html]
  greetingcard-md preview  <card.md> [--themes a,b,c] [--fold half|quarter] [--paper a4|letter] [--out previews.html]
  greetingcard-md pdf      <card.html> [--out card.pdf]      (needs Playwright)
  greetingcard-md themes [--json]
  greetingcard-md help | --version

Themes:    ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Folds:     half (two pages, double-sided), quarter (one page, one side). Default ${DEFAULT_FOLD}.
Paper:     ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER})
Occasions: ${OCCASION_IDS.join(', ')}
Options:
  --no-marks      Leave out the small fold marks in the sheet margin.
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'no-marks', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readCard(file) {
  if (!file) throw new UsageError('Missing the card file (a Markdown file with front matter).');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  return parseCard(text);
}

/** Read, validate and print warnings; throw with every error listed. */
function checked(file) {
  const card = readCard(file);
  const { errors, warnings } = validate(card);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return card;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: birthday.md -> birthday.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.(md|markdown)$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  const marks = !args['no-marks'];
  switch (cmd) {
    case 'validate': {
      checked(file);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'render': {
      const card = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || card.data.theme || DEFAULT_THEME;
      const fold = option(args.fold, FOLDS, 'fold') || card.data.fold || DEFAULT_FOLD;
      const paper = option(args.paper, PAPER_IDS, 'paper') || card.data.paper || DEFAULT_PAPER;
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      write(out, renderCard(card, { theme, fold, paper, marks, webfonts }));
      const L = layout(fold, paper, langDir(card.data.lang || 'en') === 'rtl');
      process.stdout.write(
        `wrote ${out}: theme ${theme}, ${fold}-fold, ${PAPERS[paper].label} ${L.orientation}, ${L.sheets.length} page${L.sheets.length === 1 ? '' : 's'}\n`,
      );
      for (const step of foldGuide(fold, L.rtl)) process.stdout.write(`  - ${step}\n`);
      return;
    }
    case 'preview': {
      const card = checked(file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS.slice(0, 3);
      if (!themes.length) throw new UsageError('--themes needs at least one theme id.');
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const fold = option(args.fold, FOLDS, 'fold');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(card, { themes, fold, paper, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
