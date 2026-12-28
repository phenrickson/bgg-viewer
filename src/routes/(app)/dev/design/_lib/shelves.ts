/**
 * PROTOTYPE (design exploration, not product code). Shelves: a titled row of games, each one
 * an Explore question (a `Scope`) plus an order. Because a shelf is a scope, "See all" opens
 * exactly that set in Explore, and nothing about a shelf needs its own data path.
 *
 * Which shelves show varies by a seed (the day, by default): a few fixed anchors, then a draw
 * from families of recipes (a mechanic, a player count, a decade, a designer...), at most one
 * or two per family so a page never turns into six mechanic rows.
 */
import { DEFAULT_SCOPE, toWhere, type Scope } from '$lib/catalog/scope';
import { exploreHref } from '$lib/map/route';

export type Order = 'geek' | 'rating' | 'popular' | 'newest' | 'heavy' | 'light' | 'oldest';
export type Family = 'anchor' | 'year' | 'decade' | 'players' | 'mechanic' | 'category' | 'designer' | 'time' | 'weight' | 'gems' | 'yours';
export type Section = 'When' | 'How you play' | "What's in it" | 'Who made it';

export type Shelf = {
  id: string;
  family: Family;
  section: Section;
  title: string;
  /** One short line: why these games are together. */
  why: string;
  scope: Partial<Scope>;
  order: Order;
  /** Extra SQL a scope can't say (hidden gems' popularity cap). */
  extra?: string;
};

export type ShelfGame = {
  game_id: number;
  name: string;
  year_published: number | null;
  thumbnail: string | null;
  geek_rating: number | null;
  average_rating: number | null;
  average_weight: number | null;
  users_rated: number | null;
};

const ORDER_SQL: Record<Order, string> = {
  geek: 'c.geek_rating DESC NULLS LAST',
  rating: 'c.average_rating DESC NULLS LAST',
  popular: 'c.users_rated DESC NULLS LAST',
  newest: 'c.year_published DESC NULLS LAST, c.geek_rating DESC NULLS LAST',
  heavy: 'c.average_weight DESC NULLS LAST',
  light: 'c.average_weight ASC NULLS LAST, c.geek_rating DESC NULLS LAST',
  oldest: 'c.year_published ASC NULLS LAST'
};

export const scopeOf = (s: Shelf): Scope => ({ ...DEFAULT_SCOPE, ...s.scope });
export const whereOf = (s: Shelf): string => [toWhere(scopeOf(s)), s.extra].filter(Boolean).join(' AND ');
export const seeAllHref = (s: Shelf): string => exploreHref(scopeOf(s));

/** `wrap` narrows the shelf further (the collection filter), without the recipe knowing. */
export function shelfSql(s: Shelf, limit = 24, wrap: (where: string) => string = (w) => w): string {
  return `SELECT c.game_id, c.name, c.year_published, t.thumbnail, c.geek_rating, c.average_rating,
       c.average_weight, c.users_rated
FROM catalog c LEFT JOIN thumbnails t USING (game_id)
WHERE ${wrap(whereOf(s))}
ORDER BY ${ORDER_SQL[s.order]}, c.game_id
LIMIT ${limit}`;
}

export const toShelfGame = (r: Record<string, unknown>): ShelfGame => ({
  game_id: Number(r.game_id),
  name: String(r.name),
  year_published: r.year_published == null ? null : Number(r.year_published),
  thumbnail: (r.thumbnail as string | null) ?? null,
  geek_rating: r.geek_rating == null ? null : Number(r.geek_rating),
  average_rating: r.average_rating == null ? null : Number(r.average_rating),
  average_weight: r.average_weight == null ? null : Number(r.average_weight),
  users_rated: r.users_rated == null ? null : Number(r.users_rated)
});

// --- The recipes ----------------------------------------------------------------------------

const THIS_YEAR = new Date().getFullYear();

/** Mechanics and categories with enough good games to fill a shelf, picked by hand. */
const MECHANICS = [
  'Worker Placement', 'Deck, Bag, and Pool Building', 'Cooperative Game', 'Tile Placement', 'Area Majority / Influence',
  'Open Drafting', 'Closed Drafting', 'Push Your Luck', 'Trick-taking', 'Roll / Spin and Move', 'Hand Management',
  'Network and Route Building', 'Auction / Bidding', 'Deduction', 'Legacy Game', 'Solo / Solitaire Game',
  'Hidden Roles', 'Pattern Building', 'Dice Rolling', 'Campaign / Battle Card Driven'
];
const CATEGORIES = [
  'Economic', 'Fantasy', 'Science Fiction', 'Wargame', 'Party Game', 'Abstract Strategy', 'Animals', 'Trains',
  'Civilization', 'Exploration', 'Horror', 'Medieval', 'Ancient', 'Nautical', 'Space Exploration', 'Farming',
  'Murder / Mystery', 'Puzzle', 'Word Game', 'City Building'
];
const DESIGNERS = [
  'Uwe Rosenberg', 'Reiner Knizia', 'Stefan Feld', 'Vital Lacerda', 'Martin Wallace', 'Bruno Cathala',
  'Alexander Pfister', 'Wolfgang Kramer', 'Antoine Bauza', 'Vlaada Chvátil', 'Matt Leacock', 'Shem Phillips',
  'Elizabeth Hargrave', 'Cole Wehrle', 'Mac Gerdts', 'Friedemann Friese'
];
const PLAYERS: [number, string][] = [
  [1, 'Best solo'], [2, 'Best with two'], [3, 'Best with three'], [4, 'Best with four'], [5, 'Best with five'], [6, 'Best with six or more']
];

