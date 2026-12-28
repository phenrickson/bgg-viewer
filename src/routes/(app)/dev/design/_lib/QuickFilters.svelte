<script lang="ts">
  /**
   * PROTOTYPE — Explore's simple layer: five questions as a row of small dropdowns. Each opens
   * a few choices; the button says what's chosen ("Best at 2", "Up to 30 min"). They write the
   * same `Scope` the full rail does, so switching to Advanced shows the same filters there.
   *
   * Native `<details>`, like the rail's groups. Opening one closes the others, and a click
   * outside or Esc closes it.
   */
  import type { Scope } from '$lib/catalog/scope';
  import { toggleCategory, isCategoryOn } from '$lib/discover/dials';
  import {
    PLAYER_CHIPS,
    PLAYTIME_CHIPS,
    CATEGORY_CHIPS,
    COMPLEXITY_BANDS,
    ERA_CHIPS,
    eraOf,
    playtimeOf
  } from './simple';

  let {
    scope = $bindable(),
    /** Leave out the Players pill, for a page that asks about players itself. */
    players: showPlayers = true
  }: { scope: Scope; players?: boolean } = $props();

  let root: HTMLElement;
  let open = $state<string | null>(null);

  const upcoming = $derived(scope.universe === 'upcoming');
  const bandWord = (i: number) => COMPLEXITY_BANDS[i - 1]?.label ?? '';
  const typeLabels = $derived(CATEGORY_CHIPS.filter((c) => isCategoryOn(scope, c)).map((c) => c.label));

  /** What each button says: the choice when there is one, the question when not. */
  const said = $derived({
    players: scope.bestAt != null ? `Best at ${scope.bestAt}` : null,
    time: playtimeOf(scope)?.label ?? null,
    weight: scope.weightBands.length ? scope.weightBands.map(bandWord).join(', ') : null,
    // A year range set elsewhere (a brushed chart) still says what it is.
    era: eraOf(scope)?.label ?? (scope.yearMin != null || scope.yearMax != null ? `${scope.yearMin ?? '…'}–${scope.yearMax ?? 'now'}` : null),
    type: typeLabels.length ? (typeLabels.length > 2 ? `${typeLabels.length} types` : typeLabels.join(', ')) : null
  });

  const set = (patch: Partial<Scope>) => (scope = { ...scope, ...patch });

  function onwindow(e: Event) {
    if (open && !root?.contains(e.target as Node)) open = null;
  }
</script>

<svelte:window onclick={onwindow} onkeydown={(e) => e.key === 'Escape' && (open = null)} />

