# greetingcard-md

[![CI](https://github.com/isatimur/greetingcard-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/greetingcard-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/greetingcard-md)](https://github.com/isatimur/greetingcard-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/greetingcard-md/)

Write a greeting in Markdown and print a folded card at home.

![A quarter-fold card on one portrait sheet: back and front upright, the two inside pages turned upside down](site/shots/sheet-quarter.jpg)

greetingcard-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/greetingcard-md/

## What it does

- Reads a Markdown file: front matter for the occasion, the front headline and the back credit line, then the inside message.
- Renders one HTML file you print. A half-fold card uses one sheet printed on both sides. A quarter-fold card uses one side of one sheet, with the top row turned 180 degrees so it reads right once folded.
- Draws the front art itself, in the theme's style. No stock photos.
- Works on A4 and US Letter. Keeps a 10 mm border and prints small fold marks.
- Ships five themes. Escapes all user text. Mirrors the card for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/greetingcard-md
/plugin install greetingcard-md@greetingcard-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/greetingcard-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/greetingcard-md render card.md --out card.html
```

## Ask your agent

> Make a thank-you card for Pablo. He lent us a ladder on moving day.

The skill will:

1. Ask for the words, the occasion, the paper and the fold.
2. Write a card file next to your notes and validate it.
3. Show your card in three themes, so you can pick one.
4. Render the page, open it, and tell you how to print and fold it.

The skill never invents names, dates or memories.

## A card file

```markdown
---
occasion: birthday
headline: Happy Birthday, Marguerite
back: Folded and inked by the Hollis family
fold: half
paper: a4
theme: botanica
---

# Dear Marguerite

Another year, another row of sweet peas that beat the fence.

~ With love, Tom and Ines
```

Every setting and every Markdown rule is in [skills/greetingcard-md/references/schema.md](skills/greetingcard-md/references/schema.md).

## Themes

| | |
| --- | --- |
| ![botanica cover](site/shots/botanica.jpg) **botanica**: letterpress botanical | ![riso cover](site/shots/riso.jpg) **riso**: bold riso pop |
| ![washi cover](site/shots/washi.jpg) **washi**: minimal Japanese | ![deco cover](site/shots/deco.jpg) **deco**: art deco gold on navy |
| ![collage cover](site/shots/collage.jpg) **collage**: hand-cut paper | |

More in [skills/greetingcard-md/references/themes.md](skills/greetingcard-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/greetingcard-md.mjs <command>`.

```text
greetingcard-md validate <card.md>
greetingcard-md render   <card.md> [--theme botanica|riso|washi|deco|collage] [--fold half|quarter] [--paper a4|letter] [--out card.html]
greetingcard-md preview  <card.md> [--themes a,b,c] [--out previews.html]
greetingcard-md pdf      <card.html> [--out card.pdf]    # only when Playwright is installed
greetingcard-md themes
```

Examples are in [examples/](examples/). Every person and house in them is made up.

## Develop

```bash
npm test             # engine, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper x fold: page count, panels, fold marks (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
