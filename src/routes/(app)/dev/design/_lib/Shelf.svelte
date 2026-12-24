<script lang="ts" generics="G extends RowGame">
  /**
   * PROTOTYPE — a shelf: a titled `GameTileRow` that pages a row at a time. Would move to
   * `$lib/catalog` if a direction using it is picked.
   *
   * Paging rather than a sideways scroller: the layout rule is vertical scroll only, a pager
   * keeps whole tiles on screen (never a cover cut in half at the edge), and it's the same for
   * mouse, touch and keyboard. "See all" hands the shelf's question to Explore.
   */
  import type { Snippet } from 'svelte';
  import GameTileRow, { type RowGame } from '$lib/catalog/GameTileRow.svelte';
  import GameTile from '$lib/catalog/GameTile.svelte';
  import TileGrid from '../../../top-games/TileGrid.svelte';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';

  let {
    title,
    why = '',
    href = '',
    seeAll = 'See all',
    games,
    loading = false,
    tile,
    level = 2,
    wall = false
  }: {
    title: string;
    why?: string;
    /** Where "See all" goes (Explore with this shelf's filters). */
    href?: string;
    seeAll?: string;
    games: G[];
    loading?: boolean;
    tile?: Snippet<[G, number]>;
    level?: 2 | 3;
    /** A wall: Top games by year's ten-across grid, no paging. */
    wall?: boolean;
  } = $props();

  let perRow = $state(6);
  let page = $state(0);
  const pages = $derived(Math.max(1, Math.ceil(games.length / perRow)));
  $effect(() => {
    // A narrower row has more pages; never sit past the last.
    if (page > pages - 1) page = pages - 1;
  });
</script>

<section class="shelf">
  <header>
    <div class="t">
      <svelte:element this={level === 2 ? 'h2' : 'h3'} class="title">
        {#if href}<a {href}>{title}</a>{:else}{title}{/if}
      </svelte:element>
      {#if why}<p class="why">{why}</p>{/if}
    </div>
    <div class="ctl">
      {#if href}<a class="all" {href}>{seeAll}<span aria-hidden="true">→</span></a>{/if}
      {#if pages > 1 && !wall}
        <button type="button" aria-label="Previous {title}" disabled={page === 0} onclick={() => (page -= 1)}><ChevronLeft /></button>
        <button type="button" aria-label="Next {title}" disabled={page >= pages - 1} onclick={() => (page += 1)}><ChevronRight /></button>
      {/if}
    </div>
  </header>
  {#if loading && !games.length}
    <div class="ghost" aria-hidden="true">{#each { length: 6 } as _}<span></span>{/each}</div>
  {:else if !games.length}
    <p class="why">No games.</p>
  {:else if wall}
    <TileGrid size="small" label={title}>
      {#each games.slice(0, 10) as g, i (g.game_id)}
        {#if tile}{@render tile(g, i)}{:else}<GameTile lead={i + 1} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} />{/if}
      {/each}
    </TileGrid>
  {:else}
    <GameTileRow {games} hrefFor={(id) => `/games/${id}`} label={title} offset={page * perRow} bind:perRow {tile} most={8} />
  {/if}
</section>

<style>
  .shelf { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; }
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-md); }
  .t { min-width: 0; }
  .title { margin: 0; font-size: 1.2rem; font-weight: 720; letter-spacing: -0.02em; line-height: 1.2; }
  h3.title { font-size: 1.05rem; }
  .title a { color: inherit; text-decoration: none; }
  .title a:hover { color: var(--primary); }
  .why { margin: 0.15rem 0 0; font-size: 0.85rem; color: var(--muted-foreground); }
  .ctl { flex: none; display: flex; align-items: center; gap: 0.25rem; }
  .all {
    margin-right: 0.35rem; font-size: 0.85rem; font-weight: 550; color: var(--muted-foreground);
    text-decoration: none; white-space: nowrap; display: inline-flex; gap: 0.25rem;
  }
  .all:hover { color: var(--primary); }
  button {
    display: inline-flex; align-items: center; justify-content: center;
    width: 2rem; height: 2rem; border-radius: 999px; border: 1px solid var(--border);
    background: var(--card); color: var(--foreground); cursor: pointer;
  }
  button :global(svg) { width: 1rem; height: 1rem; }
  button:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
  button:disabled { opacity: 0.35; cursor: default; }
  button:focus-visible, .all:focus-visible, .title a:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
  .ghost { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--space-sm); }
  .ghost span { aspect-ratio: 4 / 3.6; border-radius: var(--radius); background: var(--muted); }
</style>
