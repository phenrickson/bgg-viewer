# Top games by year Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A page at `/top-games` showing the top games of each year by geek rating, in three views: Winners, Year by year, Timeline.

**Architecture:** One DuckDB query over the in-browser catalog feeds all three views. The page is built from the site's own tile, hero, switch and container. Recommend's opening panel moves into a shared component that both pages use.

**Tech Stack:** SvelteKit, Svelte 5 runes, DuckDB-WASM catalog, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-top-games-by-year-design.md`. Mockup: https://claude.ai/artifact/ErLFYV6fZoL9ABwuL468VG

## Global Constraints

- Branch `feat/top-games-by-year`, one PR. Phil merges.
- Reuse existing components. No new button, chip, badge, switch or tile. Colours come from the CSS tokens.
- No changes to the catalog or thumbnails artifacts, or to the warehouse.
- Existing uses of `GameTile`, `GameHero` and `SegmentedControl` look the same as before. Recommend looks and behaves the same.
- Years 1980 to the current year; top 25 per year; ten in Year by year.
- New copy is marked `PLACEHOLDER copy (Phil)`.
- Any dev server started for a check runs on a port other than 5173 and is stopped by its own process id.
- Commits: `type(scope): subject`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Commit and push after each task.

## Review Focus

- **A year open in Winners, no game open:** its 25 games are at full strength, not faded with the rest. Task 2 Step 1, Task 5 Step 5.
- **A link with a bad year or view** (`?view=nope&year=3000`): falls back to Winners, or to the newest year in Timeline. Task 1 Step 1.
- **Box art arriving after the page:** covers fill in and whatever is open stays open. Task 5 Step 5.
- **A game with no players, play time, weight, designer or art:** that part is left out, and the cover shows initials. Task 1 Step 1, Task 5 Step 5.
- **The catalog fails to load:** the message and "Try again" show, and trying again works. Task 5 Step 5.

---

### Task 1: The query and the grouping

**Files:**
- Create: `src/lib/catalog/top-by-year.ts`, `src/lib/catalog/top-by-year.test.ts`

**Interfaces (produces):**

```ts
export const FIRST_YEAR = 1980;
export const TOP_N = 25;
export type TopGame = {
  game_id: number; name: string; year_published: number; rank: number; geek_rating: number;
  average_rating: number | null; users_rated: number | null; average_weight: number | null;
  min_players: number | null; max_players: number | null;
  min_playtime: number | null; max_playtime: number | null;
  best_player_counts: number[]; designers: string[]; mechanics: string[]; thumbnail: string | null;
};
export type YearTop = { year: number; games: TopGame[] };
export type View = 'winners' | 'years' | 'timeline';
export type Question = { view: View; year: number | null; count: 10 | 25 };
export function topByYearSql(lastYear: number): string;
export function toTopGame(row: Record<string, unknown>): TopGame;
export function groupByYear(games: TopGame[]): YearTop[];                              // newest first, by rank
export function byDecade(years: YearTop[]): { decade: number; years: YearTop[] }[];    // newest decade first, years ascending
export function readQuestion(params: URLSearchParams, years: number[]): Question;
export function writeQuestion(q: Question): string;                                    // '' or '?…', defaults left out
```

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run** `pnpm test src/lib/catalog/top-by-year.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** The query selects from `catalog c LEFT JOIN thumbnails t USING (game_id)`, ranks with `ROW_NUMBER()`, and filters with `QUALIFY rank <= 25`.
- [ ] **Step 4: Run it again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(top-games): rank the catalog's games by year`

---

### Task 2: Share Recommend's opening panel

**Files:**
- Create: `src/lib/catalog/OpenPanel.svelte`
- Modify: `src/routes/(app)/recommend/ResultSection.svelte`

