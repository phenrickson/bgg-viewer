/**
 * PROTOTYPE (design exploration, not product code). The queries behind a "profile" of any set
 * of games: one plain-language summary and a signature (what's unusually common in it). The
 * same two pieces serve Explore's header, a designer's page and a publisher's page, which is
 * the point: one way to describe a set of games, wherever a set appears.
 *
 * Every query runs over the in-browser catalog, against a WHERE body from `toWhere`.
 */
import { COMPLEXITY_BANDS } from '$lib/catalog/scope';

/** The comparison population for a signature: every rated game (the rated universe). */
export const BASE_WHERE = 'users_rated >= 30';

export type SetSummary = {
  n: number;
  yearMin: number | null;
  yearMax: number | null;
  medWeight: number | null;
  medRating: number | null;
  medTime: number | null;
  /** The complexity band most of the set falls in (1-indexed), and its share. */
  band: number | null;
  bandShare: number;
  /** The player count most of the set is voted best at, and its share. */
  bestAt: number | null;
  bestShare: number;
  /** Mean players across the set's box ranges — for "1–4 players" phrasing. */
  minPlayers: number | null;
  maxPlayers: number | null;
};

export function summarySql(where: string): string {
  const bandCase = COMPLEXITY_BANDS.map(
    (b, i) =>
      `WHEN ${[b.min != null ? `average_weight >= ${b.min}` : null, b.max != null ? `average_weight < ${b.max}` : null]
        .filter(Boolean)
        .join(' AND ')} THEN ${i + 1}`
  ).join(' ');
  return `WITH s AS (SELECT * FROM catalog WHERE ${where}),
  b AS (SELECT CASE ${bandCase} END AS band, COUNT(*) AS n FROM s WHERE average_weight > 0 GROUP BY 1 ORDER BY n DESC LIMIT 1),
  p AS (SELECT v, COUNT(*) AS n FROM (SELECT UNNEST(best_player_counts) AS v FROM s) GROUP BY 1 ORDER BY n DESC, v LIMIT 1)
SELECT (SELECT COUNT(*) FROM s)::INT AS n,
  (SELECT MIN(year_published) FROM s WHERE year_published > 1900)::INT AS yearMin,
  (SELECT MAX(year_published) FROM s)::INT AS yearMax,
  (SELECT MEDIAN(average_weight) FROM s WHERE average_weight > 0)::DOUBLE AS medWeight,
  (SELECT MEDIAN(average_rating) FROM s WHERE average_rating > 0)::DOUBLE AS medRating,
  (SELECT MEDIAN(max_playtime) FROM s)::DOUBLE AS medTime,
  (SELECT band FROM b)::INT AS band,
  ((SELECT n FROM b) / NULLIF((SELECT COUNT(*) FROM s WHERE average_weight > 0), 0))::DOUBLE AS bandShare,
  (SELECT v FROM p)::INT AS bestAt,
  ((SELECT n FROM p) / NULLIF((SELECT COUNT(*) FROM s WHERE len(best_player_counts) > 0), 0))::DOUBLE AS bestShare,
  (SELECT MEDIAN(min_players) FROM s)::INT AS minPlayers,
  (SELECT MEDIAN(max_players) FROM s)::INT AS maxPlayers`;
}

export const toSummary = (r: Record<string, unknown>): SetSummary => {
  const num = (v: unknown) => (v == null ? null : Number(v));
  return {
    n: Number(r.n ?? 0),
    yearMin: num(r.yearMin),
    yearMax: num(r.yearMax),
    medWeight: num(r.medWeight),
    medRating: num(r.medRating),
    medTime: num(r.medTime),
    band: num(r.band),
    bandShare: Number(r.bandShare ?? 0),
    bestAt: num(r.bestAt),
    bestShare: Number(r.bestShare ?? 0),
    minPlayers: num(r.minPlayers),
    maxPlayers: num(r.maxPlayers)
  };
};

export type Trait = {
  col: 'mechanics' | 'categories';
  value: string;
  /** Games in the set with it. */
  n: number;
  /** Share of the set with it, 0..1. */
  share: number;
  /** Share of every rated game with it, 0..1. */
  base: number;
};

