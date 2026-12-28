<script lang="ts">
  /**
   * PROTOTYPE — three ways out of Explore's List / Visualize all-or-nothing. Same scope, same
   * Rail, same URL as /games (so any Explore link works here with `/dev/design/explore` in
   * front); only the arrangement of the right-hand side changes, plus plainer words.
   *
   * - `a` · Side panel: the table stays the workspace; "About these games" (summary,
   *   signature, the charts) sits beside it, always on. Both at once, on a wide screen.
   * - `b` · One page: the right side becomes a document you scroll: summary, the best of
   *   these as covers, what sets them apart, the shape, every game in a table, then charts.
   *   The same page a designer's profile is, for any filter.
   * - `c` · Lenses: today's layout, with Covers added beside Table and Charts and the strip
   *   renamed. The cheap step.
   * - `d` · Simple + Advanced: a simpler layer on top of today's tool. Search, five common
   *   questions and a sort over covers, with a one-line summary. "Advanced" opens today's rail,
   *   shape strip and charts. A link carrying a filter the simple layer can't show opens in
   *   Advanced, so nothing is filtered out of sight.
   *
   * Wide-screen prototype: below 900px it stacks, and the phone sheet isn't wired.
   */
  import { untrack } from 'svelte';
  import { page } from '$app/stores';
  import { afterNavigate } from '$app/navigation';
  import { initCatalog, query, catalog, appendCollectionFilter, clearCollectionFilter } from '$lib/catalog/catalog.svelte';
  import { DEFAULT_SCOPE, toWhere, universeWhere, scopeToParams, scopeFromParams, activeFilters, type Scope } from '$lib/catalog/scope';
  import Rail from '$lib/catalog/Rail.svelte';
  import FilterChips from '$lib/catalog/FilterChips.svelte';
  import ShapeStrip from '$lib/catalog/views/ShapeStrip.svelte';
  import GameList from '$lib/catalog/views/GameList.svelte';
  import AnalysisPanel from '$lib/catalog/AnalysisPanel.svelte';
  import { Container } from '$lib/components/ui/layout';
  import * as Card from '$lib/components/ui/card';
  import { mapHref } from '$lib/map/route';
  import ProtoNav from '../_lib/ProtoNav.svelte';
  import Summary from '../_lib/Summary.svelte';
  import Signature from '../_lib/Signature.svelte';
  import CoverGrid from '../_lib/CoverGrid.svelte';
  import Shelf from '../_lib/Shelf.svelte';
  import { toShelfGame, type ShelfGame } from '../_lib/shelves';
  import QuickFilters from '../_lib/QuickFilters.svelte';
  import { isSimple, toSimple, clearSimple } from '../_lib/simple';
  import type { CoverSort } from '../_lib/CoverGrid.svelte';
  import { SegmentedControl } from '$lib/components/ui/segmented-control';
  import type { Trait } from '../_lib/profile';

  import type { PageData } from './$types';
  let { data }: { data: PageData } = $props();

  $effect(() => {
    initCatalog();
  });

  let scope = $state<Scope>(scopeFromParams(new URLSearchParams(location.search)));
  afterNavigate(() => {
    scope = scopeFromParams(new URLSearchParams(location.search));
  });

  type V = 'a' | 'b' | 'c' | 'd';
  const v = $derived(($page.url.searchParams.get('v') as V) || 'd');
  const withV = (k: V) => {
    const p = scopeToParams(scope);
    p.set('v', k);
    return `?${p}`;
  };
  const variants = $derived(
    (['d', 'a', 'b', 'c'] as V[]).map((k) => ({
      href: withV(k),
      label: { a: 'A · Side panel', b: 'B · One page', c: 'C · Lenses', d: 'D · Simple + Advanced' }[k],
      on: v === k
    }))
  );

  /**
   * D's two layers. Advanced is in the URL (`adv=1`), and a scope the simple layer can't show
   * opens in it. Leaving Advanced keeps the filters the simple layer has words for and drops
   * the rest, and the button says how many first.
   */
  let advanced = $state(new URLSearchParams(location.search).get('adv') === '1' || untrack(() => !isSimple(scope)));
  afterNavigate(() => {
    if (!isSimple(scope)) advanced = true;
  });
  const dropped = $derived(advanced && !isSimple(scope) ? activeFilters(scope).length - activeFilters(toSimple(scope)).length : 0);
  function setAdvanced(on: boolean) {
    if (!on && !isSimple(scope)) scope = toSimple(scope);
    advanced = on;
  }
  let sort = $state<CoverSort>('best');
  let showAs = $state<'covers' | 'table'>('covers');

  const ready = $derived(catalog.status === 'ready');
  const where = $derived(ready ? appendCollectionFilter(toWhere(scope)) : null);
  const baseWhere = $derived(ready ? appendCollectionFilter(universeWhere(scope)) : null);

  // Mirror the scope to the URL, keeping the direction.
  $effect(() => {
    if (!ready) return;
    const p = scopeToParams(scope);
    p.set('v', v);
    if (v === 'd' && advanced) p.set('adv', '1');
    history.replaceState(history.state, '', `?${p}`);
  });

  let total = $state<number | null>(null);
  let universeTotal = $state<number | null>(null);
  let t1 = 0;
  $effect(() => {
    if (where == null || baseWhere == null) return;
    const [w, b] = [where, baseWhere];
    const mine = ++t1;
    Promise.all([
      query<{ n: number }>(`SELECT COUNT(*)::INT AS n FROM catalog WHERE ${w}`),
      query<{ n: number }>(`SELECT COUNT(*)::INT AS n FROM catalog WHERE ${b}`)
    ]).then(([a, c]) => {
      if (mine !== t1) return;
      total = a[0]?.n ?? 0;
      universeTotal = c[0]?.n ?? 0;
    });
  });

  /** The best of the current games, for B's shelf. */
  let best = $state.raw<ShelfGame[]>([]);
  let t2 = 0;
  $effect(() => {
    if (where == null || v !== 'b') return;
    const w = where;
    catalog.thumbnailsReady;
    const mine = ++t2;
    const order = scope.universe === 'upcoming' ? 'c.predicted_geek_rating' : 'c.geek_rating';
    query(
      `SELECT c.game_id, c.name, c.year_published, t.thumbnail, c.geek_rating, c.average_rating, c.average_weight, c.users_rated
       FROM catalog c LEFT JOIN thumbnails t USING (game_id) WHERE ${w} ORDER BY ${order} DESC NULLS LAST, c.game_id LIMIT 24`
    ).then((r) => mine === t2 && (best = r.map(toShelfGame)));
  });

  /** Plain words: "rated games", "upcoming games", "of the top 10,000". */
  const what = $derived(scope.universe === 'upcoming' ? 'upcoming games' : scope.rankedOnly ? 'of the top 10,000' : 'rated games');
  const narrowed = $derived(total != null && universeTotal != null && total < universeTotal);

  /** A signature row adds itself as a filter (and a second click on a filtered one is a no-op). */
  function addTrait(t: Trait) {
    if (!scope[t.col].includes(t.value)) scope[t.col] = [...scope[t.col], t.value];
  }

  type Lens = 'table' | 'covers' | 'charts';
  let lens = $state<Lens>('table');
