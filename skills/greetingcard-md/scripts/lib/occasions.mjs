// Occasions and hero ornaments. The occasion picks the default hero; the `art`
// field can pick another. Every theme draws every hero in its own style.

export const OCCASIONS = {
  birthday: { label: 'Birthday', hero: 'balloons' },
  'thank-you': { label: 'Thank you', hero: 'bloom' },
  'new-baby': { label: 'New baby', hero: 'moon' },
  sympathy: { label: 'Sympathy', hero: 'sprig' },
  holiday: { label: 'Holiday', hero: 'pine' },
  congratulations: { label: 'Congratulations', hero: 'burst' },
  love: { label: 'Love', hero: 'hearts' },
  general: { label: 'Any occasion', hero: 'bloom' },
};
export const OCCASION_IDS = Object.keys(OCCASIONS);
export const DEFAULT_OCCASION = 'general';

export const HEROES = ['balloons', 'bloom', 'moon', 'sprig', 'pine', 'burst', 'hearts'];

export function heroFor(occasion, art) {
  return art || OCCASIONS[occasion]?.hero || 'bloom';
}
