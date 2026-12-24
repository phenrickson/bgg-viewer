<script lang="ts">
  /**
   * PROTOTYPE — a set of games in one line of plain facts: "Mostly Medium-Heavy, most often
   * best at 2, about 1.5 h, 1992–2026", after a lead the page supplies ("94 games"). Replaces
   * the "Shape of this set" header on Explore, and opens a designer's or publisher's page.
   *
   * `bind:summary` hands the numbers up, for a page that wants them elsewhere too.
   */
  import type { Snippet } from 'svelte';
  import { query } from '$lib/catalog/catalog.svelte';
  import { summarySql, toSummary, summaryClauses, type SetSummary } from './profile';

  let {
    where,
    lead,
    summary = $bindable(null),
    size = 'md'
  }: { where: string; lead?: Snippet<[SetSummary]>; summary?: SetSummary | null; size?: 'md' | 'lg' } = $props();

  let token = 0;
  $effect(() => {
    const w = where;
    const mine = ++token;
    query(summarySql(w))
      .then((r) => mine === token && (summary = toSummary(r[0] ?? {})))
      .catch((e) => console.error('summary failed', e));
  });
  const clauses = $derived(summary ? summaryClauses(summary) : []);
  /** After a lead it continues the sentence; alone it starts one. */
  const text = $derived.by(() => {
    const t = clauses.join(', ');
    return lead ? t : t.charAt(0).toUpperCase() + t.slice(1);
  });
</script>

<p class="sum {size}">
  {#if summary}
    {#if lead}{@render lead(summary)}{/if}{#if clauses.length}<span class="cl">{#if lead}<span class="dash">—</span>{/if}{text}.</span>{/if}
    {#if summary.medRating != null}<span class="r">Typical rating <b>{summary.medRating.toFixed(1)}</b></span>{/if}
  {:else}
    <span class="cl">…</span>
  {/if}
</p>

<style>
  .sum { margin: 0; line-height: 1.45; color: var(--foreground); text-wrap: pretty; }
  .md { font-size: 0.98rem; }
  .lg { font-size: 1.2rem; }
  .cl { color: var(--muted-foreground); }
  .dash { margin: 0 0.4em; }
  .r {
    margin-left: 0.6rem; padding-left: 0.6rem; border-left: 1px solid var(--border);
    font-size: 0.85em; color: var(--muted-foreground); white-space: nowrap;
  }
  .r b { color: var(--foreground); font-weight: 650; }
</style>