</script>

<svelte:head><title>Explore (prototype) · Boardgame-Viz</title></svelte:head>

{#snippet head()}
  <div class="chead">
    <p class="count">
      <b class="tnum">{total?.toLocaleString() ?? '—'}</b>
      {#if narrowed}<span class="dim">of {universeTotal?.toLocaleString()} {what}</span>{:else}<span class="dim">{what}</span>{/if}
    </p>
    <FilterChips
      bind:scope
      extra={catalog.collectionUsername ? [{ id: 'collection', kind: 'Collection', label: catalog.collectionUsername, onclear: clearCollectionFilter }] : []}
      onclear={() => {
        scope = { ...DEFAULT_SCOPE, universe: scope.universe };
        clearCollectionFilter();
      }}
    />
    <span class="right">
      {#if v === 'c' || v === 'd'}
        <span class="viewtoggle" role="group" aria-label="View">
          {#each [['table', 'Table'], ['covers', 'Covers'], ['charts', 'Charts']] as [k, label] (k)}
            <button type="button" class:on={lens === k} aria-pressed={lens === k} onclick={() => (lens = k as Lens)}>{label}</button>
          {/each}
        </span>
      {/if}
      <a class="tomap" href={mapHref(scope)} data-sveltekit-preload-data="off">Map<span aria-hidden="true">→</span></a>
    </span>
  </div>
  {#if where}
    <Summary {where} />
  {/if}
{/snippet}

{#snippet layers()}
  <SegmentedControl
    label="Layer"
    size="md"
    value={advanced}
    onchange={setAdvanced}
    options={[
      { value: false, label: 'Simple', title: dropped ? `Keeps the filters Simple can show and clears ${dropped} it can't` : 'Search, a few questions and covers' },
      { value: true, label: 'Advanced', title: 'Every filter, the shape of the set, the table and charts' }
    ]}
  />
{/snippet}

<Container size="wide" fill={v === 'a' || v === 'c' || (v === 'd' && advanced)}>
  <ProtoNav {variants} note="Same URL as /games: try any filter" />
  {#if !ready || where == null || baseWhere == null}
    <p class="msg">Warming the catalog…</p>
  {:else if v === 'd' && !advanced}
    <!-- D, simple layer: one column, results first. -->
    <div class="simple">
      <div class="dbar">
        <input
          class="search"
          type="search"
          placeholder="Search by name"
          aria-label="Search games by name"
          value={scope.q}
          oninput={(e) => (scope = { ...scope, q: e.currentTarget.value })}
        />
        {@render layers()}
      </div>
      <div class="drow">
        <QuickFilters bind:scope />
        {#if activeFilters(scope).length}
          <button type="button" class="clearall" onclick={() => (scope = clearSimple(scope))}>Clear all</button>
        {/if}
        <span class="right">
          {#if showAs === 'covers'}
            <label class="sortby">Sort
              <select bind:value={sort}>
                <option value="best">Best</option>
                <option value="popular">Most rated</option>
                <option value="new">Newest</option>
                <option value="rating">Highest average</option>
              </select>
            </label>
          {/if}
          <SegmentedControl
            label="Show as"
            size="md"
            value={showAs}
            onchange={(x) => (showAs = x)}
            options={[{ value: 'covers', label: 'Covers' }, { value: 'table', label: 'Table' }]}
          />
        </span>
      </div>
      <Summary {where}>
        {#snippet lead()}<b class="tnum">{total?.toLocaleString() ?? '—'}</b> {what}{/snippet}
      </Summary>
      {#if showAs === 'covers'}
        <CoverGrid {where} upcoming={scope.universe === 'upcoming'} {sort} />
      {:else}
        <div class="tablebox"><GameList {where} universe={scope.universe} /></div>
      {/if}
    </div>
  {:else}
    {#if v === 'd'}
      <div class="dbar adv">
        <span class="dim">
          Advanced: every filter, the shape of the set, the table and charts.{#if dropped}
            Simple can't show {dropped === 1 ? '1 of these filters' : `${dropped} of these filters`}, so switching clears {dropped === 1 ? 'it' : 'them'}.{/if}
        </span>
        {@render layers()}
      </div>
    {/if}
    <div class="workspace v{v}">
      <div class="sidebar">
        <Rail bind:scope {where} bggUsername={data.user?.bgg_username ?? null} />
      </div>

      {#if v === 'a'}
        <div class="canvas">
          {@render head()}
          <div class="pair">
            <div class="main"><GameList {where} universe={scope.universe} /></div>
            <aside class="about" aria-label="About these games">
              <section>
                <h2 class="ah">What sets these apart</h2>
                <p class="sub">Compared with all rated games. Click one to filter by it.</p>
                <div class="sigbox"><Signature {where} onpick={addTrait} compact limit={5} /></div>
              </section>
              <section>
                <h2 class="ah">Charts</h2>
                <AnalysisPanel {where} {baseWhere} universe={scope.universe} bind:scope />
              </section>
            </aside>
          </div>
        </div>
      {:else if v === 'b'}
        <div class="doc">
          <div class="headbox">{@render head()}</div>
          <Shelf title="The best of these" why="Highest geek rating first." games={best} />
          <ShapeStrip {where} {baseWhere} bind:scope title="At a glance" hint="drag across a chart to narrow" />
          <Card.Root class="min-w-0">
            <Card.Header>
              <Card.Title>What sets these apart</Card.Title>
              <Card.Description>Far more common here than across all rated games. Click one to filter by it.</Card.Description>
            </Card.Header>
            <Card.Content class="sigbox"><Signature {where} onpick={addTrait} /></Card.Content>
          </Card.Root>
          <section>
            <h2 class="dh">Every game</h2>
            <div class="tablebox"><GameList {where} universe={scope.universe} /></div>
          </section>
          <section>
            <h2 class="dh">Charts</h2>
            <AnalysisPanel {where} {baseWhere} universe={scope.universe} bind:scope />
          </section>
        </div>
      {:else}
        <!-- C, and D's advanced layer. -->
        <div class="canvas">
          {@render head()}
          <ShapeStrip {where} {baseWhere} bind:scope title="At a glance" hint="drag across a chart to narrow" />
          {#if lens === 'covers'}
            <div class="scrollbox"><CoverGrid {where} upcoming={scope.universe === 'upcoming'} /></div>
          {:else if lens === 'charts'}
            <AnalysisPanel {where} {baseWhere} universe={scope.universe} bind:scope />
          {:else}
            <GameList {where} universe={scope.universe} />
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</Container>

<style>
  .msg { padding: var(--space-xl) 0; text-align: center; color: var(--muted-foreground); }
  .workspace {
    display: grid; grid-template-columns: 16rem minmax(0, 1fr); gap: var(--space-lg);
    height: 100%; min-height: 0;
  }
  .workspace.vb { height: auto; align-items: start; }
  .sidebar { display: flex; flex-direction: column; min-height: 0; }
  .sidebar :global(.rail) { flex: 1 1 auto; }
  /* B: the rail stays put while the document scrolls past it. */
  .vb .sidebar { position: sticky; top: 0; }
  :global(.sigbox) { container-type: inline-size; }
  .canvas { display: flex; flex-direction: column; gap: var(--space-md); min-width: 0; min-height: 0; container-type: inline-size; }

  .chead { display: flex; align-items: baseline; gap: var(--space-md) var(--space-lg); flex-wrap: wrap; }
  .count { margin: 0; font-size: 0.95rem; white-space: nowrap; }
  .count b { font-size: 1.4rem; font-weight: 750; letter-spacing: -0.02em; margin-right: 0.25rem; }
  .dim { color: var(--muted-foreground); }
  .tnum { font-variant-numeric: tabular-nums; }
  .right { margin-left: auto; display: inline-flex; align-items: center; gap: 0.3rem; }
  .viewtoggle { display: inline-flex; gap: 0.3rem; }
  .viewtoggle button {
    border: 1px solid var(--border); border-radius: 6px; background: var(--card); color: var(--muted-foreground);
    cursor: pointer; font: inherit; font-size: 0.85rem; font-weight: 550; padding: 0.4rem 1rem;
  }
  .viewtoggle button.on { border-color: var(--primary); color: var(--primary); background: color-mix(in oklch, var(--primary) 10%, transparent); font-weight: 650; }
  .tomap { padding: 0.4rem 0.6rem; border-radius: 6px; color: var(--muted-foreground); font-size: 0.85rem; font-weight: 550; text-decoration: none; display: inline-flex; gap: 0.3rem; }
  .tomap:hover { color: var(--primary); }

  /* A: table and panel side by side, each scrolling on its own. */
  .pair { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 24rem; gap: var(--space-lg); }
  .main { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
  .about { min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: var(--space-lg); padding-right: 0.25rem; container-type: inline-size; }
  .about :global(.wrap) { overflow: visible; border: 0; background: none; }
  .ah { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted-foreground); }
  .sub { margin: 0.2rem 0 0.4rem; font-size: 0.8rem; color: var(--muted-foreground); }
  .sigbox { container-type: inline-size; }
  @container (max-width: 70rem) {
    .pair { grid-template-columns: minmax(0, 1fr) 20rem; }
  }

  /* B: a document. */
  .doc { display: flex; flex-direction: column; gap: var(--space-xl); min-width: 0; container-type: inline-size; padding-bottom: var(--space-xl); }
  .headbox { display: flex; flex-direction: column; gap: var(--space-sm); }
  .dh { margin: 0 0 var(--space-sm); font-size: 1.2rem; font-weight: 720; letter-spacing: -0.02em; }
  .tablebox { height: 40rem; display: flex; flex-direction: column; min-height: 0; }

  /* D */
  .simple { display: flex; flex-direction: column; gap: var(--space-md); min-width: 0; padding-bottom: var(--space-xl); container-type: inline-size; }
  .dbar { display: flex; align-items: center; gap: var(--space-md); flex-wrap: wrap; }
  .dbar.adv { justify-content: space-between; margin-bottom: var(--space-md); font-size: 0.85rem; }
  .search {
    flex: 1 1 18rem; max-width: 36rem; font: inherit; font-size: 1rem;
    padding: 0.6rem 0.9rem; border-radius: var(--radius); border: 1px solid var(--border);
    background: var(--card); color: var(--foreground);
  }
  .search:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .dbar :global(.seg) { margin-left: auto; }
  .drow { display: flex; align-items: center; gap: var(--space-sm) var(--space-md); flex-wrap: wrap; }
  .clearall { border: 0; background: none; cursor: pointer; font: inherit; font-size: 0.85rem; color: var(--muted-foreground); text-decoration: underline; text-underline-offset: 2px; }
  .clearall:hover { color: var(--foreground); }
  .sortby { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.85rem; color: var(--muted-foreground); }
  .sortby select { font: inherit; color: var(--foreground); background: var(--card); border: 1px solid var(--border); border-radius: 6px; padding: 0.3rem 0.5rem; }
  .simple :global(.sum) { margin: 0; }

  /* C */
  .scrollbox { flex: 1; min-height: 0; overflow-y: auto; }

  @media (max-width: 900px) {
    .workspace { grid-template-columns: 1fr; height: auto; }
    .workspace :global(.rail) { max-height: 20rem; }
    .vb .sidebar { position: static; }
    .pair { grid-template-columns: 1fr; }
  }
</style>
