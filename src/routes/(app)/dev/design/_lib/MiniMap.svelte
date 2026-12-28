<script lang="ts">
  /**
   * PROTOTYPE — where a set of games sits on the landscape map: every game faded behind, these
   * games on top, the deeper blue the more ratings. Whether someone stays in one corner or
   * ranges across the map shows at a glance, which no list or bar chart on the page can.
   *
   * The map's own positions (`fetchCoordinates`, shared and fetched once) drawn by the shared
   * canvas `Scatter`, so there's no new chart code: hover names a game, click pins it.
   */
  import { goto } from '$app/navigation';
  import { nameOf } from '$lib/catalog/catalog.svelte';
  import { fetchCoordinates, type CoordinateSet } from '$lib/map/coordinates';
  import Scatter from '$lib/charts/Scatter.svelte';

  let {
    games,
    height = 320
  }: {
    /** These games, with how many ratings each (for the colour) and a name to call out. */
    games: { game_id: number; users: number; name: string }[];
    height?: number;
  } = $props();

  let coords = $state.raw<CoordinateSet | null>(null);
  let failed = $state(false);
  $effect(() => {
    fetchCoordinates()
      .then((c) => (coords = c))
      .catch(() => (failed = true));
  });

  const points = $derived.by(() => {
    if (!coords) return [];
    const mine = new Map(games.map((g) => [g.game_id, g]));
    const [ux, uy] = coords.umap;
    const back = [];
    const front = [];
    for (let i = 0; i < coords.ids.length; i++) {
      const g = mine.get(coords.ids[i]);
      const p = { x: ux[i], y: uy[i], game_id: coords.ids[i] };
      if (g) front.push({ ...p, selected: true, c: Math.log10(Math.max(30, g.users)) });
      else back.push({ ...p, selected: false });
    }
    return [...back, ...front];
  });
  /** The five most-rated, named on the map. */
  const annotations = $derived.by(() => {
    if (!coords) return [];
    const c = coords;
    return [...games]
      .sort((a, b) => b.users - a.users)
      .slice(0, 5)
      .flatMap((g) => {
        const i = c.index.get(g.game_id);
        return i == null ? [] : [{ x: c.umap[0][i], y: c.umap[1][i], label: g.name }];
      });
  });
  const placed = $derived(points.filter((p) => p.selected).length);
</script>

{#if failed}
  <p class="msg">The map couldn't load.</p>
{:else if !coords}
  <p class="msg">Loading the map…</p>
{:else}
  <Scatter
    {points}
    {annotations}
    xLabel=""
    yLabel=""
    {height}
    colorDomain={[1.5, 5]}
    sizeBySelection
    interactive
    pointName={nameOf}
    onPointClick={(id) => goto(`/games/${id}`)}
  />
  {#if placed < games.length}
    <p class="msg small">{games.length - placed} of these games aren't on the map yet.</p>
  {/if}
{/if}

<style>
  .msg { margin: 0; padding: var(--space-lg) 0; text-align: center; color: var(--muted-foreground); font-size: 0.9rem; }
  .msg.small { padding: var(--space-xs, 0.25rem) 0 0; text-align: left; font-size: 0.8rem; }
</style>
