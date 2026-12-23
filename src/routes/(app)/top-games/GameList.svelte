<script lang="ts">
  /**
   * A year's games in rank order, left to right, each with its rank ahead of its name. Clicking
   * one opens its details under it. `large` tiles have room for facts too; `small` ones are the
   * cover, the rank and the name.
   *
   * The page owns which game is open (`openId`) and whether anything is (`dim`), since one game
   * is open at a time across every list on the page.
   */
  import GameTile from '$lib/catalog/GameTile.svelte';
  import GameHero from '$lib/catalog/GameHero.svelte';
  import OpenPanel from '$lib/catalog/OpenPanel.svelte';
  import ComplexityBadge from '$lib/catalog/encodings/ComplexityBadge.svelte';
  import SimBadges from '$lib/game/SimBadges.svelte';
  import TagChip from '$lib/game/TagChip.svelte';
  import { Button } from '$lib/components/ui/button';
  import { boxPlayersLabel, compactCounts } from '$lib/catalog/players';
  import { boxPlaytimeLabel } from '$lib/catalog/playtime';
  import type { TopGame } from '$lib/catalog/top-by-year';
  import UsersIcon from '@lucide/svelte/icons/users';
  import ClockIcon from '@lucide/svelte/icons/clock';
  import TileGrid from './TileGrid.svelte';

  let {
    games,
    size,
    label,
    openId,
    dim,
    onopen
  }: {
    games: TopGame[];
    size: 'small' | 'large';
    label: string;
    openId: number | null;
    /** Something is open somewhere on the page: every tile but the open one steps back. */
    dim: boolean;
    onopen: (id: number) => void;
  } = $props();

  /** Mechanics shown in the details. */
  const TAGS = 6;

  let cells = $state<Record<number, HTMLElement>>({});
  /** Closed from inside the panel: the keyboard goes back to the game it was about. */
  function close(id: number) {
    onopen(id);
    cells[id]?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
  }
</script>

{#snippet details(g: TopGame)}
  <OpenPanel>
    <!-- No art: the panel opens from the tile right above it, which shows the cover. -->
    <GameHero href="/games/{g.game_id}" name={g.name} compact bare onclose={() => close(g.game_id)}>
      {#snippet meta()}
        <span>Geek rating <b>{g.geek_rating.toFixed(2)}</b></span>
        {#if g.average_rating}<SimBadges rating={g.average_rating} />{/if}
        {#if g.users_rated}<span>{g.users_rated.toLocaleString()} {g.users_rated === 1 ? 'rating' : 'ratings'}</span>{/if}
        <ComplexityBadge weight={g.average_weight} />
        {#each [boxPlayersLabel(g.min_players, g.max_players), g.best_player_counts.length ? `Best at ${compactCounts(g.best_player_counts)}` : null, boxPlaytimeLabel(g.min_playtime, g.max_playtime)].filter(Boolean) as f (f)}<span>{f}</span>{/each}
      {/snippet}
      {#snippet actions()}
        <Button variant="outline" size="sm" href="/games/{g.game_id}">Go to game page</Button>
      {/snippet}
      {#if g.designers.length || g.mechanics.length}
        <div class="about">
          {#if g.designers.length}
            <p>by {g.designers.slice(0, 3).join(', ')}{g.designers.length > 3 ? ` +${g.designers.length - 3}` : ''}</p>
          {/if}
          {#if g.mechanics.length}
            <div class="tags">{#each g.mechanics.slice(0, TAGS) as t (t)}<TagChip kind="mech" tag={t} />{/each}</div>
          {/if}
        </div>
      {/if}
    </GameHero>
  </OpenPanel>
{/snippet}

{#snippet factsOf(g: TopGame)}
  {@const players = boxPlayersLabel(g.min_players, g.max_players, true)}
  {@const time = boxPlaytimeLabel(g.min_playtime, g.max_playtime, true)}
  <!-- Two lines: how good and how heavy, then who and how long. -->
  <div class="lines">
    <div class="line">
      <b title="Geek rating"><span class="bl" aria-hidden="true">geek</span><span class="sr-only">Geek rating</span>{g.geek_rating.toFixed(2)}</b>
      <ComplexityBadge weight={g.average_weight} />
    </div>
    <div class="line">
      {#if players}<span class="fact" title="Players"><UsersIcon aria-hidden="true" /><span class="sr-only">Players</span>{players}</span>{/if}
      {#if time}<span class="fact" title="Play time"><ClockIcon aria-hidden="true" /><span class="sr-only">Play time</span>{time}</span>{/if}
    </div>
  </div>
{/snippet}

<TileGrid {size} {label}>
  {#each games as g (g.game_id)}
    {@const open = openId === g.game_id}
    <div class="opens" data-game={g.game_id} data-open={open || undefined} data-dim={(dim && !open) || undefined} bind:this={cells[g.game_id]}>
      {#if size === 'large'}
        <GameTile lead={g.rank} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} onopen={() => onopen(g.game_id)} expanded={open}>
          {#snippet facts()}{@render factsOf(g)}{/snippet}
        </GameTile>
      {:else}
        <GameTile lead={g.rank} href="/games/{g.game_id}" name={g.name} thumbnail={g.thumbnail} onopen={() => onopen(g.game_id)} expanded={open} />
      {/if}
    </div>
    {#if open}{@render details(g)}{/if}
  {/each}
</TileGrid>

<style>
  b { color: var(--foreground); font-weight: 650; font-variant-numeric: tabular-nums; }
  /* What the number is, labelled as Recommend labels its badges ("sim", "rating"). */
  .bl {
    margin-right: 0.25rem; font-size: 0.58rem; font-weight: 500; text-transform: uppercase;
    letter-spacing: 0.04em; color: var(--muted-foreground);
  }
  .lines { display: flex; flex-direction: column; gap: 0.35rem; min-width: 0; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2rem 0.35rem; min-height: 1.25rem; }
  .line .fact + .fact { margin-left: 0.25rem; }
  /* As on Recommend's tiles: an icon and its number, kept together. */
  .fact { position: relative; display: inline-flex; align-items: center; gap: 0.25rem; white-space: nowrap; }
  .fact :global(svg) { width: 0.85rem; height: 0.85rem; flex: none; }
  .about { display: flex; flex-direction: column; gap: var(--space-sm); }
  .about p { margin: 0; color: var(--muted-foreground); font-size: 0.95rem; }
  .tags { display: flex; flex-wrap: wrap; gap: 0.35rem; }
</style>
