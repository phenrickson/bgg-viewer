<script lang="ts">
  /**
   * PROTOTYPE — what's characteristic of a set of games: the mechanics and categories that are
   * far more common in it than across every rated game. Each row reads as a fact ("43% of
   * these, 1% of all games"), with the two shares as a pair of bars on one scale.
   *
   * The same component on Explore (the current filters), a designer's page and a publisher's
   * page. `onpick` makes each row a button (Explore: add it as a filter); `hrefFor` makes it a
   * link (a profile page: open Explore on it).
   */
  import { query } from '$lib/catalog/catalog.svelte';
  import { signatureSql, toTrait, pct, times, type Trait } from './profile';

  let {
    where,
    limit = 6,
    them = 'these games',
    onpick,
    hrefFor,
    compact = false
  }: {
    where: string;
    limit?: number;
    /** How the set is named in each row: "his games", "these games". */
    them?: string;
    onpick?: (t: Trait) => void;
    hrefFor?: (t: Trait) => string;
    compact?: boolean;
  } = $props();

  let traits = $state.raw<Trait[]>([]);
  let loaded = $state(false);
  let token = 0;
  $effect(() => {
    const w = where;
    const mine = ++token;
    query(signatureSql(w, limit))
      .then((rows) => {
        if (mine !== token) return;
        traits = rows.map(toTrait);
        loaded = true;
      })
      .catch((e) => console.error('signature failed', e));
  });
  const top = $derived(Math.max(0.0001, ...traits.map((t) => t.share)));
</script>

{#snippet inner(t: Trait)}
  <span class="nm"><span class="k">{t.col === 'mechanics' ? 'mechanic' : 'category'}</span>{t.value}</span>
  <span class="bars" aria-hidden="true">
    <span class="b here" style:width="{(t.share / top) * 100}%"></span>
    <span class="b base" style:width="{Math.max(0.5, (t.base / top) * 100)}%"></span>
  </span>
  <span class="nums"><b>{pct(t.share)}</b> <span class="of">of {them}</span> · {pct(t.base)} <span class="of">of all</span></span>
{/snippet}

{#if loaded && !traits.length}
  <p class="none">Nothing stands out: these games look like games in general.</p>
{:else}
  <ul class="sig" class:compact>
    {#each traits as t (t.col + t.value)}
      {@const tip = `${t.n.toLocaleString()} of ${them} · ${times(t.share, t.base)} as in all rated games`}
      <li>
        {#if onpick}
          <button type="button" class="row" title={tip} onclick={() => onpick(t)}>{@render inner(t)}</button>
        {:else if hrefFor}
          <a class="row" href={hrefFor(t)} title={tip}>{@render inner(t)}</a>
        {:else}
          <div class="row" title={tip}>{@render inner(t)}</div>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  /* Each row: what it is and the two shares on one line, the bars under them across the
     row. Two columns of rows where there's room. */
  .sig { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.1rem var(--space-lg); }
  @container (min-width: 46rem) {
    .sig:not(.compact) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  }
  .row {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 0.2rem 0.75rem;
    width: 100%; padding: 0.4rem 0.5rem; border-radius: 6px; border: 0; background: none;
    font: inherit; color: inherit; text-align: left; text-decoration: none;
  }
  button.row, a.row { cursor: pointer; }
  button.row:hover, a.row:hover { background: var(--muted); }
  button.row:focus-visible, a.row:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .nm { min-width: 0; font-weight: 600; font-size: 0.92rem; line-height: 1.25; overflow-wrap: anywhere; }
  .k {
    display: block; margin-bottom: 0.05rem; font-size: 0.6rem; font-weight: 500; text-transform: uppercase;
    letter-spacing: 0.05em; color: var(--muted-foreground);
  }
  .bars { grid-column: 1 / -1; grid-row: 2; display: flex; flex-direction: column; gap: 2px; }
  .b { display: block; height: 5px; border-radius: 3px; }
  .here { background: var(--chart-1); }
  .base { background: color-mix(in oklch, var(--muted-foreground) 45%, transparent); }
  .nums { grid-column: 2; grid-row: 1; font-size: 0.8rem; color: var(--muted-foreground); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .nums b { color: var(--foreground); font-weight: 650; }
  .compact .of { display: none; }
  @container (max-width: 26rem) {
    .of { display: none; }
  }
  .none { margin: 0; font-size: 0.88rem; color: var(--muted-foreground); }
</style>