/**
 * What's unusually common in the set: each mechanic and category, ranked by how much more
 * common it is here than across every rated game, weighted by how many of the set's games
 * have it (so a trait two games share doesn't outrank one that defines half of them).
 * Small sets need a floor, or one game's quirks read as a signature.
 */
export function signatureSql(where: string, limit = 8): string {
  return `WITH s AS (SELECT * FROM catalog WHERE ${where}),
  u AS (SELECT * FROM catalog WHERE ${BASE_WHERE}),
  t AS (SELECT (SELECT COUNT(*) FROM s)::DOUBLE AS ns, (SELECT COUNT(*) FROM u)::DOUBLE AS nu),
  sv AS (
    SELECT 'mechanics' AS col, v, COUNT(*) AS n FROM (SELECT UNNEST(mechanics) AS v FROM s) GROUP BY v
    UNION ALL
    SELECT 'categories' AS col, v, COUNT(*) AS n FROM (SELECT UNNEST(categories) AS v FROM s) GROUP BY v),
  uv AS (
    SELECT 'mechanics' AS col, v, COUNT(*) AS n FROM (SELECT UNNEST(mechanics) AS v FROM u) GROUP BY v
    UNION ALL
    SELECT 'categories' AS col, v, COUNT(*) AS n FROM (SELECT UNNEST(categories) AS v FROM u) GROUP BY v)
SELECT sv.col, sv.v AS value, sv.n::INT AS n, (sv.n / t.ns)::DOUBLE AS share, (uv.n / t.nu)::DOUBLE AS base
FROM sv JOIN uv USING (col, v) CROSS JOIN t
WHERE sv.n >= GREATEST(2, t.ns * 0.08) AND (sv.n / t.ns) > (uv.n / t.nu) * 1.5
ORDER BY ln((sv.n / t.ns) / (uv.n / t.nu)) * sqrt(sv.n / t.ns) DESC
LIMIT ${limit}`;
}

export const toTrait = (r: Record<string, unknown>): Trait => ({
  col: r.col as Trait['col'],
  value: String(r.value),
  n: Number(r.n),
  share: Number(r.share),
  base: Number(r.base)
});

/** "43%" / "under 1%". */
export function pct(x: number): string {
  if (x > 0 && x < 0.01) return 'under 1%';
  return `${Math.round(x * 100)}%`;
}

/** How many times as common, said the way a person would. */
export function times(share: number, base: number): string {
  const r = base > 0 ? share / base : 0;
  if (r >= 10) return `${Math.round(r)}× as common`;
  if (r >= 1.95) return `${r.toFixed(r < 3 ? 1 : 0)}× as common`;
  return `${Math.round((r - 1) * 100)}% more common`;
}

export function minutes(m: number | null): string | null {
  if (m == null) return null;
  if (m < 60) return `${Math.round(m / 5) * 5} min`;
  const h = m / 60;
  return h === Math.round(h) ? `${h} h` : `${(Math.round(h * 2) / 2).toString()} h`;
}

/**
 * The summary as one sentence of facts, no adjectives: "Mostly Medium-Heavy, best at 2,
 * about 90 minutes, from 1992 to 2026." Each clause is dropped when the set doesn't support
 * it (a band only counts as "mostly" when it holds more than 40% of the set).
 */
export function summaryClauses(s: SetSummary): string[] {
  const out: string[] = [];
  const band = s.band != null ? COMPLEXITY_BANDS[s.band - 1]?.label : null;
  if (band) out.push(s.bandShare >= 0.4 ? `mostly ${band}` : `typically ${band}`);
  if (s.bestAt != null && s.bestShare >= 0.3) out.push(`most often best at ${s.bestAt}`);
  const t = minutes(s.medTime);
  if (t) out.push(`about ${t}`);
  if (s.yearMin != null && s.yearMax != null)
    out.push(s.yearMin === s.yearMax ? `from ${s.yearMin}` : `${s.yearMin}–${s.yearMax}`);
  return out;
}

