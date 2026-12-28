<script lang="ts">
  /**
   * PROTOTYPE — Browse: a page of shelves to flip through, a different mix each visit.
   *
   * - Each visit without `?seed=` draws a fresh mix and writes its seed into the URL, so back,
   *   reload and a shared link all keep that page. Shuffle draws another.
   * - The two top shelves stay put; the rest rotate. Of a few candidate seeds, a fresh visit
   *   takes the one that repeats the fewest shelves you saw recently (kept in this browser).
   * - "My collection" narrows every shelf to the games you own, swaps in shelves about your
   *   own shelf, and hides any shelf with fewer than four of your games.
   *
   * Directions: `mix` (default, paged rows), `sections` (grouped), `walls` (ten across).
   */
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import {
    initCatalog,
    catalog,
    appendCollectionFilter,
    fetchAndApplyCollection,
    clearCollectionFilter
  } from '$lib/catalog/catalog.svelte';
  import { Container } from '$lib/components/ui/layout';
  import { Button } from '$lib/components/ui/button';
  import { SegmentedControl } from '$lib/components/ui/segmented-control';
  import ShuffleIcon from '@lucide/svelte/icons/shuffle';
  import ProtoNav from '../_lib/ProtoNav.svelte';
  import ShelfOf from '../_lib/ShelfOf.svelte';
  import { draw, sections, freshSeed, recentShelves, rememberShelves } from '../_lib/shelves';

  $effect(() => {
    initCatalog();
  });

  type V = 'mix' | 'sections' | 'walls';
  const params = $derived($page.url.searchParams);
  const v = $derived((params.get('v') as V) || 'mix');
  const mine = $derived(params.get('mine') === '1');
  const seed = $derived(Number(params.get('seed')) || null);

  const href = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams($page.url.searchParams);
    for (const [k, val] of Object.entries(patch)) val == null ? p.delete(k) : p.set(k, String(val));
    return `?${p}`;
  };
  const go = (patch: Record<string, string | number | null>, replaceState = false) =>
    goto(href(patch), { noScroll: true, keepFocus: true, replaceState });

  /** A visit with no seed gets a fresh one, written into the URL in place (not a new entry). */
  $effect(() => {
    if (seed == null) go({ seed: freshSeed(recentShelves(), { collection: mine }) }, true);
  });

  const variants = $derived(
    (['mix', 'sections', 'walls'] as V[]).map((k) => ({
      href: href({ v: k }),
      label: { mix: 'A · Mix', sections: 'B · Sections', walls: 'C · Walls' }[k],
      on: v === k
    }))
  );

  const mix = $derived(seed == null ? [] : draw(seed, { collection: mine }).slice(0, mine ? 22 : 14));
  const grouped = $derived(seed == null ? [] : sections(seed));

  /** What this visit showed, so the next one can lead with something else. */
  $effect(() => {
    if (mix.length) rememberShelves(mix.slice(2).map((s) => s.id));
  });

  const shuffle = () => go({ seed: freshSeed(recentShelves(), { collection: mine }) });

  // --- My collection ---------------------------------------------------------------------
  const username: string | null = $derived($page.data.user?.bgg_username ?? null);
  let collectionState = $state<'idle' | 'loading' | 'error'>('idle');
  let collectionError = $state('');
  /** On while `?mine=1` and the collection is loaded; loads it on arrival if needed. */
  const collectionOn = $derived(mine && catalog.collectionUsername != null);
  $effect(() => {
    if (!mine || !username || catalog.status !== 'ready' || catalog.collectionUsername) return;
    collectionState = 'loading';
    fetchAndApplyCollection(username)
      .then(() => (collectionState = 'idle'))
      .catch((e) => {
        collectionState = 'error';
        collectionError = e instanceof Error ? e.message : String(e);
      });
  });
  async function setMine(on: boolean) {
    if (!on) await clearCollectionFilter();
    go({ mine: on ? 1 : null });
  }
  const wrap = $derived(collectionOn ? appendCollectionFilter : undefined);
</script>

<svelte:head><title>Browse (prototype) · Boardgame-Viz</title></svelte:head>

<Container size="wide">
  <ProtoNav {variants} note={seed ? `Seed ${seed}` : ''} />
  <div class="page">
    <div class="top">
      <div>
        <!-- PLACEHOLDER copy (Phil). -->
        <h1>Browse</h1>
        <p class="lede">
          {#if mine}Shelves from your own collection.{:else}Shelves of games, a different mix every visit.{/if}
        </p>
      </div>
      <div class="controls">
        <SegmentedControl
          label="Whose games"
          size="md"
          value={mine}
          onchange={setMine}
          options={[
            { value: false, label: 'All games' },
            {
              value: true,
              label: 'My collection',
              disabled: !username,
              title: username ? `Only games in ${username}'s BGG collection` : 'Link your BGG username in Settings to browse your collection'
            }
          ]}
        />
        <Button variant="outline" onclick={shuffle}><ShuffleIcon /> Shuffle</Button>
      </div>
    </div>
    {#if mine && !username}
      <p class="note">Link your BGG username in <a href="/settings">Settings</a> to browse your collection.</p>
    {:else if collectionState === 'error'}
      <p class="note err">Couldn't load your collection: {collectionError}</p>
    {/if}

    {#if catalog.status !== 'ready' || seed == null || (mine && !collectionOn && username)}
      <p class="msg">{mine && collectionState === 'loading' ? 'Loading your collection…' : 'Warming the catalog…'}</p>
    {:else if v === 'sections'}
      {#each grouped as g (g.section)}
        <section class="sec">
          <h2 class="sh">{g.section}</h2>
          <div class="shelves">
            {#each g.shelves as s (s.id)}<ShelfOf shelf={s} level={3} {wrap} minGames={mine ? 4 : 1} />{/each}
          </div>
        </section>
      {/each}
    {:else}
      <div class="shelves" class:walls={v === 'walls'}>
        {#each mix as s, i (s.id)}
          <ShelfOf shelf={s} ranked={i < 1} wall={v === 'walls'} {wrap} minGames={mine ? 4 : 1} />
        {/each}
      </div>
    {/if}
  </div>
</Container>

<style>
  .page { container-type: inline-size; padding-bottom: var(--space-xl); }
  .top {
    display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-md);
    padding-top: var(--space-md); margin-bottom: var(--space-lg);
  }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-sm); }
  h1 { font-size: var(--text-display); font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; margin: 0; }
  .lede { font-size: 1.1rem; color: var(--muted-foreground); margin: 0.6rem 0 0; }
  .note { margin: 0 0 var(--space-lg); font-size: 0.9rem; color: var(--muted-foreground); }
  .note a { color: var(--primary); }
  .note.err { color: var(--color-negative); }
  .shelves { display: flex; flex-direction: column; gap: var(--space-xl); }
  .shelves.walls { gap: var(--space-lg); }
  .shelves.walls > :global(div) { padding-top: var(--space-md); border-top: 1px solid var(--border); }
  .sec { padding: var(--space-lg) 0; border-top: 1px solid var(--border); }
  .sh {
    margin: 0 0 var(--space-md); font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em;
    text-transform: uppercase; color: var(--muted-foreground);
  }
  .sec .shelves { gap: var(--space-lg); }
  .msg { padding: var(--space-xl) 0; text-align: center; color: var(--muted-foreground); }
</style>
