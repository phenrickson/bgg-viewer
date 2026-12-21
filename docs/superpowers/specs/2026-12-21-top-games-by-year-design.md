# Top games by year: design

**Date:** 2026-12-21
**Status:** Awaiting Phil's approval
**Branch:** `feat/top-games-by-year`
**Mockup:** https://claude.ai/artifact/ErLFYV6fZoL9ABwuL468VG (private to Phil)

## Why

A simple, visual page for the top games of each year by geek rating. Today that takes Explore's
filters, one year at a time.

## What it is

One page, three views on one switch:

- **Winners** (the default). Each year's #1 as a cover, a row per decade. Clicking a year opens
  its top 25 under that row.
- **Year by year.** A row per year, newest first, with its top ten.
- **Timeline.** A strip of years; the picked year's top 10 or 25 below, with complexity, players
  and play time on each game.

Clicking a game opens its details under it. While something is open, everything else on the
page steps back.

Lists read left to right. Ten across, the rank is small and starts the name's line, so the name
keeps the tile's width; stacking a large number above the name was tried and looked bad. Where
tiles are bigger (Timeline, and lists once the page narrows to five across) the rank is large,
beside the name. On a phone the lists show the cover and rank only, and the name is in the
details; Timeline is two across and keeps the name.

## Layout

The page uses the frame that Discover, Recommend, What's New and About share, so moving between
them doesn't shift anything:

- `Container size="list"`, inside the shell's own padding. Not `wide`, which is for Explore and
  the map, where a filter rail sits beside the content.
- Their heading: `--text-display`, the subtitle tight under it, left-aligned, starting at the same
  height.
- The spacing tokens, and the document scrolls. No inner scroll area.
- Year and decade labels sit in a narrow column to the left of their row, and move above it on a
  narrow screen.
- The switches sit on the heading's line and wrap under it when there isn't room.

At this width the year strip doesn't quite fit, so it scrolls sideways and keeps the picked year
in view.

## Rules for the data

- Years run from 1980 to the current year. Before 1980 most games sit near the geek rating's
  starting value, so the order says little.
- Ranked by `geek_rating`, highest first, ties by `game_id`. Games without one are left out.
- Editions count separately, as BGG lists them.
- Complexity is BGG's `average_weight`, as in Discover, not the model's prediction.
- One DuckDB query over the catalog already in the browser, joined to `thumbnails`, run again
  when box art arrives (as Discover does). No warehouse, artifact or column changes.

## What it's built from

### Used as they are

| Part of the page | Existing piece |
| --- | --- |
| Page width, vertical spacing | `Container` (`list`), `Stack` |
| View switch, Top 10 / Top 25 | `SegmentedControl` (`md`) |
| The strip of years | One `SegmentedControl` (`sm`) per decade, in a row that scrolls when it doesn't fit |
| Previous / next year | `Button` (`outline`, `icon-sm`) |
| Complexity, players, play time | `ComplexityBadge`, `boxPlayersLabel`, `boxPlaytimeLabel` |
| Mechanics | `TagChip` |
| Loading and error messages | Discover's wording and "Try again" |
| Page heading, load-in | Discover's heading styles, `.rise-in` |

### Extended

- **`GameTile`: a `lead` prop.** A value ahead of the name: the rank in a list, the year in
  Winners. Small on the name's line in a `compact` tile, large otherwise and for Winners' years. Its art frame also becomes adjustable (4:3 stays the default), because ten across
  needs a square one. Existing uses don't change.
- **`GameHero`: a `bare` prop.** No border or padding of its own, so it can sit inside the
  details panel. The panel's contents are then the ones Recommend shows for the chosen game: a
  line of facts, designers, tags. The mockup shows the same facts as labelled numbers; the hero's
  line replaces that. Geek rating is added to it, since it's what the page ranks by.

### Moved out of Recommend

- **The panel that opens under a game** (joined outline, slide, scroll into view) lives inside
  `ResultSection.svelte`. It becomes `$lib/catalog/OpenPanel.svelte`, and Recommend uses it from
  there. Recommend should look and behave exactly as it does now.

### New

- `src/routes/(app)/top-games/`: the page, and one grid component for a list of ranked games,
  used by all three views. It sets its own column counts, as `GameTileRow` does, because
  `AutoGrid` can't promise ten.
- `src/lib/catalog/top-by-year.ts`: the query and the grouping by year and decade, with unit
  tests.

## Getting around

- The page is `/top-games`, signed-in only, in the **Games** menu on desktop and mobile.
  `+layout.svelte` has a note listing a timeline as a future *tool*; its own rule says Games is
  for ways into the catalog, which this is. The note gets corrected.
- The view and year live in the URL (`?view=timeline&year=1997`), so a link or a refresh keeps
  them. The year carries between views.
- In Year by year, clicking a year opens it in Timeline, which is how you reach its top 25.

## Approaches considered

- **Layout.** A table with years across and ranks down allowed comparing years, but Phil preferred
  one year at a time. A grid with a large #1 per year broke the alignment between years. Both were
  mocked up and dropped.
- **The tile.** A new tile component would match the mockup exactly but duplicate `GameTile`.
  Chosen: extend `GameTile`.
- **The strip.** `YearFilter` is tied to Explore's filters and shows one year at a time. A custom
  strip would need its own button styles. Chosen: `SegmentedControl` per decade. The picked year
  then has the app's usual selected look, not the mockup's solid orange.

## Not in this

- Dragging along the strip and arrow-key stepping, which the mockup has. They're extras.
- Opening the page to signed-out visitors. Keeping the data behind one function leaves room for it.
- Filters, sorting, or years before 1980.

## Placeholders for Phil

The heading, the line under it, the menu row's description, and the three view names if they
change.

## Done when

- The unit tests and `just verify` pass.
- Checked in light and dark at wide, half-width, tablet and phone widths, and Recommend is
  unchanged.
- The roadmap item moves to Done with the PR number, in the same PR.
- The PR is open and Phil has reviewed the page.
