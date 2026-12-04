// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import botanica from './botanica.mjs';
import riso from './riso.mjs';
import washi from './washi.mjs';
import deco from './deco.mjs';
import collage from './collage.mjs';

export const THEMES = Object.fromEntries([botanica, riso, washi, deco, collage].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'botanica';
