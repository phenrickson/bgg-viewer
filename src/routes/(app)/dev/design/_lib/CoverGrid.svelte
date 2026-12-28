<script lang="ts" module>
  export type CoverSort = 'best' | 'popular' | 'new' | 'rating';
</script>

<script lang="ts">
  /**
   * PROTOTYPE — Explore's games as covers: the current filters, best first, on Top games by
   * year's grid and tiles. Takes the place `GameCards` (the unused card-grid prototype) was
   * holding, built from the shared parts instead of its own.
   */
  import { catalog, query } from '$lib/catalog/catalog.svelte';
  import GameTile from '$lib/catalog/GameTile.svelte';
  import Pager from '$lib/catalog/Pager.svelte';
  import ComplexityBadge from '$lib/catalog/encodings/ComplexityBadge.svelte';
  import { boxPlayersLabel } from '$lib/catalog/players';
  import { boxPlaytimeLabel } from '$lib/catalog/playtime';
  import UsersIcon from '@lucide/svelte/icons/users';
  import ClockIcon from '@lucide/svelte/icons/clock';
  import TileGrid from '../../../top-games/TileGrid.svelte';

  let {
    where,
    upcoming = false,
    size = 'large',
    pageSize = 30,
    sort = 'best'
  }: { where: string; upcoming?: boolean; size?: 'small' | 'large'; pageSize?: number; sort?: CoverSort } = $props();

  /** The orders a page of covers offers. "Best" is the geek rating (predicted, for upcoming). */
  const ORDER: Record<CoverSort, { rated: string; upcoming: string; said: string }> = {
    best: { rated: 'c.geek_rating DESC', upcoming: 'c.predicted_geek_rating DESC', said: 'best rated first' },
    popular: { rated: 'c.users_rated DESC', upcoming: 'c.predicted_users_rated DESC', said: 'most rated first' },
    new: { rated: 'c.year_published DESC', upcoming: 'c.year_published DESC', said: 'newest first' },
    rating: { rated: 'c.average_rating DESC', upcoming: 'c.predicted_rating DESC', said: 'highest average first' }
  };

  type Row = {
    game_id: number; name: string; year_published: number | null; thumbnail: string | null;
    rating: number | null; weight: number | null; min_players: number | null; max_players: number | null;
    min_playtime: number | null; max_playtime: number | null;
  };
  let rows = $state.raw<Row[]>([]);
  let total = $state(0);
  let page = $state(0);
  $effect(() => {
    where;
    sort;
    page = 0;
  });
  let token = 0;
  $effect(() => {
    const w = where;
    const offset = page * pageSize;
    const mine = ++token;
    catalog.thumbnailsReady;
    const rating = upcoming ? 'c.predicted_rating' : 'c.average_rating';
    const weight = upcoming ? 'c.predicted_complexity' : 'c.average_weight';
    const order = ORDER[sort][upcoming ? 'upcoming' : 'rated'];
    const tiebreak = upcoming ? 'c.predicted_geek_rating' : 'c.geek_rating';
    Promise.all([
      query<{ n: number }>(`SELECT COUNT(*)::INT AS n FROM catalog WHERE ${w}`),
      query(`SELECT c.game_id, c.name, c.year_published, t.thumbnail, ${rating} AS rating, ${weight} AS weight,
          c.min_players, c.max_players, c.min_playtime, c.max_playtime
        FROM catalog c LEFT JOIN thumbnails t USING (game_id)
        WHERE ${w} ORDER BY ${order} NULLS LAST, ${tiebreak} DESC NULLS LAST, c.game_id LIMIT ${pageSize} OFFSET ${offset}`)
    ]).then(([c, r]) => {
      if (mine !== token) return;
      total = c[0]?.n ?? 0;
      rows = r.map((x) => ({
        game_id: Number(x.game_id), name: String(x.name), year_published: x.year_published == null ? null : Number(x.year_published),
        thumbnail: (x.thumbnail as string | null) ?? null, rating: x.rating == null ? null : Number(x.rating),
        weight: x.weight == null ? null : Number(x.weight), min_players: x.min_players == null ? null : Number(x.min_players),
        max_players: x.max_players == null ? null : Number(x.max_players), min_playtime: x.min_playtime == null ? null : Number(x.min_playtime),
        max_playtime: x.max_playtime == null ? null : Number(x.max_playtime)
      }));
    });
  });
  const pages = $derived(Math.max(1, Math.ceil(total / pageSize)));
</script>

<div class="covers">
  <div class="bar">
    <span class="dim">{(page * pageSize + 1).toLocaleString()}–{Math.min(total, (page + 1) * pageSize).toLocaleString()} of {total.toLocaleString()} · {ORDER[sort].said}</span>
    {#if pages > 1}<Pager bind:page {pages} />{/if}
  </div>
  <TileGrid {size} label="Games">
    {#each rows as g, i (g.game_id)}
      {#if size === 'large'}
        <GameTile href="/games/{g.game_id}" name={g.name} year={g.year_published} thumbnail={g.thumbnail} rating={g.rating} rank={sort === 'best' ? page * pageSize + i + 1 : null}>
          {#snippet facts()}
            {@const players = boxPlayersLabel(g.min_players, g.max_players, true)}
            {@const time = boxPlaytimeLabel(g.min_playtime, g.max_playtime, true)}
            <ComplexityBadge weight={g.weight} />
            {#if players}<span class="f"><UsersIcon />{players}</span>{/if}
            {#if time}<span class="f"><ClockIcon />{time}</span>{/if}
          {/snippet}
        </GameTile>
      {:else}
        <GameTile lead={page * pageSize + i + 1} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} />
      {/if}
    {/each}
  </TileGrid>
</div>

<style>
  .covers { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-md); font-size: 0.85rem; }
  .dim { color: var(--muted-foreground); }
  .f { display: inline-flex; align-items: center; gap: 0.2rem; }
  .f :global(svg) { width: 0.85rem; height: 0.85rem; }
</style>
