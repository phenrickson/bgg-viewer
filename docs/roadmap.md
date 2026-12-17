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
- **Map and Explore together.** Select games on the map and open them in Explore, or see an
  Explore set on the map.
- **Saved queries.** Name a set and come back to it. Explore's filters already live in the
  URL, so a link works today; there is nowhere to keep one.
- **Comparing collections.** What two people both own, and how alike their shelves are.
  *Warehouse: synced collections.*
- **Upcoming games.** Do more with predictions for games that aren't out yet. Open: what
  someone would want beyond Discover, Explore and What's New. *Predictive-models:
  predictions.*
- **Live game of the day.** Signed-in users get a daily pick from the full catalog, instead
  of the fixed set built with the site.

## Done

Move things here when they ship, with a link to the PR.
