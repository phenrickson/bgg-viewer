<script lang="ts">
  /**
   * PROTOTYPE — a career's output: rated games per year, stacked by weight band, light to
   * heavy. The career scatter shows how good each game was; this shows how much came out and
   * how heavy, so a burst, a quiet spell or a turn towards heavier games reads at a glance.
   *
   * Weight is an ordering, so the bands take the charts' sequential ramp (`seq`), not the
   * categorical `--chart-N` tokens. The legend names every band, so colour isn't the only cue.
   */
  import { BarChart } from 'layerchart';
  import { seq } from '$lib/charts/ramps';
  import { COMPLEXITY_BANDS, complexityBandIndex } from '$lib/catalog/scope';

  let { games }: { games: { year: number; weight: number | null }[] } = $props();

  const KEYS = COMPLEXITY_BANDS.map((_, i) => `b${i + 1}`);
  const series = [
    ...COMPLEXITY_BANDS.map((b, i) => ({ key: KEYS[i], label: b.label, color: seq(0.1 + (i / 4) * 0.9) })),
    { key: 'none', label: 'No weight yet', color: 'var(--muted-foreground)' }
  ];

  /** Every year from first to last, so a gap in output shows as a gap. */
  const data = $derived.by(() => {
    if (!games.length) return [];
    const lo = Math.min(...games.map((g) => g.year));
    const hi = Math.max(...games.map((g) => g.year));
    const rows = new Map<number, Record<string, number>>();
    for (let y = lo; y <= hi; y++) rows.set(y, Object.fromEntries([...KEYS, 'none'].map((k) => [k, 0])));
    for (const g of games) {
      const b = complexityBandIndex(g.weight);
      rows.get(g.year)![b ? KEYS[b - 1] : 'none'] += 1;
    }
    return [...rows.entries()].map(([year, r]) => ({ year: String(year), ...r }));
  });
  const ticks = $derived.by(() => {
    const ys = data.map((d) => Number(d.year));
    const step = ys.length > 30 ? 10 : 5;
    return data.filter((d) => Number(d.year) % step === 0).map((d) => d.year);
  });
  const used = $derived(series.filter((s) => data.some((d) => (d as Record<string, unknown>)[s.key] as number > 0)));
</script>

<div class="out">
  <div class="chart-area" style="--chart-h: 15rem">
    <BarChart
      {data}
      x="year"
      series={used}
      seriesLayout="stack"
      bandPadding={0.15}
      props={{
        xAxis: { ticks, tickMarks: false },
        yAxis: { ticks: 4, tickMarks: false, format: (v: number) => String(v) }
      }}
    />
  </div>
  <ul class="legend" aria-label="Weight">
    {#each used as s (s.key)}<li><span class="sw" style="background:{s.color}"></span>{s.label}</li>{/each}
  </ul>
</div>

<style>
  .out { display: flex; flex-direction: column; gap: var(--space-sm); }
  .legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; font-size: 0.8rem; color: var(--muted-foreground); }
  .legend li { display: inline-flex; align-items: center; gap: 0.35rem; }
  .sw { width: 0.75rem; height: 0.75rem; border-radius: 2px; }
</style>
