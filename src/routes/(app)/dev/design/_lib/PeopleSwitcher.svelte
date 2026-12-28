<script lang="ts">
  /**
   * PROTOTYPE — choose whose page you're on. Tabs pick the kind (designers, publishers,
   * artists); the box searches names of that kind as you type, most rated games first, and
   * picking one opens that page. ↑ ↓ move through the list, Enter opens, Esc closes.
   */
  import { goto } from '$app/navigation';
  import { query, catalog } from '$lib/catalog/catalog.svelte';
  import { SegmentedControl } from '$lib/components/ui/segmented-control';
  import { peopleSearchSql, peopleHref, type PeopleCol } from './profile';

  let {
    col = $bindable('designers'),
    v,
    autofocus = false
  }: { col?: PeopleCol; v?: string; autofocus?: boolean } = $props();

  const WORD: Record<PeopleCol, string> = { designers: 'designer', publishers: 'publisher', artists: 'artist' };

  let term = $state('');
  let results = $state.raw<{ name: string; n: number }[]>([]);
  let open = $state(false);
  let active = $state(0);
  const listId = $props.id();

  let token = 0;
  $effect(() => {
    const t = term.trim();
    const c = col;
    if (t.length < 2 || catalog.status !== 'ready') {
      results = [];
      return;
    }
    const mine = ++token;
    query<{ name: string; n: number }>(peopleSearchSql(c, t))
      .then((r) => {
        if (mine !== token) return;
        results = r.map((x) => ({ name: String(x.name), n: Number(x.n) }));
        active = 0;
      })
      .catch((e) => console.error('people search failed', e));
  });

  function pick(name: string) {
    open = false;
    term = '';
    goto(peopleHref(col, name, v));
  }
  function onkey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') { active = Math.min(active + 1, results.length - 1); open = true; e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(active - 1, 0); e.preventDefault(); }
    else if (e.key === 'Enter' && results[active]) { pick(results[active].name); e.preventDefault(); }
    else if (e.key === 'Escape') open = false;
  }
</script>

<div class="switcher">
  <SegmentedControl
    label="Kind of person"
    size="md"
    value={col}
    onchange={(c) => (col = c)}
    options={[
      { value: 'designers', label: 'Designers' },
      { value: 'publishers', label: 'Publishers' },
      { value: 'artists', label: 'Artists' }
    ]}
  />
  <div class="box">
    <!-- svelte-ignore a11y_autofocus -->
    <input
      type="search"
      role="combobox"
      aria-expanded={open && results.length > 0}
      aria-controls={listId}
      aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
      aria-label="Find a {WORD[col]}"
      placeholder="Find a {WORD[col]}…"
      bind:value={term}
      {autofocus}
      onfocus={() => (open = true)}
      oninput={() => (open = true)}
      onblur={() => setTimeout(() => (open = false), 150)}
      onkeydown={onkey}
    />
    {#if open && results.length}
      <ul class="results" id={listId} role="listbox">
        {#each results as r, i (r.name)}
          <li id="{listId}-{i}" role="option" aria-selected={i === active}>
            <button type="button" tabindex="-1" class:on={i === active} onmousedown={(e) => { e.preventDefault(); pick(r.name); }}>
              <span class="nm">{r.name}</span><span class="n">{r.n} {r.n === 1 ? 'game' : 'games'}</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else if open && term.trim().length >= 2}
      <p class="results none">No {WORD[col]} by that name.</p>
    {/if}
  </div>
</div>

<style>
  .switcher { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-sm) var(--space-md); }
  .box { position: relative; flex: 1 1 16rem; max-width: 28rem; }
  input {
    width: 100%; font: inherit; font-size: 0.95rem; padding: 0.5rem 0.8rem;
    border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); color: var(--foreground);
  }
  input:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .results {
    position: absolute; z-index: 30; top: calc(100% + 0.3rem); left: 0; right: 0; margin: 0; padding: 0.3rem;
    list-style: none; border: 1px solid var(--border); border-radius: var(--radius); background: var(--popover, var(--card));
    box-shadow: 0 8px 24px color-mix(in oklch, black 18%, transparent);
  }
  .results button {
    width: 100%; display: flex; justify-content: space-between; gap: 1rem; border: 0; background: none; cursor: pointer;
    font: inherit; font-size: 0.9rem; padding: 0.4rem 0.6rem; border-radius: calc(var(--radius) - 2px); color: var(--foreground); text-align: left;
  }
  .results button.on, .results button:hover { background: var(--muted); }
  .nm { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .n { color: var(--muted-foreground); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .none { padding: 0.6rem 0.8rem; font-size: 0.85rem; color: var(--muted-foreground); }
</style>
