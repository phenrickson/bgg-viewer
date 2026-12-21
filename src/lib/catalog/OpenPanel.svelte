<script lang="ts">
  /**
   * The panel that opens under a game (or a year), joined to it as one outline. Recommend's
   * "why", and Top games by year's details.
   *
   * It goes in a grid with `--grid-gap` set and `grid-auto-flow: row dense`, right after the
   * cell it belongs to:
   *
   *   <div class="opens" data-open={…} data-dim={…}> one tile or row </div>
   *   {#if open}<OpenPanel>…</OpenPanel>{/if}
   *
   * As a full-width grid item it lands under the cell's row, and the cells after it backfill
   * that row. The `.opens` styles are here too: `data-open` draws the join, and `data-dim` steps
   * the cell back while something else is open. The page says which cells are dimmed, one by
   * one, so a list inside an open panel doesn't inherit it.
   */
  import { tick, type Snippet } from 'svelte';
  import { slide } from 'svelte/transition';

  let { children }: { children: Snippet } = $props();

  // --- The panel joins the cell it's about -----------------------------------------------------
  // The open cell's tile reaches down into the panel, the two one outline, like the list tabs
  // open onto their sheet. Where the tile stands over the panel's own corner (first or last
  // column), that corner squares off so the edges run straight on. The panel is the grid item
  // right after its cell; checked again whenever its width changes (the grid reflows with it).
  function join(node: HTMLElement) {
    const place = () => {
      const cell = node.previousElementSibling;
      if (!cell) return;
      const t = cell.getBoundingClientRect();
      const p = node.getBoundingClientRect();
      node.toggleAttribute('data-join-start', Math.abs(t.left - p.left) < 2);
      node.toggleAttribute('data-join-end', Math.abs(t.right - p.right) < 2);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(node);
    return { destroy: () => ro.disconnect() };
  }
  /** Anyone who asks for less motion gets none: it opens and scrolls at once. */
  const calm = (() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false; // No matchMedia: keep the motion.
    }
  })();
  /** How long the panel takes to slide open. */
  const openMs = calm ? 0 : 220;
  /** Room kept between the open pair and the edges of the screen when scrolling to them. */
  const REVEAL_GAP = 16;
  /** The element that scrolls `el` — the page's own scroll area, or the document. */
  function scrollerOf(el: HTMLElement): HTMLElement {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowY;
      if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
    }
    return document.scrollingElement as HTMLElement;
  }
  /**
   * Once open, scroll as little as it takes to show the whole panel — but never so far that the
   * cell it's about leaves the top of the screen. A panel too tall for both stops with its cell
   * at the top and runs on below. Never scrolls up. (The panel follows its cell.)
   */
  async function reveal(body: EventTarget & HTMLElement) {
    // With no slide this runs mid-update: let the page settle first.
    await tick();
    const panel = body.closest<HTMLElement>('.open-panel');
    const cell = panel?.previousElementSibling;
    if (!panel || !cell) return;
    const scroller = scrollerOf(panel);
    const doc = scroller === document.scrollingElement;
    const view = doc ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect();
    const short = panel.getBoundingClientRect().bottom + REVEAL_GAP - view.bottom;
    if (short <= 0) return;
    const room = cell.getBoundingClientRect().top - REVEAL_GAP - view.top;
    const by = Math.min(short, room);
    if (by > 0) scroller.scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' });
  }
</script>

<!-- The box appears at once; its contents slide it open, then the page brings the whole of it
     into view. -->
<div class="open-panel" data-full use:join>
  <!-- Slides open only: closing is instant, so the tile, the panel and the games around them
       never come apart mid-animation. -->
  <div class="body" in:slide|global={{ duration: openMs }} onintroend={(e) => reveal(e.currentTarget)}>
    {@render children()}
  </div>
</div>

<style>
  .open-panel {
    grid-column: 1 / -1;
    position: relative;
    padding: var(--space-md); border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--card);
    container-type: inline-size;
  }
  .body { display: flex; flex-direction: column; gap: var(--space-sm); }

  /* The cell: the tile or row fills it. (It can carry the app's `.rise-in`.) */
  :global(.opens) { position: relative; display: flex; min-width: 0; }
  :global(.opens > *) { flex: 1; }

  /* While something is open, the others step back: the open one and its panel are what's left at
     full strength. They stay clickable (another click moves the panel there), and come back on
     hover so it's clear they still are. */
  /* (On the tile, not the cell: the cell's rise-in holds its own opacity at 1 once it's done.) */
  :global(.opens > *) { transition: opacity 180ms ease; }
  :global(.opens[data-dim] > *) { opacity: 0.35; }
  :global(.opens[data-dim]:hover > *) { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { :global(.opens > *) { transition: none; } }

  /* ── The open cell joins its panel: one outline, as a list tab opens onto its sheet ─────── */
  /* Above the panel, and reaching down across the row gap and onto the panel's top border, so
     its fill covers that stretch of border and the two read as one shape. */
  :global(.opens[data-open]) { z-index: 1; margin-bottom: calc(-1 * var(--grid-gap) - 1px); }
  /* A tile's outline is a ring, which can't drop a side: the open one draws its other three
     edges in the panel's border colour instead, and squares its bottom corners. */
  :global(.opens[data-open] > .tile) {
    box-shadow: inset 1px 0 0 var(--border), inset -1px 0 0 var(--border), inset 0 1px 0 var(--border);
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
  /* Where the tile stands over the panel's corner, the corner squares off so the edge runs on. */
  /* (Set from script by `join`, so marked global: the compiler can't see them in the markup.) */
  .open-panel:global([data-join-start]) { border-top-left-radius: 0; }
  .open-panel:global([data-join-end]) { border-top-right-radius: 0; }
</style>