export type PeopleCol = 'designers' | 'publishers' | 'artists';
const esc = (s: string) => s.replace(/'/g, "''");

/**
 * Who makes games most like this person's or company's: each one with at least `minGames`
 * rated games as a vector of trait shares (mechanics and categories, weighted so traits every
 * game has count for little), then cosine similarity to `name`. Placeholders like
 * "(Uncredited)" are left out.
 */
export function similarPeopleSql(col: PeopleCol, name: string, minGames = 6, limit = 8): string {
  const me = esc(name);
  return `WITH g AS (SELECT game_id, ${col} AS ppl, mechanics, categories FROM catalog WHERE ${BASE_WHERE}),
  gp AS (SELECT game_id, p FROM (SELECT game_id, UNNEST(ppl) AS p FROM g)),
  pc AS (SELECT p, COUNT(*) AS n FROM gp GROUP BY p HAVING COUNT(*) >= ${minGames} OR p = '${me}'),
  tr AS (
    SELECT game_id, 'm:' || t AS t FROM (SELECT game_id, UNNEST(mechanics) AS t FROM g)
    UNION ALL
    SELECT game_id, 'c:' || t AS t FROM (SELECT game_id, UNNEST(categories) AS t FROM g)),
  idf AS (SELECT t, ln((SELECT COUNT(*) FROM g)::DOUBLE / COUNT(*)) AS idf FROM tr GROUP BY t),
  pv AS (SELECT gp.p, tr.t, COUNT(*)::DOUBLE AS k FROM gp JOIN pc USING (p) JOIN tr USING (game_id) GROUP BY gp.p, tr.t),
  v AS (SELECT pv.p, pv.t, (pv.k / pc.n) * idf.idf AS x FROM pv JOIN pc USING (p) JOIN idf USING (t)),
  nm AS (SELECT p, sqrt(SUM(x * x)) AS nrm FROM v GROUP BY p),
  me AS (SELECT t, x FROM v WHERE p = '${me}'),
  mn AS (SELECT sqrt(SUM(x * x)) AS nrm FROM me)
SELECT v.p AS name, (SUM(v.x * me.x) / (nm.nrm * mn.nrm))::DOUBLE AS sim, pc.n::INT AS n
FROM v JOIN me USING (t) JOIN nm USING (p) JOIN pc USING (p) CROSS JOIN mn
WHERE v.p <> '${me}' AND v.p NOT LIKE '(%'${col === 'publishers' ? ` AND v.p NOT IN (${LOCALISERS_SQL})` : ''}
GROUP BY v.p, nm.nrm, mn.nrm, pc.n
ORDER BY sim DESC
LIMIT ${limit}`;
}

/** Who they most often work with, in another people column (co-designers, publishers...). */
export function partnersSql(col: PeopleCol, name: string, other: PeopleCol, limit = 10): string {
  return `SELECT p AS name, COUNT(*)::INT AS n
FROM (SELECT UNNEST(${other}) AS p FROM catalog WHERE ${BASE_WHERE} AND list_contains(${col}, '${esc(name)}'))
WHERE p <> '${esc(name)}' AND p NOT LIKE '(%'${other === 'publishers' ? ` AND p NOT IN (${LOCALISERS_SQL})` : ''}
GROUP BY p ORDER BY n DESC, p LIMIT ${limit}`;
}

/** Their games for the career chart and the year-by-year walls. */
export function careerSql(col: PeopleCol, name: string): string {
  return `SELECT c.game_id, c.name, c.year_published, c.average_rating, c.geek_rating, c.users_rated, c.average_weight, t.thumbnail
FROM catalog c LEFT JOIN thumbnails t USING (game_id)
WHERE c.users_rated >= 30 AND list_contains(c.${col}, '${esc(name)}') AND c.year_published > 1900
ORDER BY c.year_published, c.geek_rating DESC`;
}

/**
 * Localisers, guessed from the catalog: publishers that almost never publish a game alone
 * (under 6% of their games) and sit on games with five or more other publishers. That finds
 * 999 Games, Korea Boardgames, Hobby Japan, Devir and ~225 more. Companies that do both
 * (asmodee, IELLO, Matagot) land here too, so a real build wants a hand-kept override.
 */
export const LOCALISERS_SQL = `SELECT p FROM (
  SELECT p, COUNT(*) AS n, AVG(CASE WHEN np = 1 THEN 1 ELSE 0 END) AS solo, MEDIAN(np) AS med_co
  FROM (SELECT UNNEST(publishers) AS p, len(publishers) AS np FROM catalog WHERE ${BASE_WHERE})
  GROUP BY p)
WHERE n >= 30 AND solo < 0.06 AND med_co >= 5`;

export function isLocaliserSql(name: string): string {
  return `SELECT COUNT(*)::INT AS n FROM (${LOCALISERS_SQL}) WHERE p = '${esc(name)}'`;
}

/** Where people pages live, by column. */
export const KIND_OF: Record<PeopleCol, 'designer' | 'publisher' | 'artist'> = { designers: 'designer', publishers: 'publisher', artists: 'artist' };
export const peopleHref = (col: PeopleCol, name: string, v?: string) =>
  `/dev/design/people/${KIND_OF[col]}/${encodeURIComponent(name)}${v && v !== 'profile' ? `?v=${v}` : ''}`;

/**
 * Names to pick from as you type: rated games per name, most first. Bracketed names
 * ("(Uncredited)", "(Self-Published)") are placeholders, not people, and stay out.
 */
export function peopleSearchSql(col: PeopleCol, term: string, limit = 10): string {
  return `SELECT name, COUNT(*)::INT AS n FROM (
  SELECT UNNEST(${col}) AS name FROM catalog WHERE ${BASE_WHERE})
WHERE name ILIKE '%${esc(term)}%' AND name NOT LIKE '(%'
GROUP BY name ORDER BY n DESC, name LIMIT ${limit}`;
}

/**
 * Each game's likely original publisher, a stand-in until the warehouse keeps BGG's publisher
 * order (roadmap: original publishers). The rule: of a game's publishers, the one that most
 * often publishes alone. It ranks publishers well, but per game it's often wrong (12 of 41 famous
 * games right in testing): small companies that only publish alone win ties. So the most-rated
 * games it gets wrong are corrected by hand below. Prototype only: a real build wants BGG's order.
 */
const ORIGINAL_FIXES: [number, string][] = [
  [13, 'KOSMOS'], [822, 'Hans im Glück'], [478, 'Hans im Glück'], [34635, 'Hans im Glück'],
  [163412, 'Lookout Games'], [102794, 'Lookout Games'], [9209, 'Days of Wonder'], [167791, 'FryxGames'],
  [178900, 'Czech Games Edition'], [312484, 'Czech Games Edition'], [230802, 'Next Move Games'],
  [169786, 'Stonemaier Games'], [183394, 'Stonemaier Games'], [237182, 'Leder Games'],
  [342942, 'Feuerland Spiele'], [120677, 'Feuerland Spiele'], [224517, 'Roxley'],
  [2651, '2F-Spiele'], [39856, 'Libellud'], [70323, 'IELLO'], [10547, 'Avalon Hill'],
  [316554, 'Dire Wolf'], [199792, 'Starling Games (II)'], [174430, 'Cephalofair Games'],
  [3076, 'alea'], [84876, 'alea'], [28143, 'Rio Grande Games'], [244521, 'Schmidt Spiele'],
  [170216, 'CMON Global Limited'], [1927, 'Steve Jackson Games'], [133473, 'Gamewright']
];

/** (game_id, p): one publisher per rated game, its likely original. */
export const ORIGINAL_PUBLISHER_SQL = `WITH gp AS (
  SELECT game_id, UNNEST(publishers) AS p, len(publishers) AS np FROM catalog WHERE ${BASE_WHERE}),
alone AS (
  SELECT p, AVG(CASE WHEN np = 1 THEN 1.0 ELSE 0 END) AS solo FROM gp GROUP BY p HAVING COUNT(*) >= 3),
fixes(game_id, p) AS (VALUES ${ORIGINAL_FIXES.map(([id, p]) => `(${id}, '${esc(p)}')`).join(', ')}),
rule AS (
  SELECT gp.game_id, arg_max(gp.p, a.solo) AS p FROM gp JOIN alone a USING (p)
  WHERE gp.p NOT LIKE '(%' GROUP BY gp.game_id)
SELECT r.game_id, COALESCE(f.p, r.p) AS p FROM rule r LEFT JOIN fixes f USING (game_id)`;

/** A publisher's own games (those it's the likely original publisher of), most rated first. */
export function ownGamesSql(name: string, limit = 1): string {
  return `SELECT c.game_id, c.name FROM (${ORIGINAL_PUBLISHER_SQL}) o JOIN catalog c USING (game_id)
WHERE o.p = '${esc(name)}' ORDER BY c.users_rated DESC LIMIT ${Math.trunc(limit)}`;
}

/**
 * People with the most ratings across their rated games: for the index. `since` limits it to
 * recent games. Publishers count only the games they likely published first (above), so a
 * publisher on a local edition of Catan doesn't get Catan's ratings. Each row carries their
 * most-rated game, for a cover.
 */
export function topPeopleSql(col: PeopleCol, opts: { since?: number; limit?: number; minGames?: number } = {}): string {
  const { since, limit = 12, minGames = 3 } = opts;
  const recent = since ? ` AND year_published >= ${Math.trunc(since)}` : '';
  const g =
    col === 'publishers'
      ? `SELECT o.p AS name, c.game_id, c.users_rated FROM (${ORIGINAL_PUBLISHER_SQL}) o JOIN catalog c USING (game_id) WHERE ${BASE_WHERE}${recent}`
      : `SELECT UNNEST(${col}) AS name, game_id, users_rated FROM catalog WHERE ${BASE_WHERE}${recent}`;
  return `WITH g AS (${g})
SELECT p.name, p.n, p.votes, p.top_id, c.name AS top_name, t.thumbnail
FROM (
  SELECT name, COUNT(*)::INT AS n, SUM(users_rated)::BIGINT AS votes, arg_max(game_id, users_rated) AS top_id
  FROM g WHERE name NOT LIKE '(%'
  GROUP BY name HAVING COUNT(*) >= ${Math.trunc(minGames)}
) p
JOIN catalog c ON c.game_id = p.top_id
LEFT JOIN thumbnails t ON t.game_id = p.top_id
ORDER BY p.votes DESC LIMIT ${Math.trunc(limit)}`;
}

/**
 * Two designer lists for the index, both over designers' rated games:
 * - rising: new designers (first rated game in `since` or later), highest average rating
 *   first. At least two games and 2,000 ratings between them, so one small crowdfunded hit
 *   with a handful of 9s doesn't lead.
 * - busiest: the most games published since `since`.
 * Same columns as topPeopleSql, plus `rating` (their games' average rating).
 */
export function designerListSql(which: 'rising' | 'busiest', since: number, limit = 12): string {
  const s = Math.trunc(since);
  const where = which === 'busiest' ? ` AND year_published >= ${s}` : '';
  const having = which === 'rising' ? `MIN(year_published) >= ${s} AND COUNT(*) >= 2 AND SUM(users_rated) >= 2000` : 'COUNT(*) >= 2';
  const order = which === 'rising' ? 'p.rating DESC' : 'p.n DESC, p.votes DESC';
  return `WITH g AS (
  SELECT UNNEST(designers) AS name, game_id, users_rated, average_rating, year_published FROM catalog WHERE ${BASE_WHERE}${where})
SELECT p.name, p.n, p.votes, p.rating, p.top_id, c.name AS top_name, t.thumbnail
FROM (
  SELECT name, COUNT(*)::INT AS n, SUM(users_rated)::BIGINT AS votes, AVG(average_rating) AS rating, arg_max(game_id, users_rated) AS top_id
  FROM g WHERE name NOT LIKE '(%'
  GROUP BY name HAVING ${having}
) p
JOIN catalog c ON c.game_id = p.top_id
LEFT JOIN thumbnails t ON t.game_id = p.top_id
ORDER BY ${order} LIMIT ${Math.trunc(limit)}`;
}
