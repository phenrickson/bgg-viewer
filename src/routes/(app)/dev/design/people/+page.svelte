<script lang="ts">
  /**
   * PROTOTYPE — People: the front door to designer, publisher and artist pages. A search for
   * any name, and a few lists to start from: the most-rated designers, publishers and artists,
   * new designers rated highest, and the busiest designers lately. Publishers count only the
   * games they likely published first (see ORIGINAL_PUBLISHER_SQL).
   *
   * "Most rated" is the sum of ratings across their rated games: it favours people whose games
   * are widely played, which is what someone arriving here is most likely to recognise.
   */
  import { initCatalog, catalog, query } from '$lib/catalog/catalog.svelte';
  import { Container } from '$lib/components/ui/layout';
  import ProtoNav from '../_lib/ProtoNav.svelte';
  import PeopleSwitcher from '../_lib/PeopleSwitcher.svelte';
  import { topPeopleSql, designerListSql, peopleHref, type PeopleCol } from '../_lib/profile';
  import { compactCount } from '$lib/catalog/scope';

  $effect(() => {
    initCatalog();
  });

  type Person = { name: string; n: number; votes: number; rating: number | null; top_name: string; thumbnail: string | null };
  type List = { id: string; title: string; why: string; col: PeopleCol; sql: string; stat?: (p: Person) => string };

  const THIS_YEAR = new Date().getFullYear();
  const SINCE = THIS_YEAR - 5;
  /** PLACEHOLDER copy (Phil). */
  const LISTS: List[] = [
    { id: 'designers', title: 'Designers', why: 'The most ratings across their games.', col: 'designers', sql: topPeopleSql('designers') },
    { id: 'rising', title: 'Rising designers', why: `New since ${SINCE}, rated highest.`, col: 'designers', sql: designerListSql('rising', SINCE), stat: (p) => `${p.n} games · rated ${p.rating?.toFixed(1)} on average` },
    { id: 'busiest', title: 'Busiest designers', why: `The most games since ${SINCE}.`, col: 'designers', sql: designerListSql('busiest', SINCE), stat: (p) => `${p.n} games since ${SINCE}` },
    { id: 'publishers', title: 'Publishers', why: 'The most ratings across the games they published first.', col: 'publishers', sql: topPeopleSql('publishers', { minGames: 5 }) },
    { id: 'artists', title: 'Artists', why: 'The most ratings across the games they illustrated.', col: 'artists', sql: topPeopleSql('artists') }
  ];

  let lists = $state<Record<string, Person[]>>({});
  $effect(() => {
    if (catalog.status !== 'ready') return;
    catalog.thumbnailsReady;
    for (const l of LISTS)
      query(l.sql)
        .then((rows) => {
          lists[l.id] = rows.map((r) => ({
            name: String(r.name), n: Number(r.n), votes: Number(r.votes), rating: r.rating == null ? null : Number(r.rating),
            top_name: String(r.top_name), thumbnail: (r.thumbnail as string | null) ?? null
          }));
        })
        .catch((e) => console.error('people list failed', l.id, e));
  });

  let col = $state<PeopleCol>('designers');
</script>

<svelte:head><title>People (prototype) · Boardgame-Viz</title></svelte:head>

<Container size="wide">
  <ProtoNav note="Would live at Games › People" />
  <div class="page">
    <header class="top">
      <!-- PLACEHOLDER copy (Phil). -->
      <h1>People</h1>
      <p class="lede">The designers, publishers and artists behind the games.</p>
      <PeopleSwitcher bind:col />
    </header>

    {#if catalog.status !== 'ready'}
      <p class="msg">Warming the catalog…</p>
    {:else}
      {#each LISTS as l (l.id)}
        <section>
          <h2>{l.title} <span>{l.why}</span></h2>
          <ul class="grid">
            {#each lists[l.id] ?? [] as p, i (p.name)}
              <li>
                <a class="card" href={peopleHref(l.col, p.name)}>
                  <span class="art">{#if p.thumbnail}<img src={p.thumbnail} alt="" loading="lazy" />{/if}</span>
                  <span class="txt">
                    <span class="nm"><span class="rk">{i + 1}</span>{p.name}</span>
                    <span class="sub">{l.stat ? l.stat(p) : `${p.n} games · ${compactCount(p.votes)} ratings`}</span>
                    <span class="sub">Best known: {p.top_name}</span>
                  </span>
                </a>
              </li>
            {:else}
              {#each { length: 6 } as _, i (i)}<li class="ph"></li>{/each}
            {/each}
          </ul>
        </section>
      {/each}
    {/if}
  </div>
</Container>

<style>
  .page { container-type: inline-size; display: flex; flex-direction: column; gap: var(--space-xl); padding-bottom: var(--space-xl); }
  .top { display: flex; flex-direction: column; gap: var(--space-sm); padding-top: var(--space-md); }
  h1 { font-size: var(--text-display); font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; margin: 0; }
  .lede { font-size: 1.1rem; color: var(--muted-foreground); margin: 0 0 var(--space-sm); }
  h2 { margin: 0 0 var(--space-sm); font-size: 1.2rem; font-weight: 720; letter-spacing: -0.02em; }
  h2 span { margin-left: 0.5rem; font-size: 0.85rem; font-weight: 450; color: var(--muted-foreground); letter-spacing: 0; }
  .grid {
    list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-sm);
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  }
  .card {
    display: grid; grid-template-columns: 3.5rem minmax(0, 1fr); gap: 0.75rem; align-items: center;
    padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card);
    color: inherit; text-decoration: none; height: 100%;
  }
  .card:hover { border-color: color-mix(in oklch, var(--primary) 50%, var(--border)); }
  .card:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .art { position: relative; width: 3.5rem; height: 3.5rem; border-radius: 4px; background: var(--muted); overflow: hidden; }
  /* Out of flow, so the box's size never depends on the image (the WebKit trap in GameTile). */
  .art img { position: absolute; inset: 0; margin: auto; max-width: 100%; max-height: 100%; }
  .txt { display: flex; flex-direction: column; gap: 0.1rem; min-width: 0; }
  .nm { font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rk { margin-right: 0.4rem; color: var(--muted-foreground); font-variant-numeric: tabular-nums; font-weight: 600; }
  .sub { font-size: 0.8rem; color: var(--muted-foreground); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ph { height: 4.8rem; border-radius: var(--radius); background: var(--muted); opacity: 0.5; }
  .msg { padding: var(--space-xl) 0; text-align: center; color: var(--muted-foreground); }
</style>
