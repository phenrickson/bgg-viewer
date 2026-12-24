<script lang="ts">
  /**
   * PROTOTYPE — a page of shelves you scroll down through. Three directions, one switch:
   *
   * - `mix` (default): two anchors, then the day's draw from every family of shelf, one family
   *   at a time so neighbours differ. Paged rows of compact covers.
   * - `sections`: the same shelves, grouped under When / How you play / What's in it / Who
   *   made it, three to a section, the rest rotating.
   * - `walls`: the mix, drawn as Top games by year's ten-across walls instead of paged rows.
   *
   * The draw is seeded by the day (so a link means the same page all day) and `?seed=` pins
   * one; Shuffle draws another.
   */
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { initCatalog, catalog } from '$lib/catalog/catalog.svelte';
  import { Container } from '$lib/components/ui/layout';
  import { Button } from '$lib/components/ui/button';
  import ShuffleIcon from '@lucide/svelte/icons/shuffle';
  import ProtoNav from '../_lib/ProtoNav.svelte';
  import ShelfOf from '../_lib/ShelfOf.svelte';
  import { daySeed, draw, sections } from '../_lib/shelves';

  $effect(() => {
    initCatalog();
  });

  type V = 'mix' | 'sections' | 'walls';
  const v = $derived(($page.url.searchParams.get('v') as V) || 'mix');
  const seed = $derived(Number($page.url.searchParams.get('seed')) || daySeed());
  const href = (patch: Record<string, string | number>) => {
    const p = new URLSearchParams($page.url.searchParams);
    for (const [k, val] of Object.entries(patch)) p.set(k, String(val));
    return `?${p}`;
  };
  const variants = $derived(
    (['mix', 'sections', 'walls'] as V[]).map((k) => ({
      href: href({ v: k }),
      label: { mix: 'A · Daily mix', sections: 'B · Sections', walls: 'C · Walls' }[k],
      on: v === k
    }))
  );
  const mix = $derived(draw(seed).slice(0, 14));
  const grouped = $derived(sections(seed));
  const shuffle = () => goto(href({ seed: Math.floor(Math.random() * 1e9) }), { noScroll: true, keepFocus: true });
</script>

<svelte:head><title>Shelves (prototype) · Boardgame-Viz</title></svelte:head>

<Container size="wide">
  <ProtoNav {variants} note="Seed {seed}" />
  <div class="page">
    <div class="top">
      <div>
        <!-- PLACEHOLDER copy (Phil). -->
        <h1>Browse</h1>
        <p class="lede">Shelves of games, different every day.</p>
      </div>
      <Button variant="outline" size="sm" onclick={shuffle}><ShuffleIcon /> Shuffle</Button>
    </div>

    {#if catalog.status !== 'ready'}
      <p class="msg">Warming the catalog…</p>
    {:else if v === 'sections'}
      {#each grouped as g (g.section)}
        <section class="sec">
          <h2 class="sh">{g.section}</h2>
          <div class="shelves">
            {#each g.shelves as s (s.id)}<ShelfOf shelf={s} level={3} />{/each}
          </div>
        </section>
      {/each}
    {:else}
      <div class="shelves" class:walls={v === 'walls'}>
        {#each mix as s, i (s.id)}<ShelfOf shelf={s} ranked={i < 1} wall={v === 'walls'} />{/each}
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
  h1 { font-size: var(--text-display); font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; margin: 0; }
  .lede { font-size: 1.1rem; color: var(--muted-foreground); margin: 0.6rem 0 0; }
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
