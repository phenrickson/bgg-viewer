/**
 * PROTOTYPE — the simple layer of Explore: the handful of questions most people ask, as
 * patches on the same `Scope` the full rail edits. The vocabulary is Discover's
 * (`discover/dials.ts`) where it has one, so the site keeps one set of words for players,
 * play time, weight and type.
 *
 * `isSimple` says whether a scope can be shown with only these controls. A link that carries
 * anything else (a designer, a rating window, a lasso) opens the advanced layer instead, so a
 * filter is never applied out of sight.
 */
import { DEFAULT_SCOPE, COMPLEXITY_BANDS, type Scope } from '$lib/catalog/scope';
import { PLAYER_CHIPS, PLAYTIME_CHIPS, CATEGORY_CHIPS } from '$lib/discover/dials';

export { PLAYER_CHIPS, PLAYTIME_CHIPS, CATEGORY_CHIPS, COMPLEXITY_BANDS };

const THIS_YEAR = new Date().getFullYear();

/** Eras, newest first. PLACEHOLDER labels (Phil). */
export const ERA_CHIPS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Last 3 years', min: THIS_YEAR - 3, max: null },
  { label: '2010s', min: 2010, max: 2019 },
  { label: '2000s', min: 2000, max: 2009 },
  { label: '1990s', min: 1990, max: 1999 },
  { label: 'Before 1990', min: null, max: 1989 }
];

export const eraOf = (s: Scope) => ERA_CHIPS.find((e) => e.min === s.yearMin && e.max === s.yearMax) ?? null;
export const playtimeOf = (s: Scope) =>
  PLAYTIME_CHIPS.find((c) => c.min === s.playtimeMin && c.max === s.playtimeMax) ?? null;

/** Fields the simple layer leaves alone, because it doesn't show them. */
const HIDDEN: (keyof Scope)[] = [
  'weightMin', 'weightMax', 'ratingMin', 'ratingMax', 'usersRatedMin', 'usersRatedMax', 'geekMin',
  'geekMax', 'players', 'recommendedAt', 'designers', 'artists', 'publishers', 'families',
  'rankedOnly', 'hurdleMin', 'lasso'
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Can this scope be shown, whole, by the simple layer? */
export function isSimple(s: Scope): boolean {
  if (HIDDEN.some((k) => !same(s[k], DEFAULT_SCOPE[k]))) return false;
  if (s.bestAt != null && !PLAYER_CHIPS.some((c) => c.bestAt === s.bestAt)) return false;
  if ((s.playtimeMin != null || s.playtimeMax != null) && !playtimeOf(s)) return false;
  if ((s.yearMin != null || s.yearMax != null) && !eraOf(s)) return false;
  const types = new Set(CATEGORY_CHIPS.map((c) => `${c.field}:${c.value}`));
  return [...s.categories.map((v) => `categories:${v}`), ...s.mechanics.map((v) => `mechanics:${v}`)].every((k) =>
    types.has(k)
  );
}

/** Clear what the simple layer shows; keep the universe. */
export function clearSimple(s: Scope): Scope {
  return { ...DEFAULT_SCOPE, universe: s.universe, q: '' };
}

/** The part of a scope the simple layer can show: what Advanced → Simple keeps. */
export function toSimple(s: Scope): Scope {
  const out: Scope = { ...s };
  for (const k of HIDDEN) (out as unknown as Record<string, unknown>)[k] = DEFAULT_SCOPE[k];
  if (out.bestAt != null && !PLAYER_CHIPS.some((c) => c.bestAt === out.bestAt)) out.bestAt = null;
  if (!playtimeOf(out)) Object.assign(out, { playtimeMin: null, playtimeMax: null });
  if (!eraOf(out)) Object.assign(out, { yearMin: null, yearMax: null });
  const has = (field: 'categories' | 'mechanics', v: string) => CATEGORY_CHIPS.some((c) => c.field === field && c.value === v);
  out.categories = out.categories.filter((v) => has('categories', v));
  out.mechanics = out.mechanics.filter((v) => has('mechanics', v));
  return out;
}
