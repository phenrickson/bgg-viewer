<script lang="ts">
  /**
   * One game as a TILE: the art, the name and year, then at its foot the scores, the game's
   * facts and the tile's actions. The visual unit for a short list you browse by picture: a
   * handful of recommendations, a shelf to start from.
   *
   * Not `GameCard`: that is a dense list row that has run out of width, art beside text, laid
   * out to scan down. A tile is laid out to scan across: a few in a row, art first.
   *
   * Built on the shared `Card`. The art is a fixed 4:3 frame (BGG's ~200px thumbnail inside at
   * its own shape, never scaled up); the name follows, up to two lines; the scores, facts and
   * actions are anchored to the foot, so they line up across a row whatever the names' lengths.
   *
   * `compact` keeps only the art, name and year, for a row of small picks.
   *
   * The art and the name link to `href` — or, with `onopen`, are buttons that call it instead
   * (Recommend: a tile opens its "why"; `expanded` marks the open one). `actions` (small icon buttons, each with its label as a
   * tooltip) sit outside the links, in the foot. `marker` is a badge on the art's top-left
   * ("On your shelf"), after `rank` (its place in a ranked list) when there is one. `facts` should be short (an icon and a number), so they hold one line.
   *
   * `lead` puts a value ahead of the name: a rank in a list, a year on a wall of winners. Its
   * size follows the tile's own width: large beside the name, small on the name's own line where
   * large would crowd it out, and large by itself where a name wouldn't fit at all. `hideName`
   * leaves the name off at every width (it stays the tooltip and the accessible name), and the
   * value is then a label under the cover, one size at every width.
   *
   * The art's frame can be changed from outside with `--tile-art` (an aspect ratio), and capped
   * with `--tile-art-max` (a height) where a wide tile would frame the cover in empty space. It
   * holds that shape whatever the cover's, so the names under a row of tiles start on one line.
   */
  import type { Snippet } from 'svelte';
  import * as Card from '$lib/components/ui/card';
  import { Badge } from '$lib/components/ui/badge';
  import SimBadges from '$lib/game/SimBadges.svelte';

  let {
    href,
    name,
    year = null,
    thumbnail = null,
    /** 0..1 — shows the sim badge. */
    similarity = null,
    /** Average rating — shows the rating badge. Omit to leave it out; null shows "—". */
    rating,
    compact = false,
    /** A short badge on the art's corner. */
    marker = '',
    /** Its place in a ranked list: a badge on the art's corner, ahead of the marker. */
    rank = null,
    /** A value ahead of the name: a rank, a year. */
    lead = null,
    /** With `lead`: leave the name off the tile. */
    hideName = false,
    /** The game's facts under the name: short, one line. */
    facts,
    /** Icon buttons at the foot. */
    actions,
    onopen,
    expanded,
    class: className = '',
    style = ''
  }: {
    href: string;
    name: string;
    year?: number | null;
    thumbnail?: string | null;
    similarity?: number | null;
    rating?: number | null;
    compact?: boolean;
    marker?: string;
    rank?: number | null;
    lead?: string | number | null;
    hideName?: boolean;
    facts?: Snippet;
    actions?: Snippet;
    /** Makes the art and name buttons that call this, instead of links to `href`. */
    onopen?: () => void;
    /** With `onopen`: whether what it opens is open (aria-expanded on the name). */
    expanded?: boolean;
    class?: string;
    style?: string;
  } = $props();

  const hasScores = $derived(!compact && (similarity != null || rating !== undefined));
  /** Initials stand in for missing box art. */
  const initials = $derived(
    name
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
  );
</script>

