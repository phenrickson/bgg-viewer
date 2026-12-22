<script lang="ts">
  /**
   * `/top-games` — the top games of each year by geek rating, three ways (spec:
   * `docs/superpowers/specs/2026-12-21-top-games-by-year-design.md`):
   *
   * - Winners: each year's #1, a row per decade. A year opens its top 25 under its row.
   * - Year by year: a row per year, its top ten across.
   * - Timeline: a strip of years, and the picked year's top 10 or 25 with room for facts.
   *
   * One query answers all three. The question (view, year, how many) lives in the URL; which
   * game is open doesn't, and closes when the question changes.
   */
  import { tick, untrack } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { initCatalog, catalog, query } from '$lib/catalog/catalog.svelte';
  import {
    byDecade,
    groupByYear,
    readQuestion,
    toTopGame,
    topByYearSql,
    writeQuestion,
    TOP_N,
    type Question,
    type View,
    type YearTop
  } from '$lib/catalog/top-by-year';
  import GameTile from '$lib/catalog/GameTile.svelte';
  import OpenPanel from '$lib/catalog/OpenPanel.svelte';
  import { Button } from '$lib/components/ui/button';
  import { SegmentedControl } from '$lib/components/ui/segmented-control';
  import { Container, Stack } from '$lib/components/ui/layout';
  import GameList from './GameList.svelte';
  import TileGrid from './TileGrid.svelte';
  import YearStrip from './YearStrip.svelte';

  const VIEW_OPTIONS: { value: View; label: string }[] = [
    { value: 'winners', label: 'Winners' },
    { value: 'years', label: 'Year by year' },
    { value: 'timeline', label: 'Timeline' }
  ];
  const COUNT_OPTIONS: { value: 10 | 25; label: string }[] = [
    { value: 10, label: 'Top 10' },
    { value: 25, label: 'Top 25' }
  ];
  /** How many Year by year shows: one row of ten. */
  const ROW_N = 10;

  // --- The games ---------------------------------------------------------------------------
  let years = $state.raw<YearTop[]>([]);
  let failed = $state(false);
  let attempt = $state(0);
  const decades = $derived(byDecade(years));

  $effect(() => {
    initCatalog();
  });
  let token = 0;
  $effect(() => {
    attempt;
    // Box art loads after the catalog: read the games again once it's in.
    catalog.thumbnailsReady;
    if (catalog.status !== 'ready') return;
    const mine = ++token;
    query(topByYearSql(new Date().getFullYear()))
      .then((rows) => {
        if (mine !== token) return;
        years = groupByYear(rows.map(toTopGame));
        failed = false;
      })
      .catch((e) => {
        if (mine !== token) return;
        failed = true;
        console.error('top games query failed', e);
      });
  });
  function retry() {
    failed = false;
    attempt++;
    initCatalog();
  }

  // --- The question, from the URL ------------------------------------------------------------
  const question = $derived(readQuestion($page.url.searchParams, years.map((y) => y.year)));
  const linkTo = (patch: Partial<Question>) => `/top-games${writeQuestion({ ...question, ...patch })}`;
  const ask = (patch: Partial<Question>, replaceState = false) =>
    goto(linkTo(patch), { keepFocus: true, noScroll: true, replaceState });

  /** The last year looked at, so Timeline starts there however you got to it. */
  let lastYear = $state<number | null>(null);
  $effect(() => {
    if (question.year != null) lastYear = question.year;
  });
  /** In Winners a year means "opened", so only Timeline carries one across. */
  const setView = (view: View) => ask({ view, year: view === 'timeline' ? lastYear : null });

  const picked = $derived(years.find((y) => y.year === question.year) ?? null);

  // --- What's open ---------------------------------------------------------------------------
  let openId = $state<number | null>(null);
  function toggleGame(id: number) {
    hold(`[data-game="${id}"]`);
    openId = openId === id ? null : id;
  }
  function toggleYear(year: number) {
    hold(`[data-year="${year}"]`);
    return ask({ year: question.year === year ? null : year });
  }
  $effect(() => {
    // Another view, year or depth closes the game.
    $page.url.search;
    openId = null;
  });

  /**
   * Opening something closes what was open, and a tall panel vanishing above it would carry the
   * tile you just clicked up off the screen. So the tile is measured at the click, and once the
   * page has changed the scroll makes up the difference after. (`OpenPanel` then scrolls its panel into view.)
   */
  let body = $state<HTMLElement | null>(null);
  let held: { cell: Element; top: number } | null = null;
  function hold(selector: string) {
    const cell = body?.querySelector(selector);
    held = cell ? { cell, top: cell.getBoundingClientRect().top } : null;
  }
  $effect(() => {
    openId;
    question.year;
    if (held?.cell.isConnected) {
      const moved = held.cell.getBoundingClientRect().top - held.top;
      const scroller = body?.closest('.content');
      if (moved && scroller) scroller.scrollTop += moved;
    }
    held = null;
  });

  /** Closed from inside the panel: the keyboard goes back to the year it was about. */
  async function closeYear(year: number) {
    await toggleYear(year);
    await tick();
    body?.querySelector<HTMLElement>(`[data-year="${year}"] [aria-expanded]`)?.focus();
  }

  // A view starts at its top. (The app shell scrolls, not the window, so a year link far down
  // Year by year would otherwise land part way down Timeline.)
  let top = $state<HTMLElement | null>(null);
  let shownView: View | null = null;
  $effect(() => {
    const view = question.view;
    untrack(() => {
      // 'end' of the heading: as far up as the page goes.
      if (shownView && shownView !== view) top?.scrollIntoView({ block: 'end' });
      shownView = view;
    });
  });
