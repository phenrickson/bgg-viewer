<script lang="ts">
  /**
   * PROTOTYPE — a dashboard for games: an easier tool beside Explore, not a mode of it. One
   * page, top to bottom:
   *
   * 1. How many players, first and largest, because it's the question that rules games in or
   *    out. Best at N (the community's vote), or recommended at N (best or recommended).
   * 2. The plain filters: play time, weight, era, type (Explore D's pills, without Players).
   * 3. Four numbers for the games you've got: how many, and their typical rating, weight and
   *    play time.
   * 4. Four charts that are also filters: best player count, weight, play time and year. Each
   *    draws all rated games faintly behind the current ones; click a column or drag the years.
   * 5. Covers, with a sort, and "Open in Explore" for everything else.
   *
   * Everything writes the same `Scope` Explore reads, so the URL works there too, except
   * "recommended at N", which Explore can only ask as "recommended but not best" today.
   *
   * Built from what exists: MiniColumns, StackedColumns and MiniHistogram (ShapeStrip's and the
   * charts panel's), the aggregates SQL, QuickFilters and CoverGrid. The one new query counts
   * games per play-time band, in Discover's bands.
   */
  import { untrack } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { initCatalog, query, catalog } from '$lib/catalog/catalog.svelte';
  import { DEFAULT_SCOPE, COMPLEXITY_BANDS, toWhere, universeWhere, scopeToParams, scopeFromParams, activeFilters, type Scope } from '$lib/catalog/scope';
  import {
    summarySql,
    complexityBandsSql,
    bestAtDistributionSql,
    recommendedOnlyDistributionSql,
    gamesPerYearSql,
    measures,
    YEAR_DISPLAY_FLOOR,
    type Summary,
    type BandBin,
    type PlayerCountBin,
    type YearCount
  } from '$lib/catalog/aggregates';
  import { PLAYER_CHIPS, PLAYTIME_CHIPS } from '$lib/discover/dials';
  import { formatMinutes } from '$lib/catalog/playtime';
  import { exploreHref } from '$lib/map/route';
  import MiniColumns from '$lib/charts/MiniColumns.svelte';
  import StackedColumns from '$lib/charts/StackedColumns.svelte';
  import MiniHistogram from '$lib/charts/MiniHistogram.svelte';
  import ChartFigure from '$lib/charts/ChartFigure.svelte';
  import { SegmentedControl } from '$lib/components/ui/segmented-control';
  import { Container } from '$lib/components/ui/layout';
  import ProtoNav from '../_lib/ProtoNav.svelte';
  import QuickFilters from '../_lib/QuickFilters.svelte';
  import CoverGrid, { type CoverSort } from '../_lib/CoverGrid.svelte';

  $effect(() => {
    initCatalog();
  });

  // --- State: the shared Scope, plus "recommended at N" ------------------------------------
  const readGood = (p: URLSearchParams) => {
    const n = Number(p.get('good'));
    return Number.isInteger(n) && n > 0 ? n : null;
  };
  let scope = $state<Scope>(scopeFromParams(new URLSearchParams(location.search)));
  /** Recommended at N: best or recommended. Not a Scope field (see the note at the top). */
  let goodAt = $state<number | null>(readGood(new URLSearchParams(location.search)));
  afterNavigate(() => {
    const p = new URLSearchParams(location.search);
    scope = scopeFromParams(p);
    goodAt = readGood(p);
  });

  type Mode = 'best' | 'good';
  let mode = $state<Mode>(untrack(() => goodAt) != null ? 'good' : 'best');
  const playerCount = $derived(mode === 'good' ? goodAt : scope.bestAt);
  function pickPlayers(n: number | null) {
    const next = n === playerCount ? null : n;
    scope = { ...scope, bestAt: mode === 'best' ? next : null, recommendedAt: null, players: null };
    goodAt = mode === 'good' ? next : null;
  }
  function setMode(m: Mode) {
    const n = playerCount;
    mode = m;
    scope = { ...scope, bestAt: m === 'best' ? n : null, recommendedAt: null };
    goodAt = m === 'good' ? n : null;
  }

  let sort = $state<CoverSort>('best');

  const ready = $derived(catalog.status === 'ready');
  const goodSql = $derived(goodAt != null ? ` AND list_contains(recommended_player_counts, ${goodAt})` : '');
  const where = $derived(ready ? toWhere(scope) + goodSql : null);
  const baseWhere = $derived(ready ? universeWhere(scope) : null);
  const m = $derived(measures(scope.universe));
  const upcoming = $derived(scope.universe === 'upcoming');

  $effect(() => {
    if (!ready) return;
    const p = scopeToParams(scope);
    if (goodAt != null) p.set('good', String(goodAt));
    history.replaceState(history.state, '', p.size ? `?${p}` : location.pathname);
  });

  const anyFilter = $derived(activeFilters(scope).length > 0 || goodAt != null);
  function clearAll() {
    scope = { ...DEFAULT_SCOPE, universe: scope.universe };
    goodAt = null;
  }

  // --- Data -----------------------------------------------------------------------------------
  /** Games per play-time band, in Discover's bands (same cuts as PLAYTIME_CHIPS). */
  const playtimeBandsSql = (w: string) =>
    `SELECT CASE ${PLAYTIME_CHIPS.map((c, i) => `WHEN ${[c.min != null ? `max_playtime >= ${c.min}` : '', c.max != null ? `max_playtime <= ${c.max}` : ''].filter(Boolean).join(' AND ')} THEN ${i + 1}`).join(' ')} END AS band, COUNT(*)::INT AS n
     FROM catalog WHERE ${w} AND max_playtime > 0 GROUP BY band HAVING band IS NOT NULL ORDER BY band`;

  type Shape = { bands: BandBin[]; best: PlayerCountBin[]; rec: PlayerCountBin[]; time: { band: number; n: number }[]; year: YearCount[] };
  const EMPTY: Shape = { bands: [], best: [], rec: [], time: [], year: [] };
  const loadShape = async (w: string): Promise<Shape> => {
    const [bands, best, rec, time, year] = await Promise.all([
      query<BandBin>(complexityBandsSql(w, m)),
      query<PlayerCountBin>(bestAtDistributionSql(w)),
      query<PlayerCountBin>(recommendedOnlyDistributionSql(w)),
      query<{ band: number; n: number }>(playtimeBandsSql(w)),
      query<YearCount>(gamesPerYearSql(w, YEAR_DISPLAY_FLOOR))
    ]);
    return { bands, best, rec, time, year };
  };

  let shape = $state.raw<Shape>(EMPTY);
  let backdrop = $state.raw<Shape>(EMPTY);
  let summary = $state<Summary | null>(null);
  let t1 = 0;
  $effect(() => {
    if (where == null) return;
    const w = where;
    const mine = ++t1;
    Promise.all([loadShape(w), query<Summary>(summarySql(w, m))])
      .then(([s, sum]) => {
        if (mine !== t1) return;
        shape = s;
        summary = sum[0] ?? null;
      })
      .catch((e) => console.error('dashboard failed', e));
  });
  /** The player buttons count with every filter but players, so each says what picking it would give. */
  const pWhere = $derived(ready ? toWhere({ ...scope, bestAt: null, recommendedAt: null, players: null }) : null);
  let perPlayer = $state.raw<{ best: PlayerCountBin[]; rec: PlayerCountBin[] }>({ best: [], rec: [] });
  let t3 = 0;
  $effect(() => {
    if (pWhere == null) return;
    const w = pWhere;
    const mine = ++t3;
    Promise.all([query<PlayerCountBin>(bestAtDistributionSql(w)), query<PlayerCountBin>(recommendedOnlyDistributionSql(w))])
      .then(([best, rec]) => mine === t3 && (perPlayer = { best, rec }))
      .catch((e) => console.error('player counts failed', e));
  });
  let t2 = 0;
  $effect(() => {
    if (baseWhere == null) return;
    const w = baseWhere;
    const mine = ++t2;
    loadShape(w).then((s) => mine === t2 && (backdrop = s)).catch((e) => console.error('dashboard backdrop failed', e));
  });

  // --- Words and helpers ---------------------------------------------------------------------
  const PLAYERS = [1, 2, 3, 4, 5, 6];
  const playerWord = (n: number) => PLAYER_CHIPS.find((c) => c.bestAt === n)?.label ?? `${n} players`;
  /** How many games each player button would leave: best at N, or recommended at N. */
  const countAt = (n: number) => {
    const b = perPlayer.best.find((x) => x.count === n)?.n ?? 0;
    const r = perPlayer.rec.find((x) => x.count === n)?.n ?? 0;
    return mode === 'good' ? b + r : b;
  };
  const weightWord = (w: number | null | undefined) =>
    w == null ? '' : (COMPLEXITY_BANDS.find((b) => (b.min == null || w >= b.min) && (b.max == null || w < b.max))?.label ?? '');
  const two = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(1));
  const BAND_DOMAIN = COMPLEXITY_BANDS.map((_, i) => i + 1);
  const TIME_DOMAIN = PLAYTIME_CHIPS.map((_, i) => i + 1);
  const timeBand = $derived(PLAYTIME_CHIPS.findIndex((c) => c.min === scope.playtimeMin && c.max === scope.playtimeMax) + 1 || null);
  const timeShort = ['≤30m', '30–45m', '45–60m', '1–2h', '2h+'];

  function toggleBand(i: number | null) {
    if (i == null) return void (scope.weightBands = []);
    const cur = scope.weightBands;
    scope.weightBands = cur.includes(i) ? cur.filter((b) => b !== i) : [...cur, i].sort();
  }
  function pickTime(i: number | null) {
    const c = i == null || i === timeBand ? null : PLAYTIME_CHIPS[i - 1];
    scope = { ...scope, playtimeMin: c?.min ?? null, playtimeMax: c?.max ?? null };
  }
  function pickBestChart(v: number | null, series: 1 | 2 = 1) {
    if (series === 2 && mode !== 'good') mode = 'good';
    if (series === 1 && mode !== 'best') mode = 'best';
    pickPlayers(v);
  }

  /** Explore can't ask "best or recommended at N" yet, so the link says what it leaves out. */
  const toExplore = $derived(exploreHref(scope));
