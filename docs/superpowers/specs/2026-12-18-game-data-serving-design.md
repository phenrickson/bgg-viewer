# How game data reaches the browser: design

**Status:** for review. Nothing is built.

## Goal

Make the site cheap and quick enough to open sign-up without watching the bill, without
advertising it yet. It's paid for out of pocket.

Three changes:

1. The similarity file downloads when a tool needs it, not at every sign-in.
2. The game page gets its similar games' names, years and ratings from the catalog.
3. The warehouse API answers for a single game from Firestore, not BigQuery.

The rule for future features: **sets come from files, single things come from Firestore.
BigQuery prepares both and doesn't answer visitors directly.**

**Out of scope:** sign-up itself (emailed code, password reset, rate limits, budget alert),
moving accounts to Firestore, the catalog's contents, how the game page looks, and the
API's other endpoints.

## Today

Measured on live data, 2026-12-17, before the new refresh policy (warehouse #189).

| | |
|---|---|
| Download at sign-in | About 17.6 MB, of which the similarity file is 9.8 MB |
| BigQuery billed per uncached game lookup | Up to 178 MB: 168 MB from `game_neighbors`, at most 10 MB from `game_profile` |
| Lookups BigQuery answers free from its cache | About 45% |
| Use in the last 30 days | 14 accounts, about 600 game page views |
| Cost at 1,000 daily users, 20 game pages each | Roughly $350 to $640 a month |

`game_neighbors` is clustered but not partitioned, so each lookup reads the whole table.

## Approaches

| Approach | Trade-off |
|---|---|
| **Firestore behind the API** (chosen) | The page's own data arrives as it does now. Adds a database and a daily copy to look after. |
| Partition `game_neighbors` only | Small change, roughly $70 a month at the same traffic (estimated, untested). BigQuery still bills every visitor. Worth doing anyway, for the fallback. |
| Build the page from the catalog, plus a file or endpoint for the rest | No new database, but one page gets stitched together from several sources, and a direct visit waits for the catalog. |
| Prepare a file per game every day | Cheap to serve, but handles about 144,000 files for a few hundred views. |
| Save a game the first time it's viewed | Barely helps. BigQuery already caches repeats, and the cost is in first views. |

## Design

```
BigQuery ── publish ──> daily copy (changed games only) ──> Firestore
   │                                                           │
   │                                       warehouse API  <────┤
   └── only when Firestore has no answer ──────┘
                                               │
                                        game page, /api/similar
```

### 1. Similarity file on demand (bgg-viewer)

Remove the `fetchVectors()` call from `src/routes/+page.svelte`. Recommend, BGG.CON and
Lineage already load the file themselves, and Recommend uses `/api/similar` until it
arrives. Sign-in drops to about 7.9 MB.

The trade-off is a wait the first time someone opens one of those tools each day.

### 2. Similar games from the catalog (bgg-viewer)

The game page takes only IDs and similarity from the API, in order, and looks up each name,
year, average and geek rating in the catalog. Recommend already works this way:
`/api/similar` sends it only IDs and similarity.

- **The catalog has them all.** A game needs at least 30 ratings to appear in a similar list
  (100 in two of the three), and the catalog holds every game with 30 or more. Any ID it
  doesn't have is left out.
- **The page starts loading the catalog.** Today it uses the catalog only if another page
  already loaded it. Coming from the home page or Explore, it's there. On a direct visit the
  rest of the page shows right away, and similar games fill in when the catalog arrives
  (5.9 MB the first time that day, then from the browser's cache).
- The section showing where a game sits in the catalog then appears on direct visits too.
- Similar games show the same ratings as the rest of the site.

### 3. The Firestore records (bgg-data-warehouse)

One record per game, keyed by game ID, for every row in `game_profile` (about 144,000).

| Field | Contents |
|---|---|
| `document` | The API's response for the game, without its similar games, as JSON text |
| `similar` | The three lists, in order, each entry an ID and a distance |
| `embedding_version`, `copied_at` | For checking |

**A game page is one read.** Similar lists hold no names or ratings, so a popular game's new
rating doesn't rewrite every record that lists it.

The API's response keeps its shape, except that similar games lose their names, years and
ratings. The viewer has to stop using those first (part 2).

The database is the project's default one, in the API's region, because only one database
per project gets the free quota. Automatic indexing is turned off for these fields: nothing
searches them, and indexes take storage and slow down writes.

### 4. The daily copy (bgg-data-warehouse)

A Python job that runs after Dataform's `publish` piece succeeds, and before the viewer is
told to rebuild its files. Like the hot-games job, it runs from the latest release.

1. Work out a fingerprint of each game's contents and compare it with a BigQuery table of
   what was last copied.
2. Write the games that differ, and delete records for games no longer in `game_profile`.
3. Save the fingerprints of the records that were written. If the job stops partway, the
   next run picks up the rest.
4. Check that the number of records matches `game_profile`, and read back a small sample.

**It compares contents, not download dates.** Predictions, similar lists and, after the core
rebuild, publisher or designer names can all change without a new download.

It stops without writing if `game_profile` or `game_neighbors` is empty or has lost more
than 10% of its rows since the last copy.

### 5. When something is missing or fails

- **No record, or a Firestore error:** the API asks BigQuery, as today, and logs it.
- **The copy fails:** pages show the previous day's data. The viewer is still told to
  rebuild, then the workflow run turns red.
- **Going back:** one API setting chooses Firestore or BigQuery. It starts on BigQuery.

`game_neighbors` is also partitioned the way `game_profile` is, so the fallback is cheap.
The model already drops and rebuilds its table, so the layout can change. It can be tried
in dev, and goes live with a release.

## A retrain, and the core rebuild

`feat/dataform-core` is waiting for new models and triggers one full rescore when it goes
live. A new embedding changes every similar list. Both look likely to land together, and
each means rewriting most or all records. The copy handles that as a large ordinary day.

- The `core` columns don't change, so this work doesn't have to wait for the rebuild.
- Game pages switch over while the copy runs. The map and similarity files follow when the
  viewer rebuilds. Until then, Recommend and a game's page can briefly disagree.
- The map and similarity files already carry the embedding version. With it on each record
  too, a mismatch that lasts can be found.

## Cost

List prices used: $0.03 per 100,000 reads and $0.09 per 100,000 writes, after 50,000 reads
and 20,000 writes free each day. The region wasn't labelled on the page they came from, so
confirm them before building.

**Writes.** The refresh fetches at most 6,000 games a day, and about 4,050 once the backlog
clears. With new games and about 1,500 changed similar lists, expect under 10,000 writes a
day. That's free. Rewriting every record costs about $0.11.

**Reads.** One per game page.

| Game pages a day | Firestore reads |
|---|---|
| 20 (today) | Free |
| 20,000 (1,000 people, 20 pages each) | Free |
| 200,000 (10,000 people) | About $1.35 a month |

**The copy** reads roughly 0.5 GB of BigQuery a day, about 15 GB a month. **Storage** should
be near the free 1 GB; measure it after the first copy.

## Found along the way: similar games use old ratings

From reading the code, not yet checked on live data: `game_similarity_search` only updates a
game when its embedding changes. Its ratings and rating counts stay as they were on that day,
and `game_neighbors` uses them to choose, rank and label similar games.

This design fixes what the page **shows**, because the catalog has current ratings. It doesn't fix
which games are **chosen**. That's a separate warehouse fix. It would make lists change more
often, so measure its effect on writes first.

## Order of work

1. **Viewer:** stop the early similarity download, and take similar games' details from the
   catalog. Independent of everything below.
2. **Warehouse:** partition `game_neighbors`.
3. **Warehouse:** create the database and permissions with Terraform, and add the copy job.
   Run it daily with nothing reading from it.
4. **Warehouse:** add the Firestore read to the API, switched off.
5. Compare the two sources, then switch it on.

Warehouse steps go through its usual branches, PRs and releases, with their own plan there.

## Checks before switching on

1. Every game in `game_profile` has a record.
2. For at least 1,000 games, popular, obscure and upcoming, the API's response is the same
   from both sources, apart from the similar games' names, years and ratings that the
   Firestore version leaves out.
3. Seven daily copies in a row succeed, with their write counts recorded.
4. A removed record and a blocked Firestore connection both still give a working page.
5. Every ID in `game_neighbors` is in the catalog, or the exceptions are counted and explained.
6. A game page is no slower than today (median 0.79 s).

## Left to the builder

Names, batch sizes, how the fingerprint is calculated, and the exact workflow step.

## Risks

- **One more thing to keep in step.** The copy can go stale or drift. The count, the sample
  check and the red run are there to catch it.
- **The fallback can hide a broken copy.** Pages keep working while BigQuery quietly bills
  for them, so fallbacks are logged and the count check fails the run.
- **No spending cap.** Firestore bills past the free quota automatically. The budget alert in
  the sign-up work should be in place before sign-up opens.