/** Anchors: always there, always first. */
export const ANCHORS: Shelf[] = [
  {
    id: 'anchor-year', family: 'anchor', section: 'When', title: `Best of ${THIS_YEAR - 1}`,
    why: `The highest geek ratings among last year's games.`,
    scope: { yearMin: THIS_YEAR - 1, yearMax: THIS_YEAR - 1 }, order: 'geek'
  },
  {
    id: 'anchor-new', family: 'anchor', section: 'When', title: `New this year`,
    why: `${THIS_YEAR}'s games with the most ratings so far: still being rated.`,
    scope: { yearMin: THIS_YEAR, yearMax: THIS_YEAR }, order: 'popular'
  }
];

/**
 * Collection mode's own shelves: questions that only make sense of a shelf you own. Its
 * anchors replace the catalog's, and the rest join the draw. The collection holds only game
 * IDs, so these use the catalog's columns (no plays, no personal ratings yet).
 */
export const COLLECTION_ANCHORS: Shelf[] = [
  { id: 'yours-best', family: 'anchor', section: 'When', title: 'The best on your shelf', why: 'Your games with the highest geek ratings.', scope: {}, order: 'geek' },
  { id: 'yours-new', family: 'anchor', section: 'When', title: 'Your newest', why: 'The most recent games you own.', scope: {}, order: 'newest' }
];
const COLLECTION_POOL: Shelf[] = [
  { id: 'yours-heavy', family: 'yours', section: 'How you play', title: 'Your heaviest', why: 'For when the table is up for a long one.', scope: {}, order: 'heavy' },
  { id: 'yours-light', family: 'yours', section: 'How you play', title: 'Easiest to teach', why: 'Your lightest games, best first.', scope: {}, order: 'light' },
  { id: 'yours-quick', family: 'yours', section: 'How you play', title: 'On the table in no time', why: 'Yours that play in 30 minutes or less.', scope: { playtimeMax: 30 }, order: 'geek' },
  { id: 'yours-old', family: 'yours', section: 'When', title: 'Oldest on your shelf', why: 'The longest-published games you own.', scope: {}, order: 'oldest' },
  { id: 'yours-popular', family: 'yours', section: 'How you play', title: 'Everyone knows these', why: 'Your games with the most ratings: easy to get to the table.', scope: {}, order: 'popular' }
];

export function pool(): Shelf[] {
  const out: Shelf[] = [];
  for (let y = THIS_YEAR - 2; y >= 2005; y--)
    out.push({ id: `year-${y}`, family: 'year', section: 'When', title: `Best of ${y}`, why: `The top geek ratings from ${y}.`, scope: { yearMin: y, yearMax: y }, order: 'geek' });
  for (const d of [1980, 1990, 2000, 2010])
    out.push({ id: `decade-${d}`, family: 'decade', section: 'When', title: `Classics of the ${d}s`, why: `Still among the best rated, decades on.`, scope: { yearMin: d, yearMax: d + 9 }, order: 'geek' });
  for (const [n, title] of PLAYERS)
    out.push({ id: `players-${n}`, family: 'players', section: 'How you play', title, why: `Games players vote best at ${n}${n === 6 ? '+' : ''}.`, scope: { bestAt: n }, order: 'geek' });
  out.push(
    { id: 'time-30', family: 'time', section: 'How you play', title: 'Done in half an hour', why: 'Highly rated games that play in 30 minutes or less.', scope: { playtimeMax: 30 }, order: 'geek' },
    { id: 'time-long', family: 'time', section: 'How you play', title: 'Clear the evening', why: 'Three hours and up, at their best.', scope: { playtimeMin: 180 }, order: 'geek' },
    { id: 'weight-light', family: 'weight', section: 'How you play', title: 'Easy to teach', why: 'Light games with the best ratings.', scope: { weightBands: [1] }, order: 'geek' },
    { id: 'weight-heavy', family: 'weight', section: 'How you play', title: 'Heavy hitters', why: 'The best of the heaviest games.', scope: { weightBands: [5] }, order: 'geek' },
    {
      id: 'gems', family: 'gems', section: 'How you play', title: 'Hidden gems', why: 'Rated 7.5 and up by fewer than 2,000 people.',
      scope: { ratingMin: 7.5, usersRatedMin: 300, usersRatedMax: 2000 }, order: 'rating'
    }
  );
  for (const m of MECHANICS)
    out.push({ id: `mech-${m}`, family: 'mechanic', section: "What's in it", title: `Best ${m.toLowerCase().replace(' / ', ' and ')}`, why: `Top-rated games with ${m}.`, scope: { mechanics: [m] }, order: 'geek' });
  for (const c of CATEGORIES)
    out.push({ id: `cat-${c}`, family: 'category', section: "What's in it", title: `${c}`, why: `The best-rated ${c.toLowerCase()} games.`, scope: { categories: [c] }, order: 'geek' });
  for (const d of DESIGNERS)
    out.push({ id: `des-${d}`, family: 'designer', section: 'Who made it', title: `From ${d}`, why: `${d}'s best-rated games.`, scope: { designers: [d] }, order: 'geek' });
  return out;
}