<Card.Root size="sm" class="tile min-w-0 {className}" data-compact={compact || undefined} {style}>
  <Card.Content class="frame">
    <svelte:element
      this={onopen ? 'button' : 'a'}
      class="art"
      href={onopen ? undefined : href}
      type={onopen ? 'button' : undefined}
      role={onopen ? 'button' : undefined}
      onclick={onopen}
      tabindex="-1"
      aria-hidden="true"
    >
      {#if thumbnail}
        <img src={thumbnail} alt="" loading="lazy" decoding="async" />
      {:else}
        <span class="ph">{initials}</span>
      {/if}
    </svelte:element>
    {#if rank != null || marker}
      <div class="corner">
        {#if rank != null}<Badge variant="secondary" class="rank" aria-label="Rank {rank}">{rank}</Badge>{/if}
        {#if marker}<Badge variant="secondary">{marker}</Badge>{/if}
      </div>
    {/if}
  </Card.Content>

  <Card.Content class={lead != null ? 'led' : undefined}>
    <svelte:element
      this={onopen ? 'button' : 'a'}
      class="nm"
      class:with-lead={lead != null}
      class:alone={lead != null && hideName}
      href={onopen ? undefined : href}
      type={onopen ? 'button' : undefined}
      role={onopen ? 'button' : undefined}
      onclick={onopen}
      aria-expanded={onopen ? !!expanded : undefined}
      aria-label={lead != null ? `${lead}: ${name}` : undefined}
      title={name}
      ><span class="txt"
        >{#if lead != null}<span class="lead">{lead}</span>{#if !hideName}{' '}<span class="t">{name}{#if year}<span class="yr">{year}</span>{/if}</span>{/if}{:else}{name}{#if year}<span class="yr">{year}</span>{/if}{/if}</span
      ></svelte:element
    >
  </Card.Content>

  {#if !compact && (hasScores || facts || actions)}
    <!-- Anchored to the foot, so these line up across a row whatever the names' lengths. -->
    <Card.Content class="foot">
      {#if hasScores}<SimBadges {similarity} {rating} />{/if}
      {#if facts}<div class="facts">{@render facts()}</div>{/if}
      {#if actions}<div class="acts">{@render actions()}</div>{/if}
    </Card.Content>
  {/if}
</Card.Root>

<style>
  :global(.tile:has(a:hover)) {
    --tw-ring-color: var(--primary);
  }
  /* The frame holds the art and, on its corner, the marker. */
  :global(.tile .frame) {
    position: relative;
  }
  /* A fixed 4:3 frame: the cover sits inside at its own shape, never scaled past its size. */
  /* As buttons (`onopen`), the art and name look exactly as the links do. Only the family is
     reset here: the name's own size and weight (`.nm`) must still apply. */
  button.art,
  button.nm {
    border: none;
    background: none;
    padding: 0;
    font-family: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    width: 100%;
  }
  /* The frame's height comes from its ratio alone: the cover is out of flow, so it can never
     stretch the frame. (In flow, a tall cover did in Safari, which won't resolve the cover's
     `max-height: 100%` against a ratio-made height, and the names under it went out of line.) */
  .art {
    position: relative;
    display: block;
    aspect-ratio: var(--tile-art, 4 / 3);
    max-height: var(--tile-art-max, none);
    min-width: 0;
  }
  /* Centred in the frame at its own shape, never past its size. */
  .art img,
  .ph {
    position: absolute;
    inset: 0;
    margin: auto;
    max-width: 100%;
    max-height: 100%;
    border-radius: 4px;
  }
  .art img {
    width: auto;
    height: auto;
    display: block;
  }
  /* A cover-shaped card the frame's height: only one side is pinned, so its width can come
     from nothing but its ratio (both pinned, an older Safari stretches it across the frame). */
  .ph {
    inset: 0 auto auto 50%;
    margin: 0;
    translate: -50% 0;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    aspect-ratio: 3 / 4;
    background: var(--muted);
    color: var(--muted-foreground);
    font-size: 1.1rem;
    font-weight: 700;
  }
  /* On the frame's corner, so it never takes a line from the parts below. The card's own
     padding is --card-spacing; it sits just inside it. */
  :global(.tile .frame > .corner) {
    position: absolute;
    top: 0;
    left: var(--card-spacing);
    display: flex;
    gap: 0.3rem;
  }
  :global(.tile .corner .rank) {
    font-variant-numeric: tabular-nums;
  }
  /* Scores, facts and the actions, pushed to the foot of the tile. */
  :global(.tile .foot) {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .acts {
    display: flex;
    justify-content: flex-end;
    gap: 0.25rem;
  }
  /* The name's link or button: what it says and how it looks. How it's laid out and capped is
     `.txt`, inside it, because Safari's line clamp misplaces its "…" on a button, marking whole
     names as cut off. */
  .nm {
    display: block;
    color: inherit;
    text-decoration: none;
    font-size: 0.95rem;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: -0.01em;
  }
  .nm:hover {
    color: var(--primary);
  }
  .nm:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
    border-radius: 2px;
  }
  /* The name, capped at two lines (the full name on hover). */
  .txt {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  /* One line of short facts. */
  .facts {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 0.8rem;
    color: var(--muted-foreground);
    white-space: nowrap;
    overflow: hidden;
  }
  /* A margin, not a text space: a space inside the span is collapsed away. */
  .yr {
    margin-left: 0.4em;
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--muted-foreground);
  }

  /* ── A value ahead of the name ─────────────────────────────────────────────────────────── */
  /* Measured on the tile, so the lead fits the tile it's on, whatever the screen. */
  :global(.tile .led) {
    container-type: inline-size;
  }
  .lead {
    flex: none;
    font-size: 1.5rem;
    font-weight: 750;
    line-height: 1;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
  }
  /* By itself (a year on a wall of winners): a label under the cover, not a headline. */
  .alone .lead {
    font-size: 1.15rem;
  }
  /* Room for both: large, beside a name of up to two lines. */
  .with-lead .txt {
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
  }
  .with-lead .t {
    min-width: 0;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: break-word;
  }
  /* Narrower: small, on the name's own line, so the name keeps the tile's width. The space
     between them is a real one, so a long first word wraps whole instead of splitting. */
  @container (max-width: 7.49rem) {
    .nm.with-lead:not(.alone) {
      font-size: 0.75rem;
      font-weight: 600;
      overflow-wrap: break-word;
    }
    .with-lead:not(.alone) .txt {
      display: -webkit-box;
    }
    .with-lead:not(.alone) .t {
      display: inline;
    }
    .with-lead:not(.alone) .lead {
      margin-right: 0.1em;
      font-size: 0.75rem;
      font-weight: 500;
      line-height: inherit;
      letter-spacing: 0;
      color: var(--muted-foreground);
    }
  }
  /* Too narrow for a name (a phone's list of five across): the value alone. */
  @container (max-width: 4.74rem) {
    .with-lead:not(.alone) .txt {
      display: flex;
      justify-content: center;
    }
    .with-lead:not(.alone) .t {
      display: none;
    }
    .with-lead:not(.alone) .lead {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 750;
      line-height: 1;
      color: inherit;
    }
  }

  /* Compact: smaller name. */
  :global(.tile[data-compact]) .nm {
    font-size: 0.8rem;
    font-weight: 600;
  }
</style>
