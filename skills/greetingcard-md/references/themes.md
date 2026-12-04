# Themes

Five themes. Each has its own type, layout and way of drawing the cover ornament. All five work on both folds and both papers.

Pick with `theme:` in the front matter, or `--theme` on the command line. `node ENGINE preview card.md --themes a,b,c` shows the cover and the message page in each.

| Theme | Looks like | Type | Good for |
| --- | --- | --- | --- |
| `botanica` | Letterpress botanical. Two inks (bottle green and rose), engraved leaves with fine hatching, a double rule with leaf corners. | IM Fell English | Thank-you, birthday, sympathy, anything warm. |
| `riso` | Bold riso pop. Overprinting pink, blue and yellow, halftone dots, a misregistered outline, a flooded colour band. | Bagel Fat One, Bricolage Grotesque | Birthday, congratulations, new baby, anything loud. |
| `washi` | Minimal Japanese. Sumi ink on white, a vertical headline, one vermilion seal, a great deal of empty space. | Shippori Mincho | Thank-you, sympathy, new baby, quiet notes. Works well for Japanese and Chinese text. |
| `deco` | Art deco. Gold on deep navy, a sunburst medallion, chamfered frames, tall display capitals. | Limelight, Josefin Sans | Anniversary, congratulations, sympathy, formal notes. |
| `collage` | Hand-cut paper. Scissor-cut shapes with white edges and soft shadows, a taped-on headline label. | Caprasimo, Figtree | Holiday, birthday, new baby, anything playful. |

## Notes

- `deco` and `riso` flood the cover with ink. Printing them uses more ink than the others.
- `washi` sets the front headline vertically. Arabic, Hebrew, Persian and Urdu headlines stay horizontal.
- The occasion label above the headline appears in English cards only.
- Themes load their fonts from Google Fonts. Offline, they fall back to local serif and sans-serif fonts.
- The ornament is drawn by the theme from the occasion. There are no stock photos.
