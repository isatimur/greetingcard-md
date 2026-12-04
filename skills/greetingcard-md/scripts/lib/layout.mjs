// Sheet geometry: where each panel of the card sits on the paper, and which
// way up it prints. All numbers are millimetres.
//
// Panel names follow the order a reader meets them:
//   front     the cover
//   inside-1  the page behind the cover
//   inside-2  the facing page (the message goes here by default)
//   back      the back cover
//
// Half-fold: a landscape sheet, printed on both sides.
//   side 1 (outside)  [ back     | front    ]
//   side 2 (inside)   [ inside-1 | inside-2 ]   print double-sided, flip on the short edge
//
// Quarter-fold: a portrait sheet, printed on one side only.
//   top row (turned 180 degrees)  [ inside-2 | inside-1 ]
//   bottom row (upright)          [ back     | front    ]
//   fold the top half back, then fold the left half back; the front is bottom right.
//
// Right-to-left languages open from the other side, so every sheet is mirrored.

import { PAPERS } from './papers.mjs';

export const FOLDS = ['half', 'quarter'];
export const DEFAULT_FOLD = 'half';
/** Paper left empty around every panel's art. Home printers cannot print closer to an edge. */
export const INSET = 10;
/** Fold tick marks sit this far from the sheet edge, inside the empty margin. */
export const MARK_FROM = 6.5;
export const MARK_LEN = 3;

const ROLES = ['front', 'back', 'inside-1', 'inside-2'];

function mirror(rows) {
  return rows.map((r) => [...r].reverse());
}

/** Rows of panel roles, [role, rotation] per cell. */
function cells(fold, rtl) {
  if (fold === 'half') {
    const outside = [[['back', 0], ['front', 0]]];
    const inside = [[['inside-1', 0], ['inside-2', 0]]];
    return rtl ? [mirror(outside), mirror(inside)] : [outside, inside];
  }
  const sheet = [
    [['inside-2', 180], ['inside-1', 180]],
    [['back', 0], ['front', 0]],
  ];
  return [rtl ? mirror(sheet) : sheet];
}

/** Everything the renderer and the print check need to know about a fold on a paper. */
export function layout(fold, paperId, rtl = false) {
  const paper = PAPERS[paperId];
  if (!paper) throw new Error(`unknown paper "${paperId}"`);
  if (!FOLDS.includes(fold)) throw new Error(`unknown fold "${fold}"; use one of: ${FOLDS.join(', ')}`);
  const half = fold === 'half';
  const sheetW = half ? paper.h : paper.w;
  const sheetH = half ? paper.w : paper.h;
  const panelW = sheetW / 2;
  const panelH = half ? sheetH : sheetH / 2;
  const names = half ? [['outside', 'Side 1: outside'], ['inside', 'Side 2: inside']] : [['sheet', 'One side only']];
  const sheets = cells(fold, rtl).map((rows, i) => {
    const panels = [];
    rows.forEach((row, r) =>
      row.forEach(([role, rot], c) => panels.push({ role, rot, col: c, row: r, x: c * panelW, y: r * panelH, w: panelW, h: panelH })),
    );
    const marks = [{ axis: 'x', at: panelW }];
    if (!half) marks.push({ axis: 'y', at: panelH });
    return { id: names[i][0], title: names[i][1], panels, marks };
  });
  return {
    fold,
    paper: paperId,
    rtl,
    orientation: half ? 'landscape' : 'portrait',
    sheetW,
    sheetH,
    panelW,
    panelH,
    plateW: panelW - 2 * INSET,
    plateH: panelH - 2 * INSET,
    sheets,
  };
}

/** Plain steps that tell a person how to print and fold. */
export function foldGuide(fold, rtl = false) {
  if (fold === 'half') {
    return [
      'Print both pages on one sheet, double-sided. Choose "flip on short edge". Turn off "fit to page".',
      'If the inside prints upside down, print again with "flip on long edge".',
      'Fold the sheet in half along the centre line, with the cover on the outside.',
      rtl ? 'The cover is on the left. The card opens from the right.' : 'The cover is on the right. The card opens from the left.',
    ];
  }
  return [
    'Print the page on one side of one sheet. Turn off "fit to page".',
    'Fold the top half back, away from you, so the print stays on the outside. Crease it.',
    rtl
      ? 'Fold the right half back, away from you. Crease it. The cover is bottom left.'
      : 'Fold the left half back, away from you. Crease it. The cover is bottom right.',
    'The top row prints upside down on purpose. It reads right once the card is folded.',
  ];
}

export { ROLES };
