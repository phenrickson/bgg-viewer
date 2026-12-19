# Similar Games From the Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop downloading the similarity file at sign-in, and have the game page read its similar games' names, years and ratings from the in-browser catalog.

**Architecture:** The server sends each similar game as an ID and a similarity. The game page starts the catalog, looks up every listed ID in one query, and joins the two in the browser. This is the viewer step (parts 1 and 2) of the spec; the warehouse steps get their own plan in bgg-data-warehouse.

**Tech Stack:** SvelteKit 2, Svelte 5, DuckDB-WASM, Vitest, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-18-game-data-serving-design.md`

## Global Constraints

- Work on `feat/game-data-serving`, shipped as one PR to `main` with the spec and this plan. Phil merges it.
- No warehouse change. The viewer must work with today's API response, and with one whose similar games hold only `game_id` and `distance`.
- The rest of the game page never waits for the catalog.
- An ID the catalog doesn't have is left out of the list.
- Use existing components (`SimilarRow`, `SegmentedControl`) and the page's `.empty` style.
- New copy is a placeholder, marked `PLACEHOLDER copy — Phil writes the final strings.`
- Don't leave a dev server running. Phil checks the result on his own.
- Commits: `type(scope): subject`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Commit and push after each task.

## Review Focus

- **Clicking from one game to another before the first lookup returns:** the new game's list shows, never blank or left over from the last game. Task 2, Step 6 and the last manual check.
- **The catalog fails to load:** the page says so in the similar games card, and everything else still shows. Task 2, Step 6.
- **A listed game is missing from the catalog:** it is skipped, and the order of the others holds. Task 2, Step 1.
- **A game with no similar lists:** it still says none were computed, and runs no query. Task 2, Steps 1 and 6.
- **The same game in two lists:** it is looked up once and shows in both. Task 2, Step 1.

---

### Task 1: Load the similarity file only when a tool needs it

**Files:**
- Modify: `src/routes/+page.svelte:30,58-59`

- [ ] **Step 1: Remove the preload.** Delete the `fetchVectors` import, its call in `onMount`, and the comment above the call. Keep `initCatalog()`.

- [ ] **Step 2: Check who still loads it**

Run: `git grep -n "fetchVectors()" -- src/routes src/lib`
Expected: nothing in `src/routes/+page.svelte`; calls remain in `recommend/+page.svelte`, `bggcon/+page.svelte`, `lib/bggcon/likes.ts`, `lib/map/genealogy-data.ts` and `lib/map/network-data.ts`.

- [ ] **Step 3: Run `pnpm test` and `pnpm check`.** Expected: both pass.

- [ ] **Step 4: Commit** `perf(landing): load the similarity file only when a tool needs it`

---

### Task 2: Look up similar games in the catalog

**Files:**
- Create: `src/lib/game/similar-details.ts`, `src/lib/game/similar-details.test.ts`
- Modify: `src/lib/game/similar-profiles.ts` (types), `src/lib/server/warehouse/types.ts:20-31`, `src/lib/catalog/game-from-catalog.ts:14,142-143`, `src/routes/(app)/games/[id]/+page.server.ts`, `src/routes/api/similar/+server.ts`, `src/routes/(app)/games/[id]/+page.svelte`

**Interfaces:**

In `similar-profiles.ts`, `SimilarGame` is replaced by:

```ts
/** A neighbour as the server sends it, best first. */
export interface SimilarRef { id: number; similarity: number }
/** A neighbour with its details from the catalog. */
export interface SimilarGame extends SimilarRef {
	name: string;
	year: number | null;
	average: number | null;
}
```

`geek` goes: nothing shows it. `emptySimilarByProfile()` returns `Record<SimilarProfile, SimilarRef[]>`.

In `similar-details.ts`:

```ts
export interface SimilarDetailRow {
	game_id: number; name: string; year_published: number | null; average_rating: number | null;
}
export function toSimilarRefs(rows: { game_id: number; distance: number }[] | undefined): SimilarRef[];
/** Null when there is nothing to look up. */
export function similarDetailsSql(lists: Record<SimilarProfile, SimilarRef[]>): string | null;
export function joinSimilar(refs: SimilarRef[], rows: SimilarDetailRow[]): SimilarGame[];
```

- [ ] **Step 1: Write the failing tests** in `similar-details.test.ts`

```ts
const row = (game_id: number, name: string, year_published: number | null = 2020, average_rating: number | null = 7.5) =>
	({ game_id, name, year_published, average_rating });