{#snippet pill(key: string, question: string, choice: string | null, body: import('svelte').Snippet, clear: () => void)}
  <details class="pill" class:set={choice} open={open === key} ontoggle={(e) => {
      const el = e.currentTarget as HTMLDetailsElement;
      if (el.open) open = key;
      else if (open === key) open = null;
    }}>
    <summary>
      <span class="q">{choice ?? question}</span>
      <span class="caret" aria-hidden="true">▾</span>
    </summary>
    <div class="menu" role="group" aria-label={question}>
      {@render body()}
      {#if choice}<button type="button" class="clear" onclick={() => { clear(); open = null; }}>Clear</button>{/if}
    </div>
  </details>
{/snippet}

{#snippet players()}
  {#each PLAYER_CHIPS as c (c.bestAt)}
    <button type="button" class="opt" aria-pressed={scope.bestAt === c.bestAt}
      onclick={() => { set({ bestAt: scope.bestAt === c.bestAt ? null : c.bestAt }); open = null; }}>{c.label}</button>
  {/each}
  <p class="note">Best at, by community vote.</p>
{/snippet}

{#snippet time()}
  {#each PLAYTIME_CHIPS as c (c.label)}
    {@const on = playtimeOf(scope) === c}
    <button type="button" class="opt" aria-pressed={on}
      onclick={() => { set(on ? { playtimeMin: null, playtimeMax: null } : { playtimeMin: c.min, playtimeMax: c.max }); open = null; }}>{c.label}</button>
  {/each}
{/snippet}

{#snippet weight()}
  {#each COMPLEXITY_BANDS as b, i (b.label)}
    {@const n = i + 1}
    {@const on = scope.weightBands.includes(n)}
    <button type="button" class="opt" aria-pressed={on}
      onclick={() => set({ weightBands: on ? scope.weightBands.filter((x) => x !== n) : [...scope.weightBands, n].sort() })}>{b.label}</button>
  {/each}
  <p class="note">Pick one or more.</p>
{/snippet}

{#snippet era()}
  {#each ERA_CHIPS as c (c.label)}
    {@const on = eraOf(scope) === c}
    <button type="button" class="opt" aria-pressed={on}
      onclick={() => { set(on ? { yearMin: null, yearMax: null } : { yearMin: c.min, yearMax: c.max }); open = null; }}>{c.label}</button>
  {/each}
{/snippet}

{#snippet types()}
  {#each CATEGORY_CHIPS as c (c.label)}
    <button type="button" class="opt" aria-pressed={isCategoryOn(scope, c)} onclick={() => set(toggleCategory(scope, c))}>{c.label}</button>
  {/each}
  <p class="note">Pick one or more.</p>
{/snippet}

<div class="quick" bind:this={root}>
  {#if showPlayers}{@render pill('players', 'Players', said.players, players, () => set({ bestAt: null }))}{/if}
  {@render pill('time', 'Play time', said.time, time, () => set({ playtimeMin: null, playtimeMax: null }))}
  {@render pill('weight', 'Weight', said.weight, weight, () => set({ weightBands: [] }))}
  {#if !upcoming}{@render pill('era', 'Era', said.era, era, () => set({ yearMin: null, yearMax: null }))}{/if}
  {@render pill('type', 'Type', said.type, types, () => set({ categories: [], mechanics: [] }))}
</div>

<style>
  .quick { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .pill { position: relative; }
  summary {
    list-style: none; cursor: pointer; user-select: none;
    display: inline-flex; align-items: center; gap: 0.35rem;
    padding: 0.4rem 0.75rem; border-radius: 999px;
    border: 1px solid var(--border); background: var(--card);
    font-size: 0.85rem; font-weight: 550; color: var(--foreground);
  }
  summary::-webkit-details-marker { display: none; }
  summary:hover { border-color: color-mix(in oklch, var(--primary) 50%, var(--border)); }
  summary:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .pill.set summary {
    border-color: var(--primary); color: var(--primary);
    background: color-mix(in oklch, var(--primary) 10%, var(--card)); font-weight: 650;
  }
  .q { max-width: 14rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .caret { font-size: 0.7rem; color: var(--muted-foreground); }
  .pill[open] .caret { transform: rotate(180deg); }
  .menu {
    position: absolute; z-index: 30; top: calc(100% + 0.3rem); left: 0;
    min-width: 12rem; padding: 0.4rem; display: flex; flex-direction: column; gap: 0.15rem;
    border: 1px solid var(--border); border-radius: var(--radius); background: var(--popover, var(--card));
    box-shadow: 0 8px 24px color-mix(in oklch, black 18%, transparent);
  }
  .opt, .clear {
    border: 0; background: none; text-align: left; cursor: pointer; font: inherit; font-size: 0.875rem;
    padding: 0.4rem 0.6rem; border-radius: calc(var(--radius) - 2px); color: var(--foreground);
  }
  .opt:hover, .clear:hover { background: var(--muted); }
  .opt[aria-pressed='true'] { color: var(--primary); font-weight: 650; background: color-mix(in oklch, var(--primary) 10%, transparent); }
  .opt[aria-pressed='true']::after { content: ' ✓'; }
  .opt:focus-visible, .clear:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
  .clear { color: var(--muted-foreground); border-top: 1px solid var(--border); border-radius: 0; margin-top: 0.2rem; padding-top: 0.5rem; }
  /* Narrow: a menu spans the whole row, so one opened near the right edge stays on screen. */
  @media (max-width: 40rem) {
    .quick { position: relative; }
    .pill { position: static; }
    .menu { left: 0; right: 0; }
  }
  .note { margin: 0.2rem 0.6rem 0.1rem; font-size: 0.75rem; color: var(--muted-foreground); }
</style>
