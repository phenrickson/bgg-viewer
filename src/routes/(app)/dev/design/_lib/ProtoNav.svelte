<script lang="ts">
  /** PROTOTYPE — the strip across every design prototype: where you are, and the variants. */
  import { page } from '$app/stores';

  let { variants = [], note = '' }: { variants?: { href: string; label: string; on: boolean }[]; note?: string } = $props();

  const LINKS = [
    { href: '/dev/design', label: 'Overview' },
    { href: '/dev/design/explore', label: 'Explore' },
    { href: '/dev/design/browse', label: 'Browse' },
    { href: '/dev/design/dashboard', label: 'Dashboard' },
    { href: '/dev/design/people', label: 'People' },
    { href: '/dev/design/people/designer/Uwe%20Rosenberg', label: 'Designer' },
    { href: '/dev/design/people/publisher/GMT%20Games', label: 'Publisher' }
  ];
  const here: string = $derived($page.url.pathname);
  const isOn = (href: string) =>
    href === '/dev/design' || href === '/dev/design/people' ? here === href : href.includes('/people/') ? here.startsWith(href.split('/').slice(0, 5).join('/')) : here.startsWith(href);
</script>

<nav class="proto" aria-label="Design prototypes">
  <span class="tag">Prototype</span>
  {#each LINKS as l (l.href)}<a href={l.href} class:on={isOn(l.href)}>{l.label}</a>{/each}
  {#if variants.length}
    <span class="sep" aria-hidden="true"></span>
    <span class="vl">Direction</span>
    {#each variants as v (v.href)}<a href={v.href} class="v" class:on={v.on} data-sveltekit-noscroll>{v.label}</a>{/each}
  {/if}
  {#if note}<span class="note">{note}</span>{/if}
</nav>

<style>
  .proto {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem;
    padding: 0.4rem 0.6rem; margin-bottom: var(--space-md);
    border: 1px dashed var(--border); border-radius: var(--radius);
    font-size: 0.8rem; color: var(--muted-foreground);
  }
  .tag {
    font-size: 0.65rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--primary); margin-right: 0.25rem;
  }
  a { color: inherit; text-decoration: none; padding: 0.15rem 0.45rem; border-radius: 4px; }
  a:hover { color: var(--foreground); }
  a.on { color: var(--foreground); font-weight: 650; background: var(--muted); }
  a.v.on { color: var(--primary); background: color-mix(in oklch, var(--primary) 10%, transparent); }
  .sep { width: 1px; align-self: stretch; background: var(--border); margin: 0 0.25rem; }
  .vl { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em; }
  .note { margin-left: auto; font-size: 0.75rem; }
</style>
