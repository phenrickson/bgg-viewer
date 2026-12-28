<script lang="ts">
  /**
   * PROTOTYPE — one shelf recipe, queried and drawn. The query waits until the shelf is near
   * the screen, so a long page of shelves costs only what's looked at.
   */
  import { catalog, query } from '$lib/catalog/catalog.svelte';
  import GameTile from '$lib/catalog/GameTile.svelte';
  import Shelf from './Shelf.svelte';
  import { seeAllHref, shelfSql, toShelfGame, type Shelf as Recipe, type ShelfGame } from './shelves';

  let {
    shelf,
    ranked = false,
    level = 2,
    wall = false,
    wrap,
    minGames = 1
  }: {
    shelf: Recipe;
    ranked?: boolean;
    level?: 2 | 3;
    wall?: boolean;
    /** Narrows the shelf further, e.g. to the signed-in user's collection. */
    wrap?: (where: string) => string;
    /** Fewer games than this and the shelf leaves the page: a near-empty row is noise. */
    minGames?: number;
  } = $props();

  let games = $state.raw<ShelfGame[]>([]);
  let loading = $state(true);
  let near = $state(false);

  function nearby(node: HTMLElement) {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (near = true), { rootMargin: '600px 0px' });
    io.observe(node);
    return { destroy: () => io.disconnect() };
  }

  let token = 0;
  $effect(() => {
    if (!near || catalog.status !== 'ready') return;
    catalog.thumbnailsReady;
    catalog.collectionUsername; // re-query when the collection filter comes or goes
    const mine = ++token;
    loading = true;
    query(shelfSql(shelf, 24, wrap))
      .then((rows) => {
        if (mine !== token) return;
        games = rows.map(toShelfGame);
        loading = false;
      })
      .catch((e) => {
        loading = false;
        console.error('shelf query failed', shelf.id, e);
      });
  });
</script>

{#snippet rankedTile(g: ShelfGame, i: number)}
  <GameTile compact lead={i + 1} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} />
{/snippet}

<div use:nearby class:gone={!loading && games.length < minGames}>
  <Shelf title={shelf.title} why={shelf.why} href={seeAllHref(shelf)} {games} {loading} {level} {wall} tile={ranked && !wall ? rankedTile : undefined} />
</div>

<style>
  .gone { display: none; }
</style>
