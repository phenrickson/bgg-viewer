# Roadmap

Where the site is heading, from the user's side. **Up next** is the order we plan to build in;
**Ideas** is the full list it draws from, in no particular order. Add, reword, reorder and
delete freely. Anything picked up gets its own spec.

Where an idea leans on `bgg-data-warehouse` or `bgg-predictive-models`, it says so. Work
inside those repos is tracked there, not here.

## Up next

1. **Real sign-up and the cost review.** Get it working and available now, without advertising
   it. The cost review came first and changed how game data reaches the site: sets come from
   files, single games come from Firestore, and BigQuery prepares both without answering
   visitors directly (spec: `docs/superpowers/specs/2026-12-18-game-data-serving-design.md`).
   The viewer's part shipped in #118. Next is the warehouse's part: copy game pages to
   Firestore and have its API read them there. Sign-up itself comes after.
2. **Rethinking Explore's layout, then designer, artist and publisher pages.** Work out how to
   show a set of games once, then use it for both.
3. **What's hot.** Start from BGG's own hot list, which the warehouse now saves every day. It
   needs a couple of weeks of lists before there is movement to report.
4. **The game tray, then compare games.** Compare is the first thing the tray can do. The tray
   should also cover getting from the map back to Explore.
5. **Game nights.** Builds on the tray, and adds saving things to an account. Saved queries is a
   small step after that.
6. **User predictions.** The viewer side can be sketched any time; the build waits on the
   modelling rework.
7. **A home page for signed-in users.** By now there is enough to put on it.
8. **Pages anyone can see.** The point where we might start telling people about the site.

Fit in anywhere: About the data, live game of the day, comparing collections. Waiting on
something: the guided map tour (the embedding refit) and upcoming games (a clearer idea).

## Ideas

- **Designer, artist and publisher pages.** A profile for a person or company, like a game
  has: their games and what characterises them. Today their names only link to a filtered
  Explore. Build them by ID, since names change. *Warehouse: the IDs are already in its `core`
  tables, so this can start any time. The core rebuild (bgg-data-warehouse PR #194, held back
  until the new models are ready) adds them to `games_features`, which the catalog is built
  from, and keeps names current.*