describe('toSimilarRefs', () => {
	it('keeps order and turns distance into similarity', () => {
		expect(toSimilarRefs([{ game_id: 2, distance: 0.25 }, { game_id: 1, distance: 0.5 }]))
			.toEqual([{ id: 2, similarity: 0.75 }, { id: 1, similarity: 0.5 }]);
	});
	it('reads a missing list as empty', () => expect(toSimilarRefs(undefined)).toEqual([]));
});

describe('similarDetailsSql', () => {
	it('asks for each game once across the lists', () => {
		const sql = similarDetailsSql({
			similar: [{ id: 1, similarity: 0.9 }, { id: 2, similarity: 0.8 }],
			recommender: [{ id: 2, similarity: 0.8 }],
			sicko: []
		});
		expect(sql).toContain('game_id IN (1, 2)');
	});
	it('is null when every list is empty', () =>
		expect(similarDetailsSql(emptySimilarByProfile())).toBeNull());
});

describe('joinSimilar', () => {
	it('follows the list order, not the row order', () => {
		const out = joinSimilar([{ id: 2, similarity: 0.9 }, { id: 1, similarity: 0.8 }], [row(1, 'A'), row(2, 'B')]);
		expect(out).toEqual([
			{ id: 2, similarity: 0.9, name: 'B', year: 2020, average: 7.5 },
			{ id: 1, similarity: 0.8, name: 'A', year: 2020, average: 7.5 }
		]);
	});
	it('leaves out a game the catalog does not have', () =>
		expect(joinSimilar([{ id: 1, similarity: 0.9 }, { id: 9, similarity: 0.8 }], [row(1, 'A')]).map((g) => g.id)).toEqual([1]));
	it('keeps a missing year and rating as null', () =>
		expect(joinSimilar([{ id: 1, similarity: 0.9 }], [row(1, 'A', null, null)])[0]).toMatchObject({ year: null, average: null }));
});
```

- [ ] **Step 2: Run `pnpm vitest run src/lib/game/similar-details.test.ts`.** Expected: FAIL, module not found.

- [ ] **Step 3: Implement `similar-details.ts`** and the type changes. The SQL selects the four `SimilarDetailRow` columns from `catalog`. Rerun; expected: PASS.

- [ ] **Step 4: Send only IDs and similarity from the server.** `+page.server.ts` uses `toSimilarRefs` in place of `mapSimilar`, and `/api/similar` uses it in place of `toList`. Cut `SimilarWireRow` to `game_id` and `distance`, with a comment that names and ratings come from the catalog. `similarByProfile` and the choice of available profiles stay as they are.

- [ ] **Step 5: Start the catalog from the game page.** Call `initCatalog()` in `onMount`, beside the thumbnail fetch. Correct the two comments that say the page doesn't load the catalog (above `thumbById` and above `Standing`).

- [ ] **Step 6: Look up and show the details.** An effect on `g` and `catalog.status` runs one query for all three lists, so switching tabs needs no new query. Store the rows with the game ID they belong to, and discard a late answer with a token, as `standing` does. `similarList` is `joinSimilar` of the active list. The card shows the first that applies:

| Condition | Shows |
|---|---|
| Offline | The existing offline message |
| The active list is empty | `No similar games computed.` (existing) |
| The catalog or the lookup failed | `Couldn’t load similar games.` (placeholder) |
| No rows yet for this game | `Loading similar games…` (placeholder) |
| Otherwise | The `SimilarRow` list |

- [ ] **Step 7: Run `pnpm test`, `pnpm check` and `pnpm build`.** Expected: all pass.

- [ ] **Step 8: Commit** `feat(game): read similar games' details from the catalog`, push, and open the PR.

## Checks for Phil, on his dev server

1. Sign in with the network panel open: no `/api/vectors` request on the home page. Opening Recommend makes one.
2. Open a game from Explore: similar games show at once, and all three tabs work.
3. Open a game link in a new tab: the page shows first, then similar games fill in.
4. Click through several similar games quickly: each page shows its own list.
