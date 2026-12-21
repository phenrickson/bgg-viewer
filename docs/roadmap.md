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
2. **Top games by year.** Small and visual, and the data is already in the catalog.
3. **Rethinking Explore's layout, then designer, artist and publisher pages.** Work out how to
   show a set of games once, then use it for both.
4. **What's hot.** Start with newer games, which are fetched weekly. First check how far back
   the ratings history goes.
5. **The game tray, then compare games.** Compare is the first thing the tray can do. The tray
   should also cover getting from the map back to Explore.
6. **Game nights.** Builds on the tray, and adds saving things to an account. Saved queries is a
   small step after that.
7. **User predictions.** The viewer side can be sketched any time; the build waits on the
   modelling rework.
8. **A home page for signed-in users.** By now there is enough to put on it.
9. **Pages anyone can see.** The point where we might start telling people about the site.

Fit in anywhere: About the data, live game of the day, comparing collections. Waiting on
something: the guided map tour (the embedding refit) and upcoming games (a clearer idea).

## Ideas

- **Designer, artist and publisher pages.** A profile for a person or company, like a game
  has: their games and what characterises them. Today their names only link to a filtered
  Explore. *Warehouse: the core rebuild (bgg-data-warehouse PR #194, held back until the new
  models are ready) gives designers, artists and publishers stable IDs, so their pages can
  link by ID rather than name. Possibly more, if the catalog's credits aren't enough.*
- **Guided map tour.** Scroll through how the map works and what it shows. A draft exists at
  `/dev/map/story`; it needs final copy and a public home. *Predictive-models: map
  coordinates and neighbours, so a refit of the embedding may change what the tour says.*
- **About the data.** Explain ratings, complexity, player-count votes and the predictions.
  The page and charts exist; the copy is still placeholder.
- **From the map back to Explore.** Select games on the map and open them in Explore. The
  other direction exists: Explore's Map link opens your current set on the map.
- **Saved queries.** Name a set and come back to it. Explore's filters already live in the
  URL, so a link works today; there is nowhere to keep one.
- **Comparing collections.** What two people both own, and how alike their shelves are.
  *Warehouse: synced collections.*
- **Upcoming games.** Do more with predictions for games that aren't out yet. Open: what
  someone would want beyond Discover, Explore and What's New. *Predictive-models:
  predictions.*
- **Live game of the day.** Signed-in users get a daily pick from the full catalog, instead
  of the fixed set built with the site.
- **What's hot.** A weekly report of the games that are changing: rising in user ratings,
  picking up steam, jumping the most in geek rating. *Warehouse: every fetch of a game's
  ratings is already kept, so the history exists, but how often a game is fetched depends on
  its publication year and rating count: weekly or every two weeks for new, upcoming and
  popular games, down to yearly for old games with few ratings. Weekly movement works for new
  and popular games; a surge in an older, little-rated game would show up late. BGG's own
  hot list is also collected daily now (`raw.hot_games`).*
- **Top games by year.** One simple, highly visual page for the top games of each year by geek
  rating, over time. Possible today through Explore's filters, a year at a time.
- **User predictions.** Bring a user's collection model into the site, instead of separate
  Quarto reports. Start by sketching what it looks like here. *Predictive-models: needs rework
  of the collection pipeline, probably with a different type of model. Today models are trained
  for a short list of users in its config. Warehouse: already has a table of user predictions.*
- **Real sign-up.** Sign up, receive a code by email, and have a verified login, replacing the
  one shared registration code. Planning includes working out what a sudden influx of users
  would cost on the current architecture, and what breaks first. *Users live in the shared
  warehouse table, `core.users`, so each login is a BigQuery query.*
- **Rethinking Explore's layout.** List / Visualize is all or nothing: either a table of the
  games or charts about them, never both. Rework the layout, or come up with a separate
  style. Still vague. Goes hand in hand with the designer, artist and publisher pages, which
  shouldn't just be "here are the games" either.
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

## Done

Move things here when they ship, with a link to the PR.

- **Similar games from the catalog** (#118). A game page takes its similar games' names,
  years and ratings from the catalog, and similarity data downloads only when a page needs
  it, not at sign-in. The viewer's part of the game data design under sign-up and the cost
  review.
- **Catalog load retries** (#119). If the catalog fails to load, the next page that needs it,
  or "Try again", starts a fresh load instead of staying broken until a reload.
