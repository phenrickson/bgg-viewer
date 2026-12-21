<script lang="ts">
  /**
   * Every year on one line, oldest first, a group per decade, with a step either side. When the
   * line doesn't fit it scrolls sideways and keeps the picked year in the middle.
   */
  import { SegmentedControl } from '$lib/components/ui/segmented-control';
  import { Button } from '$lib/components/ui/button';
  import type { YearTop } from '$lib/catalog/top-by-year';
  import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
  import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';

  let {
    decades,
    year,
    onpick
  }: {
    /** Newest decade first, as `byDecade` gives them. */
    decades: { decade: number; years: YearTop[] }[];
    year: number;
    onpick: (year: number) => void;
  } = $props();

  const forward = $derived([...decades].reverse());
  const all = $derived(forward.flatMap((d) => d.years.map((y) => y.year)));
  const at = $derived(all.indexOf(year));

  let strip = $state<HTMLElement | null>(null);
  function centre() {
    const on = strip?.querySelector('[aria-pressed="true"]');
    if (!strip || !on) return;
    const a = on.getBoundingClientRect();
    const s = strip.getBoundingClientRect();
    strip.scrollLeft += a.left + a.width / 2 - (s.left + s.width / 2);
  }
  $effect(() => {
    year;
    centre();
  });
  // And when the strip changes width: a phone turned round, a window resized.
  $effect(() => {
    if (!strip) return;
    const ro = new ResizeObserver(centre);
    ro.observe(strip);
    return () => ro.disconnect();
  });
</script>

<div class="nav">
  <Button variant="outline" size="icon-sm" aria-label="Previous year" disabled={at <= 0} onclick={() => onpick(all[at - 1])}>
    <ChevronLeftIcon />
  </Button>
  <div class="strip" bind:this={strip}>
    {#each forward as d (d.decade)}
      <div class="decade" style="--n: {d.years.length}">
        <span class="lbl" aria-hidden="true">{d.decade}s</span>
        <SegmentedControl
          label="{d.decade}s"
          options={d.years.map((y) => ({ value: y.year, label: String(y.year).slice(2), title: String(y.year) }))}
          value={year}
          onchange={onpick}
        />
      </div>
    {/each}
  </div>
  <Button variant="outline" size="icon-sm" aria-label="Next year" disabled={at >= all.length - 1} onclick={() => onpick(all[at + 1])}>
    <ChevronRightIcon />
  </Button>
</div>

<style>
  .nav { --lbl: 1.15rem; display: flex; align-items: center; gap: var(--space-sm); }
  /* Level with the years, not with the decade labels over them. */
  .nav > :global(button) { margin-top: var(--lbl); }
  .strip {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: var(--space-sm);
    overflow-x: auto;
    scrollbar-width: none;
    /* Room for the picked year's ring and the focus outline inside the scroll box. */
    padding: 2px;
  }
  .strip::-webkit-scrollbar { display: none; }
  /* Every year gets the same width, so the line reads as one scale. */
  .decade { flex: var(--n) 0 auto; }
  /* Stays in view while any of its decade is. */
  .lbl {
    display: block; position: sticky; left: 0.3rem; width: fit-content;
    height: var(--lbl); line-height: var(--lbl);
    font-size: 0.75rem; color: var(--muted-foreground);
  }
  .decade > :global(.seg) { display: flex; gap: 0; }
  .decade > :global(.seg button) { flex: 1 0 auto; font-variant-numeric: tabular-nums; }
  /* Tight enough for every year to fit an ordinary window; a phone keeps the touch size. */
  @media (min-width: 40.01rem) {
    .decade > :global(.seg button) { min-width: 1.35rem; padding: 0.3rem 0; font-size: 0.8rem; }
  }
</style>
