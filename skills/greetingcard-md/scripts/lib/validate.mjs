// Validate a parsed card: { data, body }. Zero dependencies. This mirrors
// schema/greetingcard-md.schema.json (the front matter), and test/engine.test.mjs
// keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { FOLDS } from './layout.mjs';
import { OCCASION_IDS, HEROES } from './occasions.mjs';
import { splitPages } from './markdown.mjs';
import { charCount } from './text.mjs';

export const LIMITS = { headline: 60, subhead: 80, back: 100 };
export const BODY_LIMIT = 2400;
export const REQUIRED = ['headline'];
export const FIELDS = ['occasion', 'headline', 'subhead', 'back', 'fold', 'paper', 'theme', 'lang', 'art'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
// Rough room for one inside page before the text shrinks below a comfortable size.
const PAGE_WORDS = { half: 190, quarter: 95 };

const wordCount = (s) => (String(s).match(/\S+/g) || []).length;

/** Check a card. Returns { errors, warnings }; errors block rendering. */
export function validate(card) {
  const errors = [...(card?.errors || [])];
  const warnings = [];
  const data = card?.data;
  const body = card?.body ?? '';
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { errors: errors.length ? errors : ['the card has no front matter'], warnings };
  }
  for (const key of Object.keys(data)) {
    if (!FIELDS.includes(key)) errors.push(`unknown setting "${key}" (allowed: ${FIELDS.join(', ')})`);
  }
  for (const key of REQUIRED) {
    if (typeof data[key] !== 'string' || data[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of FIELDS) {
    if (data[key] !== undefined && typeof data[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof data[key] === 'string' && charCount(data[key]) > max) {
      errors.push(`"${key}" has ${charCount(data[key])} characters; the limit is ${max}`);
    }
  }
  const enums = { occasion: OCCASION_IDS, fold: FOLDS, paper: PAPER_IDS, theme: THEME_IDS, art: HEROES };
  for (const [key, list] of Object.entries(enums)) {
    if (typeof data[key] === 'string' && data[key] !== '' && !list.includes(data[key])) {
      errors.push(`"${key}" is "${data[key]}"; use one of: ${list.join(', ')}`);
    }
  }
  if (typeof data.lang === 'string' && data.lang !== '' && !LANG.test(data.lang)) {
    errors.push(`"lang" is "${data.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  }
  if (body.trim() === '') errors.push('the inside message is empty: write it below the front matter');
  if (charCount(body) > BODY_LIMIT) errors.push(`the message has ${charCount(body)} characters; the limit is ${BODY_LIMIT}`);
  const pages = splitPages(body);
  if (pages.length > 2) errors.push('the message has more than one "+++" line; a card has two inside pages, so use at most one');
  else {
    const fold = FOLDS.includes(data.fold) ? data.fold : 'half';
    pages.forEach((p, i) => {
      if (wordCount(p) > PAGE_WORDS[fold]) {
        warnings.push(
          `inside page ${pages.length === 2 ? i + 1 : 2} has ${wordCount(p)} words; a ${fold}-fold page holds about ${PAGE_WORDS[fold]} before the text shrinks. Shorten it${fold === 'quarter' ? ' or use fold: half' : ''}.`,
        );
      }
    });
  }
  return { errors, warnings };
}
