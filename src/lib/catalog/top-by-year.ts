/**
 * The top games of each year by geek rating: the query over the in-browser catalog, its rows
 * grouped by year and by decade, and the page's question as it's kept in the URL.
 */

/** Before 1980 most games sit near the geek rating's starting value, so the order says little. */
export const FIRST_YEAR = 1980;
/** How deep each year goes. */
export const TOP_N = 25;

export type TopGame = {
  game_id: number;
  name: string;
  year_published: number;
  /** Its place in its year, from 1. */
  rank: number;
  geek_rating: number;
  average_rating: number | null;
  users_rated: number | null;
  average_weight: number | null;
  min_players: number | null;
  max_players: number | null;
  min_playtime: number | null;
  max_playtime: number | null;
  best_player_counts: number[];
  designers: string[];
  mechanics: string[];
  thumbnail: string | null;
};
export type YearTop = { year: number; games: TopGame[] };
export type View = 'winners' | 'years' | 'timeline';
export type Question = { view: View; year: number | null; count: 10 | 25 };

/** Every year's top games in one pass, up to and including `lastYear`. */
export function topByYearSql(lastYear: number): string {
  return `SELECT c.game_id, c.name, c.year_published, c.geek_rating, c.average_rating, c.users_rated,
       c.average_weight, c.min_players, c.max_players, c.min_playtime, c.max_playtime,
       c.best_player_counts, c.designers, c.mechanics, t.thumbnail,
       ROW_NUMBER() OVER (
         PARTITION BY c.year_published
         ORDER BY c.geek_rating DESC, c.game_id
       ) AS rank
FROM catalog c LEFT JOIN thumbnails t USING (game_id)
WHERE c.year_published BETWEEN ${FIRST_YEAR} AND ${Math.trunc(lastYear)} AND c.geek_rating > 0
QUALIFY rank <= ${TOP_N}`;
}

const num = (v: unknown) => (v == null ? null : Number(v));
const list = <T>(v: unknown): T[] => (v == null ? [] : Array.from(v as ArrayLike<T>));

/** A query row (bigints, Arrow lists) as plain values. */
export function toTopGame(row: Record<string, unknown>): TopGame {
  return {
    game_id: Number(row.game_id),
    name: String(row.name),
    year_published: Number(row.year_published),
    rank: Number(row.rank),
    geek_rating: Number(row.geek_rating),
    average_rating: num(row.average_rating),
    users_rated: num(row.users_rated),
    average_weight: num(row.average_weight),
    min_players: num(row.min_players),
    max_players: num(row.max_players),
    min_playtime: num(row.min_playtime),
    max_playtime: num(row.max_playtime),
    best_player_counts: list<number | bigint>(row.best_player_counts).map(Number).sort((a, b) => a - b),
    designers: list<string>(row.designers),
    mechanics: list<string>(row.mechanics),
    thumbnail: (row.thumbnail as string | null) ?? null
  };
}

/** Newest year first, each year's games in rank order. */
export function groupByYear(games: TopGame[]): YearTop[] {
  const byYear = new Map<number, TopGame[]>();
  for (const g of games) {
    const year = byYear.get(g.year_published);
    if (year) year.push(g);
    else byYear.set(g.year_published, [g]);
  }
  return [...byYear]
    .map(([year, gs]) => ({ year, games: gs.sort((a, b) => a.rank - b.rank) }))
    .sort((a, b) => b.year - a.year);
}

/** Newest decade first, its years reading forward. */
export function byDecade(years: YearTop[]): { decade: number; years: YearTop[] }[] {
  const decades = new Map<number, YearTop[]>();
  for (const y of years) {
    const decade = Math.floor(y.year / 10) * 10;
    decades.set(decade, [...(decades.get(decade) ?? []), y]);
  }
  return [...decades]
    .map(([decade, ys]) => ({ decade, years: ys.sort((a, b) => a.year - b.year) }))
    .sort((a, b) => b.decade - a.decade);
}

const VIEWS: readonly View[] = ['winners', 'years', 'timeline'];

/** The question in the URL. `years` is the years there are, newest first: a year that isn't one
 *  of them is dropped, and Timeline, which always shows a year, starts at the newest. */
export function readQuestion(params: URLSearchParams, years: number[]): Question {
  const view = VIEWS.find((v) => v === params.get('view')) ?? 'winners';
  const asked = Number(params.get('year'));
  const year = years.includes(asked) ? asked : view === 'timeline' ? (years[0] ?? null) : null;
  return { view, year, count: params.get('top') === '25' ? 25 : 10 };
}

export function writeQuestion(q: Question): string {
  const params = new URLSearchParams();
  if (q.view !== 'winners') params.set('view', q.view);
  if (q.year != null) params.set('year', String(q.year));
  if (q.count !== 10) params.set('top', String(q.count));
  const s = params.toString();
  return s ? `?${s}` : '';
}
