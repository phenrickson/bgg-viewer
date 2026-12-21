import { describe, it, expect } from 'vitest';
import { byDecade, groupByYear, readQuestion, toTopGame, topByYearSql, writeQuestion } from './top-by-year';

describe('topByYearSql', () => {
  const sql = topByYearSql(2026);
  it('bounds the years and the depth', () => {
    expect(sql).toContain('year_published BETWEEN 1980 AND 2026');
    expect(sql).toContain('rank <= 25');
  });
  it('ranks each year by geek rating, ties by id, and skips unrated games', () => {
    expect(sql).toMatch(/PARTITION BY c\.year_published\s+ORDER BY c\.geek_rating DESC, c\.game_id/);
    expect(sql).toContain('c.geek_rating > 0');
  });
});

describe('toTopGame', () => {
  it('reads bigints and Arrow lists as plain values', () => {
    const g = toTopGame({ game_id: 13n, name: 'Catan', year_published: 1995, rank: 1n, geek_rating: 6.9, best_player_counts: Int32Array.of(4), designers: ['Klaus Teuber'] });
    expect(g.game_id).toBe(13);
    expect(g.rank).toBe(1);
    expect(g.best_player_counts).toEqual([4]);
  });
  it('puts the best player counts in order', () => {
    const g = toTopGame({ game_id: 1, name: 'x', year_published: 1997, rank: 1, geek_rating: 7, best_player_counts: Int32Array.of(10, 5, 4) });
    expect(g.best_player_counts).toEqual([4, 5, 10]);
  });
  it('reads missing fields as null or empty', () => {
    const g = toTopGame({ game_id: 1, name: 'x', year_published: 1980, rank: 1, geek_rating: 6 });
    expect(g).toMatchObject({ min_players: null, average_weight: null, thumbnail: null, designers: [], mechanics: [] });
  });
});

describe('grouping', () => {
  const game = (year_published: number, rank: number) =>
    toTopGame({ game_id: year_published * 100 + rank, name: 'g', year_published, rank, geek_rating: 7 });
  const years = groupByYear([game(1999, 2), game(1999, 1), game(2001, 1), game(2000, 1)]);
  it('puts the newest year first and its games in rank order', () => {
    expect(years.map((y) => y.year)).toEqual([2001, 2000, 1999]);
    expect(years[2].games.map((g) => g.rank)).toEqual([1, 2]);
  });
  it('puts the newest decade first, reading forward inside it', () => {
    expect(byDecade(years).map((d) => [d.decade, d.years.map((y) => y.year)])).toEqual([[2000, [2000, 2001]], [1990, [1999]]]);
  });
});

describe('the question in the URL', () => {
  const read = (s: string) => readQuestion(new URLSearchParams(s), [2026, 2025, 1997]);
  it('defaults to Winners, top 10, no year', () => expect(read('')).toEqual({ view: 'winners', year: null, count: 10 }));
  it('reads a full question', () => expect(read('view=timeline&year=1997&top=25')).toEqual({ view: 'timeline', year: 1997, count: 25 }));
  it('falls back on values it does not know', () => {
    expect(read('view=nope&year=3000&top=7')).toEqual({ view: 'winners', year: null, count: 10 });
    expect(read('view=timeline&year=abc').year).toBe(2026);
  });
  it('writes back what it reads, leaving defaults out', () => {
    expect(writeQuestion({ view: 'winners', year: null, count: 10 })).toBe('');
    expect(writeQuestion({ view: 'timeline', year: 1997, count: 25 })).toBe('?view=timeline&year=1997&top=25');
  });
});