**Interfaces (produces):**
- `<OpenPanel>{children}</OpenPanel>`: the bordered panel, placed right after its cell in a grid with `grid-auto-flow: row dense` and `--grid-gap` set. It carries `join`, the slide, and `reveal`, moved as they are.
- The cell before it: `<div class="opens" data-open={…} data-dim={…}>` around one tile or row. `OpenPanel`'s styles own that class: the open outline, and stepping back when `data-dim` is set.

- [ ] **Step 1: Move the panel.** `join`, `openMs`/`smooth`, `scrollerOf`, `reveal`, and the `.why`, `.cell.open`, corner and fading rules move out of `ResultSection`. Fading is decided per cell by `data-dim`, not by an ancestor's class, so a list inside an open panel doesn't inherit it. The "why" heading and `WhyMatch` stay in `ResultSection`, as do the list view's own offsets.
- [ ] **Step 2: Use it in `ResultSection`,** for cards and list. `data-dim` is `focused && whyId !== g.game_id`.
- [ ] **Step 3: Compare Recommend before and after.** Screenshot `/recommend?id=224517` from `main` and from the branch: cards and list, closed and open, first-column and last-column game open, at 1210px and 390px, light and dark. Expected: no visible difference.
- [ ] **Step 4: Run** `pnpm check`. Expected: no errors.
- [ ] **Step 5: Commit** `refactor(recommend): share the panel that opens under a game`

---

### Task 3: A leading value on `GameTile`, a bare `GameHero`

**Files:**
- Modify: `src/lib/catalog/GameTile.svelte`, `src/lib/catalog/GameHero.svelte`, `src/routes/(app)/dev/components/+page.svelte`

**Interfaces (produces):**
- `GameTile`: `lead?: string | number | null` (shown ahead of the name), `hideName?: boolean` (with `lead`, shows it alone). With `lead`, the name's button or link is labelled `` `${lead}: ${name}` `` and keeps the name as its tooltip.
- `GameTile`: the art frame uses `aspect-ratio: var(--tile-art, 4 / 3)`.
- `GameHero`: `bare?: boolean`, no border, background or padding.

- [ ] **Step 1: Add `lead`.** Only when it's set, the name's `Card.Content` is a size container. By that container's width:
  - 7.5rem and up: large (1.5rem, weight 750), beside a name of up to two lines.
  - 4.75rem to 7.5rem: small (0.75rem, muted), on the name's own line. A real space separates them, so a long first word wraps whole instead of splitting.
  - Under 4.75rem: large and centred, name not shown.
  - With `hideName`: large at every width, left-aligned.
- [ ] **Step 2: Add the frame variable and `bare`.**
- [ ] **Step 3: Add examples to `/dev/components`:** `lead` in tiles of 5rem, 6.5rem and 12rem, `hideName`, and a bare hero.
- [ ] **Step 4: Check that page** in light and dark. Expected: the new examples match the rules above, and the existing ones haven't changed.
- [ ] **Step 5: Run** `pnpm check`, then commit `feat(catalog): a leading value on game tiles and a bare game hero`

---

### Task 4: The page's own pieces

**Files (all in `src/routes/(app)/top-games/`):**
- Create: `TileGrid.svelte`, `GameList.svelte`, `YearStrip.svelte`

**Interfaces (produces):**
- `TileGrid { size: 'small' | 'large'; label: string; children: Snippet }`. Measures its own width. Small: ten columns from 60rem, else five. Large: five from 40rem, else two. Sets `--grid-gap`, dense flow, `--tile-art: 1` and, for small, `--card-spacing: 0.4rem`.
- `GameList { games: TopGame[]; size: 'small' | 'large'; label: string; openId: number | null; dim: boolean; onopen: (id: number) => void }`. The ranked tiles, each in an `.opens` cell, with the open game's details after it. `dim` steps back every tile but the open one.
- `YearStrip { decades: { decade: number; years: YearTop[] }[]; year: number; onpick: (year: number) => void }`.