/** How many of each family a page draws. */
const PER_FAMILY: Partial<Record<Family, number>> = { year: 1, decade: 1, players: 1, mechanic: 2, category: 2, designer: 2, time: 1, weight: 1, gems: 1, yours: 3 };

/** A small seeded generator (mulberry32), so a seed always draws the same page. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function daySeed(d = new Date()): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/** A fresh draw: what a visit without `?seed=` gets. */
export const newSeed = () => Math.floor(Math.random() * 1e9);

/**
 * Shelves shown on recent visits, kept in the browser (no account needed). The draw puts
 * them last in line, so a new visit leads with shelves you haven't just seen.
 */
const RECENT_KEY = 'browse:recent';
export function recentShelves(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
export function rememberShelves(ids: string[], keep = 30) {
  try {
    const prev = [...recentShelves()].filter((id) => !ids.includes(id));
    localStorage.setItem(RECENT_KEY, JSON.stringify([...ids, ...prev].slice(0, keep)));
  } catch {
    // storage off: every visit is just a fresh draw
  }
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A seed's draw: anchors, then families interleaved so neighbours differ. A pure function of
 * the seed (and the mode), so a link or a reload always shows the same page. `collection`
 * swaps in the collection anchors and adds its own shelves to the pool.
 */
export function draw(seed: number, opts: { collection?: boolean } = {}): Shelf[] {
  const rand = rng(seed);
  const byFamily = new Map<Family, Shelf[]>();
  for (const s of shuffle(opts.collection ? [...COLLECTION_POOL, ...pool()] : pool(), rand)) {
    const list = byFamily.get(s.family) ?? [];
    if (list.length < (PER_FAMILY[s.family] ?? 1)) list.push(s);
    byFamily.set(s.family, list);
  }
  // Round-robin over a shuffled family order, so two mechanic rows never sit together.
  const families = shuffle([...byFamily.keys()], rand);
  const out: Shelf[] = [];
  for (let round = 0; out.length < 40; round++) {
    let added = false;
    for (const f of families) {
      const s = byFamily.get(f)?.[round];
      if (s) {
        out.push(s);
        added = true;
      }
    }
    if (!added) break;
  }
  return [...(opts.collection ? COLLECTION_ANCHORS : ANCHORS), ...out];
}

/**
 * A fresh visit's seed: of a few random ones, the draw that repeats the fewest recently shown
 * shelves in its first `look` rows. Choosing the seed (not bending the draw) keeps the seed's
 * page the same on every reload.
 */
export function freshSeed(recent: Set<string>, opts: { collection?: boolean } = {}, tries = 8, look = 12): number {
  let best = newSeed();
  let fewest = Infinity;
  for (let i = 0; i < tries; i++) {
    const seed = newSeed();
    const repeats = draw(seed, opts).slice(2, 2 + look).filter((s) => recent.has(s.id)).length;
    if (repeats < fewest) [best, fewest] = [seed, repeats];
    if (repeats === 0) break;
  }
  return best;
}

/** Sections: each section's shelves, a fixed lead and a rotating rest. */
export function sections(seed: number, perSection = 3): { section: Section; shelves: Shelf[] }[] {
  const rand = rng(seed);
  const all = pool();
  const order: Section[] = ['When', 'How you play', "What's in it", 'Who made it'];
  return order.map((section) => {
    const here = shuffle(all.filter((s) => s.section === section), rand);
    // Spread across families inside a section too.
    const seen = new Map<Family, number>();
    const picked: Shelf[] = [];
    for (const s of here) {
      const k = seen.get(s.family) ?? 0;
      if (k >= 2) continue;
      seen.set(s.family, k + 1);
      picked.push(s);
      if (picked.length >= perSection) break;
    }
    const lead = section === 'When' ? [ANCHORS[0]] : [];
    return { section, shelves: [...lead, ...picked].slice(0, perSection) };
  });
}
