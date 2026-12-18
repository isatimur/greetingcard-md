---
name: greetingcard-md
description: Turn a greeting written in Markdown into a folded card the user prints at home on A4 or US Letter. One HTML file holds a half-fold card (one sheet, both sides) or a quarter-fold card (one sheet, one side) with a themed front, an inside message and a back credit line. Use when the user wants a birthday, thank-you, new-baby, sympathy, holiday or other greeting card, or asks to print a card at home.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/greetingcard-md/
  repository: https://github.com/isatimur/greetingcard-md
---

# greetingcard-md

Turn the user's greeting into one folded card. The user writes the words. You set up the file, pick a theme with them, and render one HTML page they print and fold.

A card file is Markdown with front matter. The front matter sets the occasion, the front headline and the back credit line. The text below it is the inside message.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/greetingcard-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/greetingcard-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/greetingcard-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/greetingcard-md.mjs`.

## Rules

- **Never invent facts.** Use only the names, dates, places and memories the user gives. Ask for what is missing.
- **Keep the user's words.** Fix spelling and tidy the layout. Do not add verses, quotes, slogans or sentiment. If the user has no words yet, offer two short drafts that use only what they told you, and let them choose.
- **Keep the user's files.** Do not overwrite or delete their notes.
- **Be gentle with sympathy cards.** Keep them short and plain. Pick a quiet theme (`washi`, `botanica` or `deco`). Do not joke.
- Write the card in the user's language. Set `lang` so Arabic, Hebrew, Persian and Urdu read right to left. Those cards mirror the fold so they open from the right.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet:

- the occasion (birthday, thank-you, new-baby, sympathy, holiday, congratulations, love, general);
- the front headline, and an optional line under it;
- the inside message, in the user's words;
- an optional credit line for the back;
- the paper (A4 or US Letter) and the fold.

Explain the fold in one line. **Half-fold** is the classic card: one sheet printed on both sides, folded once. It needs a double-sided printer, or two passes. **Quarter-fold** prints on one side of one sheet and folds twice. It is smaller and works on any printer.

If the user says "no questions", take the defaults: theme `botanica`, fold `half`, paper `a4`, occasion `general`, no credit line. Say which defaults you took.

### 2. Write the card file

Write `card.md` next to the user's notes. Every setting is in [references/schema.md](references/schema.md).

```markdown
---
occasion: birthday
headline: Happy Birthday, Marguerite
subhead: Seventy-two and still the best gardener on Alder Lane
back: Folded and inked by the Hollis family
fold: half
paper: a4
---

# Dear Marguerite

Another year, another row of sweet peas that beat the fence.

~ With love, Tom and Ines
```

In the message: a blank line starts a paragraph, a single line break stays a line break (so verse works), `#` makes a heading, `>` a quote, `- ` a list, `* * *` an ornament, `**bold**` and `*italic*` work, and a line that starts with `~` is the signature. A line with only `+++` splits the message across both inside pages; without it the message sits on the right-hand page.

### 3. Validate

```bash
node "ENGINE" validate card.md
```

Fix every error and run it again. Read the warnings too: a page with too many words shrinks its text.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. Each preview shows the cover and the message page. The five themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview card.md --themes botanica,riso,deco --out card-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows. Pick three that suit the occasion. If the user wants to see the others, run it again.

### 5. Render and open

```bash
node "ENGINE" render card.md --theme botanica --fold half --paper a4 --out card.html
```

The command prints the steps to print and fold. Pass them on to the user. Open `card.html`. The page also shows the steps above the sheets, and hides them when printing.

To print:

- **Half-fold:** print both pages, double-sided, "flip on short edge". Scale 100%, margins "None", "Background graphics" on. If the inside comes out upside down, print again with "flip on long edge". Test on scrap paper first.
- **Quarter-fold:** print the one page on one side. Fold the top half back, away from you. Then fold the left half back. The cover is bottom right. The top row prints upside down on purpose.

Small tick marks in the margin show the fold lines. `--no-marks` leaves them out. Home printers cannot print to the edge, so every panel keeps a 10 mm border on purpose.

`node "ENGINE" pdf card.html --out card.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

## Report back

Tell the user the output path, the theme, the fold and the paper, and any warnings. Give the print and fold steps in two or three lines. Keep it short.

## Troubleshooting

- **Text looks small.** The message is long, so the text shrank to fit. Cut some words, split it with `+++`, or use `fold: half`.
- **The inside is upside down.** Print again with "flip on long edge" instead of "flip on short edge".
- **The fold lines do not meet the print.** Turn off "fit to page" and "scale to fit". Use scale 100%.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past greetingcard-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/greetingcard-md.

- `envelope-md`, when the cards go out in addressed envelopes: `/plugin install envelope-md@artifacts`
- `postcard-md`, when a postcard fits better than a folded card: `/plugin install postcard-md@artifacts`
- `voucher-md`, when a gift voucher goes inside the card: `/plugin install voucher-md@artifacts`