- [ ] **Step 1: `TileGrid`.**
- [ ] **Step 2: `GameList`.** Tiles are `GameTile` with `lead={g.rank}`. Large tiles add `facts`, on two lines: geek rating and `ComplexityBadge`, then players and play time, with Recommend's icons. Details are `OpenPanel` around a `GameHero compact bare`:
  - `meta`: "Geek rating 7.17", `SimBadges` with the average rating, the number of ratings, `ComplexityBadge`, players, "Best at …" (`compactCounts`), play time. Anything missing is left out.
  - `actions`: a `Button` link to `/games/{id}`.
  - `children`: designers, then the first six mechanics as `TagChip`.
- [ ] **Step 3: `YearStrip`.** Oldest decade first. Each decade is a small muted label over a `SegmentedControl` of its two-digit years, stretched so the row fills the width. `Button` (`outline`, `icon-sm`) at each end steps a year and is disabled at the first and last. The row scrolls sideways when it doesn't fit and centres the picked year. Under 40rem the years get touch-sized padding.
- [ ] **Step 4: Run** `pnpm check`, then commit `feat(top-games): the ranked list and the strip of years`

---

### Task 5: The page and its menu row

**Files:**
- Create: `src/routes/(app)/top-games/+page.svelte`, `src/routes/(app)/top-games/+page.ts` (`ssr = false`)
- Modify: `src/routes/+layout.svelte`

- [ ] **Step 1: The data.** `initCatalog()` on mount; run `topByYearSql(new Date().getFullYear())` when the catalog is ready and again when `thumbnailsReady` turns true. Loading and error messages are Discover's, with "Try again".
- [ ] **Step 2: The frame.** `Container size="wide"`, Discover's heading styles and top spacing, the switches on the heading's line. Views in order: Winners, Year by year, Timeline. Top 10 / Top 25 shows in Timeline only. The question is read with `readQuestion` and changed with `goto(…, { keepFocus: true, noScroll: true })`; stepping years replaces the history entry, everything else adds one.
- [ ] **Step 3: The views.**
  - **Winners:** a labelled row per decade; `GameTile` with `lead={year}` and `hideName`. Clicking opens an `OpenPanel` holding "Top 25 of 1997", a close button and a small `GameList`.
  - **Year by year:** a labelled row per year, a small `GameList` of ten. The year is a link to Timeline at that year.
  - **Timeline:** `YearStrip`, the year as a heading, a large `GameList` of 10 or 25.
  - Labels sit left of their row (4rem, 5.5rem from 75rem wide) and above it under 48rem.
  - One year and one game open at a time. Changing view, year or depth closes the game. While anything is open, every other tile at that level steps back, across all rows. The year last opened in Winners is where Timeline starts.
- [ ] **Step 4: The menu.** Add "Top games by year" with a placeholder description to the Games menu, desktop and narrow. Add `onTopGames` to `inGames`. Correct the comment that lists a timeline as a future tool.
- [ ] **Step 5: Check in the running app,** at 1910, 1210, 820 and 390px, light and dark, against the mockup: each view, a year open, a game open inside it, and every line of Review Focus. For the failed load, block `/api/catalog` once and use "Try again". Check Back after switching views, a refresh on `?view=timeline&year=1997&top=25`, and the whole page by keyboard.
- [ ] **Step 6: Run** `just verify`. Expected: types, tests and build pass.
- [ ] **Step 7: Commit** `feat(top-games): a page for the top games of each year`

---

### Task 6: PR and docs

- [ ] **Step 1: Open the PR** titled `feat(top-games): top games by year`, listing the placeholder copy.
- [ ] **Step 2: Update `docs/roadmap.md`.** Move the item from Up next and Ideas to Done with the PR number, and renumber Up next. Add an idea: Discover, Recommend and What's New stop at 64rem and don't grow with the screen; Recommend's tiles suffer most.
- [ ] **Step 3: Update the spec** wherever the build differs from it, and set its status to built.
- [ ] **Step 4: Commit** `docs(roadmap): top games by year shipped`, push, and hand over to Phil for review.