- **Original publishers.** Tell a game's original publisher from the companies that localise
  it. Most "publishers" by game count are localisers (999 Games, Korea Boardgames, Hobby
  Japan), so they crowd publisher pages and a designer's publisher list. The catalog can spot
  localisers: they almost never publish a game alone, and share each game with five or more
  others, so `/dev/design` leaves them out for now. *Warehouse: BGG lists a game's original
  publisher first (sometimes two or three), then the rest alphabetically: KOSMOS for Catan,
  Feuerland for Terra Mystica, Leder Games for Root. The Dataform rebuild
  (`feat/dataform-core`) keeps that order in `games_features.publishers` once
  [bgg-data-warehouse#197](https://github.com/phenrickson/bgg-data-warehouse/pull/197) is
  merged into it; production gets it when the rebuild ships. Then the viewer can take the
  publishers before the alphabetical run. When a list is alphabetical from the start, the
  order can't tell us who was first. BGG's versions (each edition's publisher, year and
  language) could settle those, but take an extra fetch.*
- **Guided map tour.** Scroll through how the map works and what it shows. A draft exists at
  `/dev/map/story`; it needs final copy and a public home. *Predictive-models: map
  coordinates and neighbours, so a refit of the embedding may change what the tour says.*
- **About the data.** Explain ratings, complexity, player-count votes and the predictions.
  The page and charts exist; the copy is still placeholder.
- **From the map back to Explore.** Select games on the map and open them in Explore. The
  other direction exists: Explore's Map link opens your current set on the map.
- **Saved queries.** Name a set and come back to it. Explore's filters already live in the
  URL, so a link works today; there is nowhere to keep one. Save designers, artists,
  publishers and families by ID: the URL holds their names, and a renamed one would match
  nothing. *Warehouse: the core rebuild (PR #194) updates a few hundred of those names at once,
  which can also break links people already have.*
- **Comparing collections.** What two people both own, and how alike their shelves are.
  *Warehouse: synced collections.*
- **Upcoming games.** Do more with predictions for games that aren't out yet. Open: what
  someone would want beyond Discover, Explore and What's New. *Predictive-models:
  predictions.*
- **Live game of the day.** Signed-in users get a daily pick from the full catalog, instead
  of the fixed set built with the site.
- **What's hot.** A weekly report built on BGG's hot list, its top 50 trending games: what's
  new on it, what climbed or fell, and how long each game has stayed. Possible later addition:
  games rising in user ratings or jumping in geek rating, from our own downloads. *Warehouse:
  the list is saved daily in `raw.hot_games`, since December 2026. Earlier lists can't be
  recovered, and nothing passes the data to the viewer yet.*
- **User predictions.** Bring a user's collection model into the site, instead of separate
  Quarto reports. Start by sketching what it looks like here. *Predictive-models: needs rework
  of the collection pipeline, probably with a different type of model. Today models are trained
  for a short list of users in its config. Warehouse: already has a table of user predictions.
  The core rebuild branch can also build the data as it stood on a past date, back to June
  2025, which may help the rework.*
- **Real sign-up.** Sign up, receive a code by email, and have a verified login, replacing the
  one shared registration code. Planning includes working out what a sudden influx of users
  would cost on the current architecture, and what breaks first. *Users live in the shared
  warehouse table, `core.users`, so each login is a BigQuery query.*
- **Rethinking Explore's layout.** List / Visualize is all or nothing: either a table of the
  games or charts about them, never both. Rework the layout, or come up with a separate
  style. Still vague. Goes hand in hand with the designer, artist and publisher pages, which
  shouldn't just be "here are the games" either.
- **Discover, one question at a time.** Discover's job is to answer a couple of questions and
  discover games. Today it asks everything at once and shows every match at once, which is a
  lot. Instead, ask one question at a time, fade games in as the answers narrow them, and end
  on a short list of recommendations. Separate from the simpler exploration tool that's part
  of rethinking Explore.
- **Game nights.** Set criteria, pick games, and save them as a session for a night or a trip.
  *Predictive-models: an ad hoc version was used for the Spain and up-north trips. A local
  app (`src/selections/app.py`) filters a collection and tags each game lock, maybe or other,
  plus whether it's coming; a Quarto report turns that into a menu.*
- **A tray for picking games.** Add games from anywhere (Explore, the map, Recommend, Lineage)
  to a small tray that follows you around, then do something with the group: compare them, map
  them, start a game night. Could be the picking step for game nights and cover getting from
  the map back to Explore.
- **Compare games.** Two to four games side by side: complexity, best player count, play time,
  ratings, and the mechanics they do and don't share.
- **A home page for signed-in users.** Somewhere for what's hot, the daily game, your
  predictions and your next game night to show up. Wait until at least one of what's hot or
  user predictions exists, or it will feel empty.
- **Pages anyone can see.** Nearly everything is behind the login, so a shared link lands on a
  sign-in screen. Top games by year and what's hot are good candidates to open up, and could be
  prebuilt like the landing page to keep visits cheap.

- **Pages that grow with the screen.** Discover, Recommend and What's New stop at 64rem, so a
  large window is mostly empty on either side. Recommend's tiles suffer most. Top games by year
  uses the wide layout and could be the model.

- **Complexity badge colours.** Light and Medium-Light both read pink, and the bands don't run
  light to heavy. `ComplexityBadge` mixes the orange into a grey in `oklch`, which swings the
  hue through magenta; mixing in `oklab` fades it instead. Discover's `GameRow` has its own copy
  of the badge to check too.

- **Top games by year, still to do.** The picked year in Timeline's strip is easy to miss and
  sits against the arrow: fill it, and pad the strip's ends. The current year's games sit low
  because they have few ratings yet, so the year looks weak: say they're still being rated.

## Done

Move things here when they ship, with a link to the PR.

- **Similar games from the catalog** (#118). A game page takes its similar games' names,
  years and ratings from the catalog, and similarity data downloads only when a page needs
  it, not at sign-in. The viewer's part of the game data design under sign-up and the cost
  review.
- **Catalog load retries** (#119). If the catalog fails to load, the next page that needs it,
  or "Try again", starts a fresh load instead of staying broken until a reload.
- **Top games by year** (#125). Each year's top games by geek rating, from 1980 on: every year's
  winner, a top ten per year, and a timeline with one year at a time. "Best Of" in the Games menu.
  Then (#128): tiles line up in Safari, here and on Recommend; smaller years on Winners; and in
  Timeline, covers framed without empty space, the geek rating labelled, a heading that says
  what the list is, and no repeated cover in a game's panel.
- **Tests on every PR** (#129). A `ci` workflow runs `pnpm check` and `pnpm test` on PRs to
  main. The artifact signing tests no longer fail when `.env` sets `ARTIFACTS_VIA_SERVER=1`
  (`just dev-lan`). PRs that only change docs skip it (#131).