</script>

<svelte:head><title>Dashboard (prototype) · Boardgame-Viz</title></svelte:head>

<Container size="wide">
  <ProtoNav note="Would live at Games › (name TBD), beside Explore" />
  <div class="page">
    <header class="top">
      <!-- PLACEHOLDER copy (Phil). -->
      <h1>Find a game</h1>
      <p class="lede">Start with who's playing. Narrow it down with the charts.</p>
    </header>

    <!-- 1 · Players -->
    <section class="players" aria-label="Players">
      <div class="phead">
        <h2>How many players?</h2>
        <SegmentedControl
          label="Player count"
          size="md"
          value={mode}
          onchange={setMode}
          options={[
            { value: 'best', label: 'Best at', title: 'The player counts the community voted best' },
            { value: 'good', label: 'Recommended at', title: 'Voted best or recommended' }
          ]}
        />
      </div>
      <div class="pgrid">
        {#each PLAYERS as n (n)}
          <button type="button" class="pbtn" aria-pressed={playerCount === n} onclick={() => pickPlayers(n)}>
            <span class="pn">{n === 1 ? '1' : n}</span>
            <span class="pw">{n === 1 ? 'Just me' : 'players'}</span>
            <span class="pc tnum">{perPlayer.best.length ? countAt(n).toLocaleString() : ' '}</span>
          </button>
        {/each}
      </div>
    </section>

    <!-- 2 · Plain filters -->
    <div class="filters">
      <QuickFilters bind:scope players={false} />
      {#if anyFilter}<button type="button" class="clear" onclick={clearAll}>Clear all</button>{/if}
    </div>

    <!-- 3 · Numbers -->
    <div class="kpis">
      <div class="kpi"><b class="tnum">{summary ? summary.total.toLocaleString() : '—'}</b><span>games</span></div>
      <div class="kpi"><b class="tnum">{two(summary?.median_rating)}</b><span>typical rating</span></div>
      <div class="kpi"><b class="tnum">{two(summary?.median_weight)}</b><span>typical weight <em>{weightWord(summary?.median_weight)}</em></span></div>
      <div class="kpi"><b class="tnum">{summary?.median_playtime ? formatMinutes(Math.round(summary.median_playtime)) : '—'}</b><span>typical play time</span></div>
    </div>

    <!-- 4 · Charts that filter -->
    <div class="charts">
      <div class="chart">
        <ChartFigure title="Best player count" height={150}>
          {#snippet legend()}<span class="key"><i class="sw best"></i>Best <i class="sw rec"></i>Recommended</span>{/snippet}
          <StackedColumns
            bins={shape.best.map((b) => ({ v: b.count, n: b.n }))}
            bins2={shape.rec.map((b) => ({ v: b.count, n: b.n }))}
            backdropBins={backdrop.best.map((b) => ({ v: b.count, n: b.n }))}
            backdropBins2={backdrop.rec.map((b) => ({ v: b.count, n: b.n }))}
            domain={[1, 2, 3, 4, 5, 6, 7, 8]}
            selected={playerCount}
            selectedSeries={mode === 'good' ? 2 : 1}
            height={150}
            title={(v: number, n: number) => `${v} players: ${n.toLocaleString()} games`}
            onpick={pickBestChart}
          />
        </ChartFigure>
      </div>
      <div class="chart">
        <ChartFigure title="Weight" height={150}>
          <MiniColumns
            bins={shape.bands.map((b) => ({ v: b.band, n: b.n }))}
            backdrop={backdrop.bands.map((b) => ({ v: b.band, n: b.n }))}
            domain={BAND_DOMAIN}
            multi={scope.weightBands}
            height={150}
            label={(v: number) => COMPLEXITY_BANDS[v - 1]?.label ?? ''}
            title={(v: number, n: number) => `${COMPLEXITY_BANDS[v - 1]?.label}: ${n.toLocaleString()} games`}
            onpick={toggleBand}
          />
        </ChartFigure>
      </div>
      <div class="chart">
        <ChartFigure title="Play time" height={150}>
          <MiniColumns
            bins={shape.time.map((b) => ({ v: b.band, n: b.n }))}
            backdrop={backdrop.time.map((b) => ({ v: b.band, n: b.n }))}
            domain={TIME_DOMAIN}
            selected={timeBand}
            height={150}
            label={(v: number) => timeShort[v - 1] ?? ''}
            title={(v: number, n: number) => `${PLAYTIME_CHIPS[v - 1]?.label}: ${n.toLocaleString()} games`}
            onpick={pickTime}
          />
        </ChartFigure>
      </div>
      {#if !upcoming}
        <div class="chart">
          <ChartFigure title="Year · drag to pick" height={150}>
            <MiniHistogram
              bins={shape.year.map((b) => ({ v: b.year, n: b.n }))}
              backdrop={backdrop.year.map((b) => ({ v: b.year, n: b.n }))}
              binWidth={1}
              maxEdge="inclusive"
              min={scope.yearMin}
              max={scope.yearMax}
              height={150}
              label="games per year"
              format={(n: number) => String(Math.round(n))}
              onbrush={(lo, hi) => (scope = { ...scope, yearMin: lo, yearMax: hi })}
            />
            <div class="axis"><span>{YEAR_DISPLAY_FLOOR}</span><span>{new Date().getFullYear()}</span></div>
          </ChartFigure>
        </div>
      {/if}
    </div>

    <!-- 5 · Covers -->
    <section class="games">
      <div class="ghead">
        <h2>{summary ? `${summary.total.toLocaleString()} games` : 'Games'}{#if playerCount}{" "}<span>· {mode === 'good' ? 'recommended at' : 'best at'} {playerWord(playerCount).toLowerCase()}</span>{/if}</h2>
        <label class="sort">Sort
          <select bind:value={sort}>
            <option value="best">Best rated</option>
            <option value="popular">Most rated</option>
            <option value="new">Newest</option>
            <option value="rating">Highest average</option>
          </select>
        </label>
        <a class="explore" href={toExplore} title={goodAt != null ? `Explore can't ask "recommended at ${goodAt}" yet, so it opens without it` : 'Every filter, the table and the charts'}>
          Open in Explore →{#if goodAt != null}<span class="warn"> (without "recommended at {goodAt}")</span>{/if}
        </a>
      </div>
      {#if where}<CoverGrid {where} {sort} {upcoming} />{/if}
    </section>
  </div>
</Container>

<style>
  .page { container-type: inline-size; display: flex; flex-direction: column; gap: var(--space-lg); padding-bottom: var(--space-xl); }
  .top { display: flex; flex-direction: column; gap: var(--space-sm); padding-top: var(--space-md); }
  h1 { font-size: var(--text-display); font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; margin: 0; }
  .lede { font-size: 1.1rem; color: var(--muted-foreground); margin: 0; }
  h2 { font-size: 1.15rem; font-weight: 700; margin: 0; letter-spacing: -0.01em; }
  h2 span { font-weight: 500; color: var(--muted-foreground); }

  .players { display: flex; flex-direction: column; gap: var(--space-sm); }
  .phead { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-sm); }
  .pgrid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0.5rem; }
  @container (max-width: 34rem) { .pgrid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .pbtn {
    display: flex; flex-direction: column; align-items: center; gap: 0.1rem;
    padding: 0.7rem 0.4rem 0.6rem; border-radius: var(--radius);
    border: 1px solid var(--border); background: var(--card); color: var(--foreground);
    cursor: pointer; font: inherit;
  }
  .pbtn:hover { border-color: color-mix(in oklch, var(--primary) 50%, var(--border)); }
  .pbtn:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .pbtn[aria-pressed='true'] { border-color: var(--primary); background: color-mix(in oklch, var(--primary) 12%, var(--card)); color: var(--primary); }
  .pn { font-size: 1.6rem; font-weight: 750; line-height: 1; font-variant-numeric: tabular-nums; }
  .pw { font-size: 0.75rem; color: var(--muted-foreground); }
  .pc { font-size: 0.7rem; color: var(--muted-foreground); opacity: 0.85; min-height: 1em; }
  .pbtn[aria-pressed='true'] .pw, .pbtn[aria-pressed='true'] .pc { color: inherit; }

  .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .clear { border: 0; background: none; color: var(--muted-foreground); font: inherit; font-size: 0.85rem; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .clear:hover { color: var(--foreground); }

  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: var(--space-md); }
  .kpi { display: flex; flex-direction: column; gap: 0.15rem; padding: var(--space-md); border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
  .kpi b { font-size: clamp(1.4rem, 3cqi, 2rem); font-weight: 750; letter-spacing: -0.02em; line-height: 1.1; }
  .kpi span { font-size: 0.82rem; color: var(--muted-foreground); }
  .kpi em { font-style: normal; opacity: 0.8; }
  .tnum { font-variant-numeric: tabular-nums; }

  .charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--space-md); }
  .chart { min-width: 0; padding: var(--space-md); border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
  .key { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.72rem; color: var(--muted-foreground); }
  .sw { display: inline-block; width: 0.6rem; height: 0.6rem; border-radius: 2px; }
  .sw.best { background: var(--chart-1); }
  .sw.rec { background: var(--chart-2); margin-left: 0.3rem; }
  .axis { display: flex; justify-content: space-between; font-size: 0.68rem; color: var(--muted-foreground); font-variant-numeric: tabular-nums; margin-top: 0.15rem; }

  .games { display: flex; flex-direction: column; gap: var(--space-md); }
  .ghead { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--space-sm) var(--space-md); }
  .ghead h2 { margin-right: auto; }
  .sort { font-size: 0.85rem; color: var(--muted-foreground); display: inline-flex; align-items: center; gap: 0.4rem; }
  .sort select { font: inherit; color: var(--foreground); background: var(--card); border: 1px solid var(--border); border-radius: 6px; padding: 0.25rem 0.4rem; }
  .explore { font-size: 0.9rem; font-weight: 600; color: var(--primary); text-decoration: none; }
  .explore:hover { text-decoration: underline; }
  .warn { font-weight: 400; color: var(--muted-foreground); }
</style>
