# Top games by year: design

**Date:** 2026-12-21
**Status:** Built in #125. Approved by Phil, 2026-12-21 (plan: `docs/superpowers/plans/2026-12-21-top-games-by-year.md`)
**Branch:** `feat/top-games-by-year`
**Mockup:** https://claude.ai/artifact/ErLFYV6fZoL9ABwuL468VG (private to Phil)

## Why

A simple, visual page for the top games of each year by geek rating. Today that takes Explore's
filters, one year at a time.

## What it is

One page, three views on one switch:

- **Winners** (the default). Each year's #1 as a cover with its year, a row per decade. No name on
  the tile: the cover says it, and most were cut off. It's in the tooltip and the accessible label.
  Clicking a year opens its top 25 under that row.
- **Year by year.** A row per year, newest first, with its top ten.
- **Timeline.** A strip of years; the picked year's top 10 or 25 below, with its geek rating
  (labelled "geek"), complexity, players and play time on each game. The heading under the strip
  says what the list is ("2017 Top 10 by geek rating"), and a cover's frame stops at the
  thumbnail's 150px, so a wide tile doesn't hold its cover in empty space.

Clicking a game opens its details under it. While something is open, everything else on the
page steps back.

Lists read left to right. Where tiles have room (Timeline, ten across on a large screen, five
across on a narrow one) the rank is large, beside the name. Ten across in a mid-width window,
it's small and starts the name's line, so the name keeps the tile's width; stacking a large
number above the name was tried and looked bad. On a phone the lists show the cover and rank
only, and the name is in the details; Timeline is two across and keeps the name.

## Layout

- `Container size="wide"`, the width of the nav bar, Explore and the map, inside the shell's own
  padding. Discover and Recommend use `list` (64rem), which is meant for rows of text; for a page
  of covers it cut names short and left half of a large screen empty.
- The page responds to its own width with container queries: covers and labels grow with it, lists
  go from ten across to five, Timeline from five to two.
- The same heading as Discover and Recommend: `--text-display`, the subtitle tight under
  it, left-aligned, starting at the same height.
- The spacing tokens, and the document scrolls. No inner scroll area.
- Year and decade labels sit in a narrow column to the left of their row, and move above it on a
  narrow screen.
- The switches sit on the heading's line and wrap under it when there isn't room.

When the year strip doesn't fit, it scrolls sideways and keeps the picked year in view.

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
| Page width, vertical spacing | `Container` (`wide`), `Stack` |
| View switch, Top 10 / Top 25 | `SegmentedControl` (`md`) |
| The strip of years | One `SegmentedControl` (`sm`) per decade, in a row that scrolls when it doesn't fit |
| Previous / next year | `Button` (`outline`, `icon-sm`) |
| Complexity, players, play time | `ComplexityBadge`, `boxPlayersLabel`, `boxPlaytimeLabel` |
| Mechanics | `TagChip` |
| Loading and error messages | Discover's wording and "Try again" |
| Page heading, load-in | Discover's heading styles, `.rise-in` |

### Extended

- **`GameTile`: a `lead` prop.** A value ahead of the name: the rank in a list, the year in
  Winners. Its size follows the tile's own width, large by default and small on the
  name's line when the tile is narrow. Winners' years are one size at every width, a label under
  the cover (smaller than first built, in the fix that lined the covers up in Safari).
  The name can be left off the tile while staying its label. Its art frame also becomes adjustable (4:3 stays the default), because ten across
  needs a square one. Existing uses don't change.
- **`GameHero`: a `bare` prop.** No border or padding of its own, so it can sit inside the
  details panel. The panel's contents are then the ones Recommend shows for the chosen game: a
  line of facts, designers, tags. Not the cover: the panel opens from the tile that shows it
  (`GameHero` leaves the art out when given no `image`). The mockup shows the same facts as labelled numbers; the hero's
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

- The page is `/top-games`, signed-in only, "Best Of" in the **Games** menu on desktop and mobile.
  `+layout.svelte` has a note listing a timeline as a future *tool*; its own rule says Games is
  for ways into the catalog, which this is. The note gets corrected.
- The view and year live in the URL (`?view=timeline&year=1997`), so a link or a refresh keeps
  them. The year carries into Timeline from Winners and Year by year. In Winners the year in the
  URL is the one that's open, so switching to Winners starts with everything closed.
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
- The 64rem width of Discover, Recommend and What's New, which don't grow with the screen either.
  Recommend shows tiles and has the same problem this page had. That's its own piece of work.

## Done when

- The unit tests and `just verify` pass.
- Checked in light and dark at wide, half-width, tablet and phone widths, and Recommend is
  unchanged.
- The roadmap item moves to Done with the PR number, in the same PR.
- The PR is open and Phil has reviewed the page.