</script>

<svelte:head><title>Top games by year · Boardgame-Viz</title></svelte:head>

<Container size="wide">
  <div class="page" bind:this={body}>
    <div class="top rise-in" bind:this={top}>
      <div>
        <h1>Top games by year</h1>
        <p class="lede">The highest geek ratings from each year.</p>
      </div>
      <div class="controls">
        {#if question.view === 'timeline'}
          <SegmentedControl label="How many" size="md" options={COUNT_OPTIONS} value={question.count} onchange={(count) => ask({ count })} />
        {/if}
        <SegmentedControl label="View" size="md" options={VIEW_OPTIONS} value={question.view} onchange={setView} />
      </div>
    </div>

    {#if catalog.status === 'error' || failed}
      <p class="msg">Couldn’t load the catalog. <Button variant="link" onclick={retry}>Try again</Button></p>
    {:else if !years.length}
      <p class="msg">Warming the catalog…</p>
    {:else if question.view === 'winners'}
      <div class="rows">
        {#each decades as d, i (d.decade)}
          <section class="labelled rise-in" style="--rise-i: {i + 1}">
            <h2>{d.decade}s</h2>
            <TileGrid size="small" label="The top game of each year, {d.decade}s">
              {#each d.years as y (y.year)}
                {@const g = y.games[0]}
                {@const open = question.year === y.year}
                <div class="opens" data-year={y.year} data-open={open || undefined} data-dim={(question.year != null && !open) || undefined}>
                  <GameTile
                    lead={y.year}
                    hideName
                    href="/games/{g.game_id}"
                    name={g.name}
                    thumbnail={g.thumbnail}
                    onopen={() => toggleYear(y.year)}
                    expanded={open}
                  />
                </div>
                {#if open}
                  <OpenPanel>
                    <div class="sheet-head">
                      <h3>Top {TOP_N} of {y.year}</h3>
                      <Button variant="ghost" size="icon-sm" aria-label="Close {y.year}" onclick={() => closeYear(y.year)}>×</Button>
                    </div>
                    <GameList games={y.games} size="small" label="Top games of {y.year}" {openId} dim={openId != null} onopen={toggleGame} />
                  </OpenPanel>
                {/if}
              {/each}
            </TileGrid>
          </section>
        {/each}
      </div>
    {:else if question.view === 'years'}
      <div class="rows">
        {#each years as y, i (y.year)}
          <section class="labelled rise-in" style="--rise-i: {Math.min(i + 1, 6)}">
            <h2><a href={linkTo({ view: 'timeline', year: y.year })} title="Open {y.year} in Timeline">{y.year}</a></h2>
            <GameList games={y.games.slice(0, ROW_N)} size="small" label="Top games of {y.year}" {openId} dim={openId != null} onopen={toggleGame} />
          </section>
        {/each}
      </div>
    {:else if picked}
      <div class="rise-in" style="--rise-i: 1">
        <Stack gap="md">
          <YearStrip {decades} year={picked.year} onpick={(year) => ask({ year }, true)} />
          {@const shown = picked.games.slice(0, question.count)}
          <!-- The strip already marks the year: the heading says what the list is. -->
          <h2 class="now" aria-live="polite">{picked.year} <span class="what">Top {shown.length} by geek rating</span></h2>
          <GameList games={shown} size="large" label="Top games of {picked.year}" {openId} dim={openId != null} onopen={toggleGame} />
        </Stack>
      </div>
    {/if}
  </div>
</Container>

<style>
  /* The page measures itself: labels sit beside their row, or above it when it's narrow. */
  .page {
    container-type: inline-size; padding-bottom: var(--space-xl);
  }

  /* Space above the heading, as Discover and Recommend have, so the pages start at one height. */
  .top {
    display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
    gap: var(--space-md) var(--space-lg);
    padding-top: var(--space-lg); margin-bottom: var(--space-lg);
  }
  h1 {
    font-size: var(--text-display);
    font-weight: 750; letter-spacing: -0.03em; line-height: 1.05;
    margin: 0; text-wrap: balance;
  }
  .lede { font-size: 1.1rem; color: var(--muted-foreground); margin: 0.6rem 0 0; }
  .controls { display: flex; flex-wrap: wrap; gap: var(--space-sm); }

  .labelled {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-sm);
    padding: var(--space-md) 0; border-top: 1px solid var(--border);
  }
  .labelled h2 {
    margin: 0; font-size: 1.4rem; font-weight: 750; letter-spacing: -0.03em; line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  h2 a { color: inherit; text-decoration: none; }
  h2 a:hover { color: var(--primary); }
  h2 a:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 2px; }
  @container (min-width: 48rem) {
    .labelled { grid-template-columns: 4rem minmax(0, 1fr); gap: var(--space-md); }
  }
  @container (min-width: 75rem) {
    .labelled { grid-template-columns: 5.5rem minmax(0, 1fr); }
    .labelled h2 { font-size: 1.7rem; }
  }

  .sheet-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); }
  h3 { margin: 0; font-size: 1.1rem; font-weight: 700; letter-spacing: -0.01em; }
  .now {
    margin: 0; font-size: 2.25rem; font-weight: 750; letter-spacing: -0.03em; line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .now .what {
    margin-left: 0.4rem; font-size: 1.1rem; font-weight: 500; letter-spacing: -0.01em;
    color: var(--muted-foreground);
  }
  .msg { padding: var(--space-xl) 0; text-align: center; color: var(--muted-foreground); font-size: 0.88rem; }
</style>
