<script lang="ts">
  /**
   * PROTOTYPE — a designer's, artist's or publisher's page: not "here are the games", but
   * their best games and what's characteristic of the games they make. By name here, since
   * the catalog carries names; the real page goes by ID (roadmap).
   *
   * Three directions, one switch (`?v=`):
   * - `profile` (default): a report. Summary, their best, what sets them apart, career, where
   *   their games sit on the map, their output by year, their games against all games, the
   *   people they work with, and who makes games like theirs.
   *
   * A switcher at the top picks anyone else (by kind, by name); /dev/design/people is the index.
   * - `shelves`: browse-first. The summary and signature in one band, then only shelves.
   * - `career`: the career is the spine. Every game on a year × rating chart, then each year's
   *   best as a wall of covers, the signature beside it.
   */
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { initCatalog, catalog, query, nameOf } from '$lib/catalog/catalog.svelte';
  import { DEFAULT_SCOPE, toWhere, universeWhere, type Scope } from '$lib/catalog/scope';
  import { exploreHref, mapHref } from '$lib/map/route';
  import { Container } from '$lib/components/ui/layout';
  import * as Card from '$lib/components/ui/card';
  import GameTile from '$lib/catalog/GameTile.svelte';
  import Scatter from '$lib/charts/Scatter.svelte';
  import TileGrid from '../../../../../top-games/TileGrid.svelte';
  import ProtoNav from '../../../_lib/ProtoNav.svelte';
  import Shelf from '../../../_lib/Shelf.svelte';
  import ShelfOf from '../../../_lib/ShelfOf.svelte';
  import Summary from '../../../_lib/Summary.svelte';
  import Signature from '../../../_lib/Signature.svelte';
  import PeopleSwitcher from '../../../_lib/PeopleSwitcher.svelte';
  import MiniMap from '../../../_lib/MiniMap.svelte';
  import OutputChart from '../../../_lib/OutputChart.svelte';
  import ShapeStrip from '$lib/catalog/views/ShapeStrip.svelte';
  import { careerSql, isLocaliserSql, ownGamesSql, partnersSql, similarPeopleSql, type PeopleCol, type SetSummary, type Trait } from '../../../_lib/profile';
  import { shelfSql, toShelfGame, type ShelfGame, type Shelf as Recipe } from '../../../_lib/shelves';

  $effect(() => {
    initCatalog();
  });

  const KINDS = {
    designer: { col: 'designers', label: 'Designer', scopeKey: 'designers', their: 'their', them: 'their games' },
    artist: { col: 'artists', label: 'Artist', scopeKey: 'artists', their: 'their', them: 'their games' },
    publisher: { col: 'publishers', label: 'Publisher', scopeKey: 'publishers', their: 'its', them: 'its games' }
  } as const;
  type Kind = keyof typeof KINDS;

  const kind = $derived((($page.params.kind as Kind) in KINDS ? $page.params.kind : 'designer') as Kind);
  const K = $derived(KINDS[kind]);
  const name = $derived(decodeURIComponent($page.params.name ?? ''));
  const col = $derived(K.col as PeopleCol);

  type V = 'profile' | 'shelves' | 'career';
  const v = $derived(($page.url.searchParams.get('v') as V) || 'profile');
  const variants = $derived(
    (['profile', 'shelves', 'career'] as V[]).map((k) => ({
      href: `?v=${k}`,
      label: { profile: 'A · Profile', shelves: 'B · Shelves', career: 'C · Career' }[k],
      on: v === k
    }))
  );

  /** Their games, as an Explore scope: the page's set, and every "See all". */
  const scope = $derived<Scope>({ ...DEFAULT_SCOPE, [K.scopeKey]: [name] });
  const where = $derived(toWhere(scope));
  const ready = $derived(catalog.status === 'ready');
  const recipe = (id: string, order: Recipe['order'], extra: Partial<Scope> = {}): Recipe => ({
    id, family: 'designer', section: 'Who made it', title: '', why: '', scope: { ...scope, ...extra }, order
  });
  /**
   * A shelf of the games made with one partner. Across two columns (a designer's publisher)
   * that's a plain scope; within one (two designers) Explore can only OR, so the AND goes in
   * the shelf's own SQL, and its "See all" shows either name's games. (A real build would
   * want "all of" for people filters.)
   */
  const withPartner = (p: { name: string; n: number }): Recipe => {
    const pc = partnerCols[0];
    const same = pc === col;
    const esc = p.name.replace(/'/g, "''");
    return {
      ...recipe(`with-${p.name}`, 'geek', same ? {} : { [pc]: [p.name] }),
      title: `With ${p.name}`,
      why: `${p.n} games together.`,
      extra: same ? `list_contains(${pc}, '${esc}')` : undefined
    };
  };
  const exploreWith = (extra: Partial<Scope> = {}) => exploreHref({ ...scope, ...extra });
  const traitHref = (t: Trait) => exploreWith({ [t.col]: [t.value] });

  // --- Data --------------------------------------------------------------------------------
  let summary = $state<SetSummary | null>(null);
  let best = $state.raw<ShelfGame[]>([]);
  let popular = $state.raw<ShelfGame[]>([]);
  let newest = $state.raw<ShelfGame[]>([]);
  let upcoming = $state.raw<ShelfGame[]>([]);
  type CareerGame = { game_id: number; name: string; year: number; rating: number | null; geek: number | null; users: number; weight: number | null; thumbnail: string | null };
  let career = $state.raw<CareerGame[]>([]);
  let partners = $state.raw<{ name: string; n: number }[]>([]);
  let partners2 = $state.raw<{ name: string; n: number }[]>([]);
  let similar = $state.raw<{ name: string; sim: number; n: number }[]>([]);
  /** A publisher that mostly publishes other companies' games in its own language. */
  let localiser = $state(false);
  /** A publisher's most-rated game that it likely published first (ownGamesSql). */
  let own = $state.raw<{ game_id: number; name: string } | null>(null);

  /** Who they work with, by kind: a designer's co-designers and publishers; a publisher's designers and artists. */
  const partnerCols = $derived<[PeopleCol, string, PeopleCol, string]>(
    kind === 'publisher' ? ['designers', 'Designers', 'artists', 'Artists'] : kind === 'artist' ? ['designers', 'Designers', 'publishers', 'Publishers'] : ['designers', 'Works with', 'publishers', 'Publishers']
  );
  const partnerHref = (c: PeopleCol, n: string) =>
    `/dev/design/people/${c === 'designers' ? 'designer' : c === 'artists' ? 'artist' : 'publisher'}/${encodeURIComponent(n)}${v !== 'profile' ? `?v=${v}` : ''}`;

  let token = 0;
  $effect(() => {
    if (!ready) return;
    catalog.thumbnailsReady;
    const mine = ++token;
    const n = name;
    const c = col;
    const [pc1, , pc2] = partnerCols;
    const thisYear = new Date().getFullYear();
    Promise.all([
      query(shelfSql(recipe('best', 'geek'), 24)),
      query(shelfSql(recipe('popular', 'popular'), 24)),
      query(shelfSql(recipe('newest', 'newest', { yearMax: thisYear }), 24)),
      query(shelfSql({ ...recipe('upcoming', 'newest'), scope: { ...scope, universe: 'upcoming' } }, 24)),
      query(careerSql(c, n)),
      query<{ name: string; n: number }>(partnersSql(c, n, pc1)),
      query<{ name: string; n: number }>(partnersSql(c, n, pc2)),
      query<{ name: string; sim: number; n: number }>(similarPeopleSql(c, n, kind === 'publisher' ? 20 : 10)),
      kind === 'publisher' ? query<{ n: number }>(isLocaliserSql(n)) : Promise.resolve([{ n: 0 }]),
      kind === 'publisher' ? query(ownGamesSql(n)) : Promise.resolve([])
    ])
      .then(([b, p, nw, up, car, pa, pa2, sim, loc, ow]) => {
        if (mine !== token) return;
        own = ow[0] ? { game_id: Number(ow[0].game_id), name: String(ow[0].name) } : null;
        localiser = Number(loc[0]?.n ?? 0) > 0;
        best = b.map(toShelfGame);
        popular = p.map(toShelfGame);
        newest = nw.map(toShelfGame);
        upcoming = up.map(toShelfGame);
        career = car.map((r) => ({
          game_id: Number(r.game_id), name: String(r.name), year: Number(r.year_published),
          rating: r.average_rating == null ? null : Number(r.average_rating), geek: r.geek_rating == null ? null : Number(r.geek_rating),
          users: Number(r.users_rated ?? 0), weight: r.average_weight == null ? null : Number(r.average_weight),
          thumbnail: (r.thumbnail as string | null) ?? null
        }));
        partners = pa.map((r) => ({ name: String(r.name), n: Number(r.n) }));
        partners2 = pa2.map((r) => ({ name: String(r.name), n: Number(r.n) }));
        similar = sim.map((r) => ({ name: String(r.name), sim: Number(r.sim), n: Number(r.n) }));
      })
      .catch((e) => console.error('people page failed', e));
  });

  // --- Derived views -----------------------------------------------------------------------
  /** Each year's best game, newest decade first — Top games by year's Winners wall, for one career. */
  const byDecade = $derived.by(() => {
    const top = new Map<number, CareerGame>();
    for (const g of career) {
      const cur = top.get(g.year);
      if (!cur || (g.geek ?? 0) > (cur.geek ?? 0)) top.set(g.year, g);
    }
    const decades = new Map<number, CareerGame[]>();
    for (const g of [...top.values()].sort((a, b) => a.year - b.year)) {
      const d = Math.floor(g.year / 10) * 10;
      decades.set(d, [...(decades.get(d) ?? []), g]);
    }
    return [...decades.entries()].sort((a, b) => b[0] - a[0]).map(([decade, games]) => ({ decade, games }));
  });
  const points = $derived(career.filter((g) => g.rating != null && g.rating > 0).map((g) => ({ x: g.year, y: g.rating as number, c: Math.log10(Math.max(30, g.users)), game_id: g.game_id })));
  const annotations = $derived(
    [...career].sort((a, b) => b.users - a.users).slice(0, 5).filter((g) => g.rating).map((g) => ({ x: g.year, y: g.rating as number, label: g.name }))
  );
  const years = $derived(career.length ? [career[0].year, career[career.length - 1].year] : [1990, 2025]);
  const xTicks = $derived.by(() => {
    const [a, b] = years;
    const step = b - a > 30 ? 10 : 5;
    const out = [];
    for (let y = Math.ceil(a / step) * step; y <= b; y += step) out.push(y);
    return out;
  });
  /**
   * Their games against all rated games, on Explore's shape strip. The strip narrows by
   * dragging; here a drag opens those of their games in Explore ("their heavy ones from the
   * 2010s") instead of filtering a page that isn't a filter page.
   */
  const getShape = () => scope;
  const setShape = (next: Scope) => goto(exploreHref(next));
  const allWhere = $derived(universeWhere(scope));

  /** A publisher is best known for a game it published first, not a local edition of someone else's hit. */
  const bestKnown = $derived(kind === 'publisher' ? own : (popular[0] ?? null));
  const topRated = $derived(best[0] ?? null);
</script>

<svelte:head><title>{name} (prototype) · Boardgame-Viz</title></svelte:head>

{#snippet rankTile(g: ShelfGame, i: number)}
  <GameTile compact lead={i + 1} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} />
{/snippet}

{#snippet hero()}
  <header class="hero">
    <p class="kind">{K.label}{#if localiser}<span class="loc">Mostly localisations</span>{/if}</p>
    <h1>{name}</h1>
    <Summary {where} bind:summary size="lg">
      {#snippet lead(s)}<b>{s.n.toLocaleString()} rated {s.n === 1 ? 'game' : 'games'}</b>{/snippet}
    </Summary>
    <div class="facts">
      {#if bestKnown}<span>Best known for <a href="/games/{bestKnown.game_id}">{bestKnown.name}</a></span>{/if}
      {#if topRated && topRated.game_id !== bestKnown?.game_id}<span>Highest rated <a href="/games/{topRated.game_id}">{topRated.name}</a></span>{/if}
      <a class="go" href={exploreWith()}>All {summary?.n?.toLocaleString() ?? ''} in Explore →</a>
      <a class="go" href={mapHref(scope)}>On the map →</a>
    </div>
  </header>
{/snippet}

{#snippet signature(compact = false)}
  <Card.Root class="min-w-0">
    <Card.Header>
      <Card.Title>What sets {kind === 'publisher' ? 'its' : 'their'} games apart</Card.Title>
      <Card.Description>Far more common in {K.them} than across all rated games.</Card.Description>
    </Card.Header>
    <Card.Content class="sigwrap">
      <Signature {where} them={K.them} hrefFor={traitHref} {compact} limit={compact ? 5 : 7} />
    </Card.Content>
  </Card.Root>
{/snippet}

{#snippet peopleCard()}
  <Card.Root class="min-w-0">
    <Card.Header><Card.Title>{partnerCols[1]}</Card.Title></Card.Header>
    <Card.Content>
      <ul class="people">
        {#each partners.filter((p) => p.n >= 2).slice(0, 6) as p (p.name)}<li><a href={partnerHref(partnerCols[0], p.name)}>{p.name}</a><span>{p.n}</span></li>{:else}<li class="none">{kind === 'designer' ? 'Mostly works alone: no one on more than one game.' : 'No one on more than one game.'}</li>{/each}
      </ul>
      <h4>{partnerCols[3]}</h4>
      <ul class="people">
        {#each partners2.slice(0, 6) as p (p.name)}<li><a href={partnerHref(partnerCols[2], p.name)}>{p.name}</a><span>{p.n}</span></li>{/each}
      </ul>
    </Card.Content>
  </Card.Root>
{/snippet}

{#snippet similarCard()}
  <Card.Root class="min-w-0">
    <Card.Header>
      <Card.Title>{kind === 'publisher' ? 'Publishers' : kind === 'artist' ? 'Artists' : 'Designers'} with games like these</Card.Title>
      <Card.Description>Closest mix of mechanics and categories.</Card.Description>
    </Card.Header>
    <Card.Content>
      <ul class="people">
        {#each similar as p (p.name)}<li><a href={partnerHref(col, p.name)}>{p.name}</a><span>{p.n} games</span></li>{/each}
      </ul>
    </Card.Content>
  </Card.Root>
{/snippet}

{#snippet careerChart()}
  <Card.Root class="min-w-0">
    <Card.Header>
      <Card.Title>Every game, by year</Card.Title>
      <Card.Description>Average rating; the deeper the blue, the more ratings. Click a dot for the game.</Card.Description>
    </Card.Header>
    <Card.Content>
      {#if points.length}
        <Scatter
          {points}
          {annotations}
          xLabel="Year"
          yLabel="Average rating"
          xPlain
          {xTicks}
          yTicks={[5, 6, 7, 8, 9]}
          xDomain={[years[0] - 1, years[1] + 1]}
          yDomain={[4.5, 9.5]}
          colorDomain={[1.5, 5]}
          height={300}
          interactive
          pointName={nameOf}
          onPointClick={(id) => goto(`/games/${id}`)}
        />
      {/if}
    </Card.Content>
  </Card.Root>
{/snippet}

{#snippet mapCard()}
  <Card.Root class="min-w-0">
    <Card.Header>
      <Card.Title>Where {kind === 'publisher' ? 'its' : 'their'} games sit on the map</Card.Title>
      <Card.Description>Every game faded behind; the deeper the blue, the more ratings. <a class="inl" href={mapHref(scope)}>Open the full map →</a></Card.Description>
    </Card.Header>
    <Card.Content>
      <MiniMap games={career.map((g) => ({ game_id: g.game_id, users: g.users, name: g.name }))} height={300} />
    </Card.Content>
  </Card.Root>
{/snippet}

{#snippet outputCard()}
  <Card.Root class="min-w-0">
    <Card.Header>
      <Card.Title>Games per year</Card.Title>
      <Card.Description>Rated games each year, by weight.</Card.Description>
    </Card.Header>
    <Card.Content>
      <OutputChart games={career.map((g) => ({ year: g.year, weight: g.weight }))} />
    </Card.Content>
  </Card.Root>
{/snippet}

{#snippet walls()}
  <section class="walls">
    <h2 class="h">Year by year <span>{kind === 'publisher' ? 'Its' : 'Their'} best game each year</span></h2>
    {#each byDecade as d (d.decade)}
      <div class="labelled">
        <h3>{d.decade}s</h3>
        <TileGrid size="small" label="{name}'s best game each year, {d.decade}s">
          {#each d.games as g (g.game_id)}
            <GameTile lead={g.year} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} />
          {/each}
        </TileGrid>
      </div>
    {/each}
  </section>
{/snippet}

<Container size="wide">
  <ProtoNav {variants} note="By name for now; the build goes by ID" />
  <div class="switch">
    {#key col}<PeopleSwitcher col={col} {v} />{/key}
    <a class="all" href="/dev/design/people">All people →</a>
  </div>
  {#if !ready}
    <p class="msg">Warming the catalog…</p>
  {:else}
    <div class="page">
      {#if v === 'shelves'}
        {@render hero()}
        <Shelf title="{kind === 'publisher' ? 'Its' : 'Their'} best" why="By geek rating." href={exploreWith()} games={best} tile={rankTile} />
        <div class="band">
          <Signature {where} them={K.them} hrefFor={traitHref} compact limit={4} />
        </div>
        <Shelf title="Most played" why="The most ratings on BGG." href={exploreWith()} games={popular} />
        <Shelf title="Latest" why="Newest first." href={exploreWith()} games={newest} />
        {#if upcoming.length}<Shelf title="Coming up" why="Announced, not yet rated." href={exploreHref({ ...scope, universe: 'upcoming' })} games={upcoming} />{/if}
        {#each partners.filter((p) => p.n >= 3).slice(0, 2) as p (p.name)}
          <ShelfOf shelf={withPartner(p)} />
        {/each}
      {:else if v === 'career'}
        {@render hero()}
        <div class="split">
          {@render careerChart()}
          {@render signature(true)}
        </div>
        {@render walls()}
        <div class="split">{@render peopleCard()}{@render similarCard()}</div>
      {:else}
        {@render hero()}
        <Shelf title="{kind === 'publisher' ? 'Its' : 'Their'} best" why="By geek rating." href={exploreWith()} games={best} tile={rankTile} />
        <div class="split">
          {@render signature()}
          {@render careerChart()}
        </div>
        <div class="split">
          {@render mapCard()}
          {@render outputCard()}
        </div>
        <ShapeStrip where={where} baseWhere={allWhere} bind:scope={getShape, setShape} title="{kind === 'publisher' ? 'Its' : 'Their'} games against all games" hint="drag across a chart to see those in Explore" />
        <Shelf title="Most played" why="The most ratings on BGG." href={exploreWith()} games={popular} />
        {#if upcoming.length}<Shelf title="Coming up" why="Announced, not yet rated." href={exploreHref({ ...scope, universe: 'upcoming' })} games={upcoming} />{/if}
        <div class="split three">{@render peopleCard()}{@render similarCard()}</div>
        {@render walls()}
      {/if}
    </div>
  {/if}
</Container>

<style>
  .switch { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-sm) var(--space-md); margin-bottom: var(--space-lg); }
  .switch > :global(.switcher) { flex: 1 1 32rem; }
  .all { font-size: 0.9rem; font-weight: 550; color: var(--muted-foreground); text-decoration: none; }
  .all:hover { color: var(--primary); }
  :global(.inl) { color: var(--primary); text-decoration: none; white-space: nowrap; }
  .page { container-type: inline-size; display: flex; flex-direction: column; gap: var(--space-xl); padding-bottom: var(--space-xl); }
  .hero { display: flex; flex-direction: column; gap: 0.5rem; padding-top: var(--space-sm); max-width: 60rem; }
  .kind { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--primary); }
  .loc {
    margin-left: 0.6rem; padding: 0.1rem 0.45rem; border-radius: 999px; border: 1px solid var(--border);
    font-size: 0.68rem; font-weight: 600; letter-spacing: 0.02em; text-transform: none; color: var(--muted-foreground);
  }
  h1 { font-size: var(--text-display); font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; margin: 0; }
  .facts { display: flex; flex-wrap: wrap; gap: 0.35rem 1.25rem; font-size: 0.9rem; color: var(--muted-foreground); }
  .facts a { color: var(--foreground); font-weight: 600; text-decoration: none; }
  .facts a:hover { color: var(--primary); }
  .facts .go { color: var(--muted-foreground); font-weight: 550; }
  .split { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-lg); }
  @container (min-width: 60rem) {
    .split { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  }
  .band { padding: var(--space-md); border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); container-type: inline-size; }
  :global(.sigwrap) { container-type: inline-size; }
  .people { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .people li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.3rem 0; border-bottom: 1px solid var(--border); font-size: 0.92rem; }
  .people li:last-child { border-bottom: 0; }
  .people a { color: inherit; text-decoration: none; font-weight: 600; }
  .people a:hover { color: var(--primary); }
  .people span { color: var(--muted-foreground); font-variant-numeric: tabular-nums; font-size: 0.85rem; }
  .people .none { color: var(--muted-foreground); }
  h4 { margin: var(--space-md) 0 0.25rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted-foreground); }
  .h { margin: 0 0 var(--space-sm); font-size: 1.2rem; font-weight: 720; letter-spacing: -0.02em; }
  .h span { margin-left: 0.5rem; font-size: 0.85rem; font-weight: 450; color: var(--muted-foreground); letter-spacing: 0; }
  .walls { display: flex; flex-direction: column; }
  .labelled { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-sm); padding: var(--space-md) 0; border-top: 1px solid var(--border); }
  .labelled h3 { margin: 0; font-size: 1.4rem; font-weight: 750; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
  @container (min-width: 48rem) {
    .labelled { grid-template-columns: 5rem minmax(0, 1fr); gap: var(--space-md); }
  }
  .msg { padding: var(--space-xl) 0; text-align: center; color: var(--muted-foreground); }
</style>
