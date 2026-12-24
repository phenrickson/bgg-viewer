<script lang="ts" module>
  /** What a tile in the row needs. */
  export type RowGame = { game_id: number; name: string; year_published: number | null; thumbnail: string | null };
</script>

<script lang="ts" generics="G extends RowGame">
  /**
   * A single row of compact GameTiles — a handful of games to start from.
   *
   * Always exactly one row: as many tiles as fit the row's own width (6, 4, 3 or 2), never a
   * wrapped orphan on a second line. The tiles past that are `display: none`, so they leave
   * the tab order too, rather than hiding behind an overflow a keyboard can still reach.
   *
   * `rise` gives the row its one load-in: the tiles rise into place a beat apart (the app's
   * `.rise-in`), and not at all for anyone who asks for less motion.
   *
   * A shelf pages through a longer list: `offset` is where the row starts, and `perRow`
   * (bindable) reports how many tiles the row shows at its current width, so the shelf's
   * arrows can step a whole row at a time. `tile` replaces the compact tile with the caller's
   * own (a rank, facts), still one per cell. `most={8}` lets a wide row hold eight (a page
   * of shelves, where six wide tiles frame BGG's small covers in empty card).
   */
  import type { Snippet } from 'svelte';
  import GameTile from './GameTile.svelte';

  let {
    games,
    hrefFor,
    rise = false,
    label,
    offset = 0,
    perRow = $bindable(6),
    tile,
    most = 6
  }: {
    games: G[];
    hrefFor: (id: number) => string;
    rise?: boolean;
    /** Accessible name for the row. */
    label: string;
    /** The first game shown. */
    offset?: number;
    /** How many tiles fit, read from the row's width (the same steps as the CSS below). */
    perRow?: number;
    /** A custom tile: the game and its place in the full list (from 0). */
    tile?: Snippet<[G, number]>;
    /** The most tiles across: 6, or 8 for a wide row. */
    most?: 6 | 8;
  } = $props();

  const shown = $derived(offset > 0 ? games.slice(offset) : games);

  /** The CSS container steps, in rem, widest first: under 52rem → 4, under 36 → 3, under 24 → 2. */
  function measure(node: HTMLElement) {
    const ro = new ResizeObserver(([e]) => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const w = e.contentRect.width / rem;
      perRow = w <= 24 ? 2 : w <= 36 ? 3 : w <= 52 ? 4 : most === 8 && w > 72 ? 8 : 6;
    });
    ro.observe(node);
    return { destroy: () => ro.disconnect() };
  }
</script>

<div class="wrap" use:measure>
  <ul class="row" class:eight={most === 8} aria-label={label}>
    {#each shown as g, i (g.game_id)}
      <li class:rise-in={rise} style={rise ? `--rise-i: ${i}` : undefined}>
        {#if tile}
          {@render tile(g, offset + i)}
        {:else}
          <GameTile compact href={hrefFor(g.game_id)} name={g.name} year={g.year_published} thumbnail={g.thumbnail} />
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  /* The row measures itself, so the tile count follows the space it's given, not the window. */
  .wrap { container-type: inline-size; }
  .row {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: var(--space-sm);
  }
  .row > li { min-width: 0; display: flex; }
  .row > li > :global(*) { flex: 1; }

  /* One row at every width: fewer, wider tiles as the row narrows. */
  @container (max-width: 52rem) {
    .row { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .row > li:nth-child(n + 5) { display: none; }
  }
  @container (max-width: 36rem) {
    .row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .row > li:nth-child(n + 4) { display: none; }
  }
  @container (max-width: 24rem) {
    .row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .row > li:nth-child(n + 3) { display: none; }
  }
  .row:not(.eight) > li:nth-child(n + 7) { display: none; }
  /* Eight across only where a row is wide; six below that, and the steps above from there. */
  .row.eight > li:nth-child(n + 9) { display: none; }
  @container (min-width: 72.01rem) {
    .row.eight { grid-template-columns: repeat(8, minmax(0, 1fr)); }
  }
  @container (max-width: 72rem) {
    .row.eight > li:nth-child(n + 7) { display: none; }
  }
</style>
