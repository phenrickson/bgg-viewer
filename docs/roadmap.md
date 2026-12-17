# Roadmap

Things we're thinking about for the site, from the user's side. It's a loose list to pick
from and revisit, in no particular order. Add, reword and delete freely. Anything picked up
gets its own spec.

Where an idea leans on `bgg-data-warehouse` or `bgg-predictive-models`, it says so. Work
inside those repos is tracked there, not here.

## Ideas

- **Designer, artist and publisher pages.** A profile for a person or company, like a game
  has: their games and what characterises them. Today their names only link to a filtered
  Explore. *Warehouse: possibly, if the catalog's credits aren't enough.*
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
  its age: weekly for upcoming games and those from this year or the last two, every 2 to 12
  months for older ones. Weekly movement works for new games today; a surge in an older game
  would show up late.*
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
