<script lang="ts">
  /**
   * The grid behind every list on the page. It sets its own column counts, as `GameTileRow`
   * does, because `AutoGrid` can't promise ten: `small` is ten across (a decade, a top ten) or
   * five, `large` five across or two. It measures itself, so the count follows the space it's
   * given rather than the window.
   *
   * Laid out for `OpenPanel`: dense, so the tiles after an open one backfill its row.
   */
  import type { Snippet } from 'svelte';

  let { size, label, children }: { size: 'small' | 'large'; label: string; children: Snippet } = $props();
</script>

<div class="measure">
  <div class="tiles {size}" role="group" aria-label={label}>{@render children()}</div>
</div>

<style>
  .measure { container-type: inline-size; min-width: 0; }
  .tiles {
    --grid-gap: var(--space-sm);
    display: grid;
    grid-auto-flow: row dense;
    gap: var(--grid-gap);
  }
  .small { --tile-art: 1; grid-template-columns: repeat(5, minmax(0, 1fr)); }
  /* BGG's thumbnails fit inside 200 × 150 and are never scaled up, so a frame taller than 150px
     is only empty space between the cover and its name: the frame stops there. (In pixels, as
     the thumbnails are.) */
  .large { --tile-art: 4 / 3; --tile-art-max: 150px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  /* Tight tiles, so ten covers across get the width. */
  .small > :global(.opens > .tile) { --card-spacing: 0.4rem; }

  /* Five across in a middling window: give the facts the room. */
  @container (max-width: 60rem) {
    .large > :global(.opens > .tile) { --card-spacing: 0.5rem; }
  }

  @container (min-width: 40rem) {
    .large { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  }
  @container (min-width: 60rem) {
    .small { grid-template-columns: repeat(10, minmax(0, 1fr)); }
  }
</style>
