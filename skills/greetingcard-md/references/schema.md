# Card file

A card is one Markdown file. It has two parts: front matter, then the inside message.

```markdown
---
occasion: thank-you
headline: Thank you, Pablo!
subhead: For the ladder, the lasagne and the great big heart
back: Printed on the kitchen table by Dee and Okafor
fold: half
paper: letter
theme: riso
lang: en
---

# You saved moving day

We had a sofa that would not fit.

~ Dee and Okafor
```

The public JSON Schema for the front matter is [schema.json](../schema.json).

## Front matter

Write `key: value` lines between two lines of `---`. Quotes are optional. A line that starts with `#` is a comment. Every value is plain text.

| Setting | Required | Limit | What it does |
| --- | --- | --- | --- |
| `headline` | yes | 60 characters | The big words on the front. |
| `subhead` | no | 80 characters | One line under the headline. |
| `back` | no | 100 characters | The credit line on the back. |
| `occasion` | no | one of the list below | Picks the cover ornament. Default `general`. |
| `art` | no | one of the list below | Uses another ornament than the occasion's own. |
| `fold` | no | `half` or `quarter` | Default `half`. |
| `paper` | no | `a4` or `letter` | Default `a4`. |
| `theme` | no | see [themes.md](themes.md) | Default `botanica`. |
| `lang` | no | a language tag | Default `en`. Arabic, Hebrew, Persian and Urdu mirror the card. |

An unknown setting is an error, so a typo does not pass quietly.

Occasions and their ornaments: `birthday` (balloons), `thank-you` (bloom), `new-baby` (moon), `sympathy` (sprig), `holiday` (pine), `congratulations` (burst), `love` (hearts), `general` (bloom).

`art` takes: `balloons`, `bloom`, `moon`, `sprig`, `pine`, `burst`, `hearts`.

## The message

Everything under the front matter is the inside message. It is required, and it holds up to 2400 characters.

| Write | You get |
| --- | --- |
| A blank line | A new paragraph. |
| A single line break | A line break, so verse keeps its lines. |
| `# Dear Sam` | A heading. |
| `> quoted words` | A quote. |
| `- item` | A list item. |
| `* * *` | A small ornament between parts. |
| `**bold**`, `*italic*` | Bold and italic. |
| `~ With love, Sam` | The signature, set apart. |
| `+++` on its own line | Splits the message: text before it goes on the left inside page, text after it on the right. |

Without `+++`, the whole message goes on the right inside page and the left page shows ornament only.

Raw HTML is not allowed. Angle brackets show as plain text.

## Fold and paper

**Half-fold.** One landscape sheet, two pages, printed on both sides.

- Page 1 (outside): back on the left, front on the right.
- Page 2 (inside): the page behind the cover on the left, the message page on the right.
- Print double-sided with "flip on short edge".

**Quarter-fold.** One portrait sheet, one page, printed on one side.

- The bottom row holds the back (left) and the front (right), upright.
- The top row holds the two inside pages, turned 180 degrees.
- Fold the top half back, then fold the left half back. The cover is bottom right.

Right-to-left languages mirror both layouts, so the card opens from the right.

A page holds about 190 words on a half-fold and about 95 on a quarter-fold before the text shrinks. The validator warns before that point.

Every panel keeps a 10 mm border, because home printers cannot print to the paper's edge. Small tick marks in the margin show where to fold.
