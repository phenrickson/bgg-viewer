<script lang="ts">
  /**
   * PROTOTYPE — the overview of the design exploration: what's working on Explore and Best Of,
   * the directions for each of the three threads (each one live, linked), the recommendation,
   * and the wording. A page in the app rather than a doc, so every claim sits one click from
   * the thing it's about.
   */
  import { Container } from '$lib/components/ui/layout';
  import ProtoNav from './_lib/ProtoNav.svelte';

  const p = (kind: string, name: string, v = '') => `/dev/design/people/${kind}/${encodeURIComponent(name)}${v ? `?v=${v}` : ''}`;
</script>

<svelte:head><title>Design directions (prototype) · Boardgame-Viz</title></svelte:head>

<Container size="content">
  <ProtoNav />
  <article class="doc">
    <header>
      <p class="kicker">Design exploration · December 2026</p>
      <h1>Explore, shelves, and people pages</h1>
      <p class="lede">
        Three directions for each thread, all live on the real catalog. They share three pieces: the <b>tile</b>,
        the <b>shelf</b> (a titled row of tiles that pages, with "See all" into Explore), and the <b>profile</b> (one
        plain sentence about a set of games, plus what's unusually common in it). Nothing here is wired into the
        real pages: it's all under <code>/dev/design</code>, which only exists in <code>pnpm dev</code>.
      </p>
    </header>

    <section class="round2">
      <h2>Round 3</h2>
      <ul class="recs">
        <li>
          <b><a href="/dev/design/dashboard">Dashboard</a> (new), a separate tool beside Explore</b>, not a toggle on it, so Explore
          D's Simple/Advanced switch is superseded. How many players comes first (best at, or recommended at), then play time, weight,
          era and type, four numbers, four charts that are also filters (best player count, weight, play time, year) and covers.
          It writes Explore's filters, so "Open in Explore" carries them, except "recommended at N", which Explore can't ask yet.
        </li>
        <li>
          <b><a href="/dev/design/people">People index</a>:</b> publishers count only games they likely published first (with hand
          corrections for famous games), so localisers drop out without a separate rule. Rising designers are new since five years
          ago and rated highest; Busiest designers have the most games since then.
        </li>
      </ul>
      <h3>Where this was left, and what's next</h3>
      <ul class="recs">
        <li>
          <b>The dashboard doesn't work yet.</b> Phil's review: it isn't simpler, because the games are hidden under the player row,
          filters, numbers and four full-width charts (covers start about 800px down). The name is placeholder too. Options on the
          table, none chosen: (1) games on the first screen with the four charts small in a column beside them, folding behind a
          button on a phone; (2) no chart area, with each filter pill showing its own small chart when opened; (3) covers first,
          charts after them.
        </li>
        <li>
          <b>Profile charts: Phil's call.</b> The map, games-per-year and shape charts on profiles were called "just plain bad" and are
          to go. Ideas being riffed on: complexity against all games, top mechanics and categories against how common they are,
          best and recommended player counts, all reusing the charts panel's pieces and clicking through to Explore.
        </li>
        <li>
          <b>Publishers.</b> The "likely original" rule ranks the index well, but per game it's often wrong outside the hand-corrected
          famous games (Pegasus gets Captain Sonar and Kemet). The fix is the warehouse keeping BGG's publisher order (roadmap:
          original publishers), being worked on in another session.
        </li>
        <li>
          <b>Explore D's Simple/Advanced toggle</b> is superseded: the easier tool is its own page.
        </li>
        <li>
          <b>Discover</b>, one question at a time, is a separate task (roadmap).
        </li>
      </ul>
    </section>

    <section class="round2">
      <h2>Round 2, after your review</h2>
      <p>What you decided, and what's new to look at. The round-1 write-up is below, unchanged.</p>
      <ul class="recs">
        <li>
          <b>Explore → <a href="/dev/design/explore?v=d">D · Simple + Advanced</a> (new).</b> You wanted a less advanced version
          beside today's tool: fewer controls and simpler results. D opens on a search, five questions (players, play time, weight,
          era, type: Discover's words), a sort and covers, with a one-line summary. "Advanced" opens today's rail, strip, table and
          charts with the same filters. A link carrying a filter the simple layer can't show (a designer, say:
          <a href="/dev/design/explore?des=Uwe+Rosenberg&v=d">try it</a>) opens in Advanced, so nothing is filtered out of sight.
        </li>
        <li>
          <b>Shelves → <a href="/dev/design/browse">Browse</a>,</b> its own item under Games, with Best Of kept as the by-year view.
          A fresh mix on every visit (the seed goes in the URL, so back, reload and a shared link keep the page), the two top shelves
          fixed, and Shuffle. A fresh visit prefers a draw that repeats the fewest shelves you saw recently. <b>My collection</b>
          narrows every shelf to the games you own, adds shelves about your own shelf, and hides any with fewer than four of your games.
        </li>
        <li>
          <b>People → <a href={p('designer', 'Uwe Rosenberg')}>A · Profile</a>, plus a way to get around.</b> A switcher at the top
          of every profile (designers, publishers, artists; type a name), a <a href="/dev/design/people">People index</a> that would
          live at Games › People, and three more charts: where their games sit on the map, games per year by weight, and their games
          against all games (drag a chart to open those games in Explore).
        </li>
      </ul>
      <p class="note">
        Still open: whether a reload of Browse keeps the mix (it does now) or reshuffles; the copy throughout (placeholder);
        a page per person by ID rather than by name. Discover's simplification is a separate task. Original publishers wait on the
        warehouse keeping BGG's publisher order (roadmap).
      </p>
    </section>

    <section>
      <h2>The short version (round 1)</h2>
      <ul class="recs">
        <li>
          <b>Explore → <a href="/dev/design/explore?des=Uwe+Rosenberg&v=b">B · One page</a>.</b> The right side becomes a page you scroll:
          a summary sentence, the best of these games as covers, the strip, what sets them apart, then every game in the table, then
          charts. No more swapping: you scroll from browsing to detail. It's also the same page as a designer's.
        </li>
        <li>
          <b>Shelves → <a href="/dev/design/browse">A · Mix</a>,</b> as a new "Browse" page. Two fixed shelves, then a daily
          draw from a dozen kinds of shelf (a year, a player count, a mechanic, a designer, hidden gems...), never two of a kind side
          by side. Each shelf is an Explore filter, so "See all" opens it there. Best Of stays as the by-year archive, and its walls
          are direction C.
        </li>
        <li>
          <b>Designer and publisher pages → <a href={p('designer', 'Uwe Rosenberg')}>A · Profile</a>.</b> Who they are in one sentence,
          their best games, what sets their games apart, every game on a year-by-rating chart, who they work with, who makes games
          like theirs, and their best game each year as a Winners-style wall.
        </li>
      </ul>
    </section>

    <section>
      <h2>What's working, and what isn't</h2>
      <div class="two">
        <div>
          <h3>Explore</h3>
          <p class="good">Working</p>
          <ul>
            <li>The rail's order: search, which games, player count first; the long lists folded and counted.</li>
            <li>Everything is in the URL and runs in the browser: any filter is a link, and nothing waits on a server.</li>
            <li>The table is dense and well drawn: geek rating bars, complexity colour, best-at numbers in one row.</li>
            <li>The strip is both a chart and a control: you drag a histogram to filter.</li>
          </ul>
          <p class="bad">Not working</p>
          <ul>
            <li><b>List / Visualize is a swap.</b> Charts and games are never on screen together, so Visualize is a room you have to remember to visit, and it repeats the strip (best at N players is in both).</li>
            <li><b>Nothing says what the games are, in words.</b> You get a count, then six medians whose labels are cut off ("median complexity li…", "most often best at c…").</li>
            <li><b>No covers.</b> Best Of and Recommend showed that scanning covers is a pleasure; Explore's covers are 32px thumbnails.</li>
            <li><b>The bar charts count, they don't characterise.</b> Uwe Rosenberg's top categories are Card Game and Economic, like everyone's. What's his is Farming: 43% of his games against 1% of all. The family chart also shows BGG's housekeeping ("Admin: Better Description Needed", "Digital Implementations").</li>
            <li><b>The words date from building sets:</b> "Shape of this set", "games in all rated games", "Universe", "in scope".</li>
          </ul>
        </div>
        <div>
          <h3>Best Of</h3>
          <p class="good">Working</p>
          <ul>
            <li>Winners is the best page on the site: a wall of covers that tells you about decades at a glance.</li>
            <li>Details open in place (OpenPanel) without leaving the wall.</li>
            <li>One query answers every view; the question lives in the URL.</li>
            <li>Since #128, tiles line up in every engine.</li>
          </ul>
          <p class="bad">Not working</p>
          <ul>
            <li><b>One axis.</b> Every view is year × geek rating, so it can't become the browsing page on its own.</li>
            <li><b>Year by year is 47 identical rows:</b> the variety a scroll of shelves needs isn't there.</li>
            <li><b>Dead ends.</b> A year has no "See all" into Explore.</li>
            <li><b>The current year looks weak</b> (Got Five!, Container) because its games are still being rated: the roadmap's open item.</li>
            <li><b>Its parts live in the route:</b> TileGrid, and a GameList whose name collides with Explore's. Shelves and profile pages need them, so they'd move to <code>$lib/catalog</code>.</li>
          </ul>
        </div>
      </div>
    </section>

    <section>
      <h2>1 · Explore</h2>
      <p>All three keep the rail, the URL and the table; they change what sits around the table. Each opens on the same filters as /games, so <a href="/dev/design/explore?des=Reiner+Knizia&v=a">any Explore link</a> works with <code>/dev/design/explore</code> in front.</p>
      <div class="dirs">
        <div class="dir rec">
          <h3><a href="/dev/design/explore?v=d">D · Simple + Advanced</a> <span class="tag">Round 2</span></h3>
          <p>A simpler layer on top of today's tool: search, five questions, a sort and covers, with a one-line summary. "Advanced" is today's rail, strip, table and charts, on the same filters.</p>
          <p class="pro">Fewer controls and friendlier results for most visits, and the advanced tool untouched for the rest. Same URL, so links still work.</p>
          <p class="con">Two layers to keep in step, and leaving Advanced has to drop filters Simple can't show (it says how many first).</p>
        </div>
        <div class="dir">
          <h3><a href="/dev/design/explore?des=Uwe+Rosenberg&v=a">A · Side panel</a></h3>
          <p>The table stays the workspace, filling the height. Beside it, always on, "About these games": what sets them apart (click one to filter by it) and the charts.</p>
          <p class="pro">Both at once, with no scrolling; the closest to Explore today.</p>
          <p class="con">Costs the table a column at 1440px (Ratings goes), and only works on wide screens: below ~1200px the panel has to fold away again.</p>
        </div>
        <div class="dir">
          <h3><a href="/dev/design/explore?des=Uwe+Rosenberg&v=b">B · One page</a> <span class="tag">Round 1 pick</span></h3>
          <p>The right side scrolls as a page: summary sentence → the best of these, as covers → the strip → what sets them apart → every game (table) → charts. The rail stays put beside it.</p>
          <p class="pro">Reads in the order you think: what is this, what's good in it, what's it like, then everything. Covers in Explore. It's the same page as a designer's, so one layout serves both.</p>
          <p class="con">The table isn't the whole height any more (a 40rem box), and anyone after the table alone scrolls past the overview. A "Jump to the table" link, or remembering where you were, would ease that.</p>
        </div>
        <div class="dir">
          <h3><a href="/dev/design/explore?des=Uwe+Rosenberg&v=c">C · Lenses</a></h3>
          <p>Today's layout, plus the summary sentence, the plainer words, and <b>Covers</b> beside Table and Charts (TileGrid and GameTile, replacing the unused GameCards).</p>
          <p class="pro">Cheap, and a step towards A or B rather than away from them.</p>
          <p class="con">Still all or nothing: three rooms instead of two.</p>
        </div>
      </div>
      <p class="note">Not prototyped: a phone layout for A or B (both stack like today below 900px), and remembering scroll position in B.</p>
    </section>

    <section>
      <h2>2 · A page of shelves</h2>
      <p>
        A shelf is an Explore question (a filter plus an order), a title, and one line saying why the games are together. Rows
        page instead of scrolling sideways (the layout rule is vertical scroll only, and a pager never cuts a cover in half).
        What shows is seeded by the day, so a link means the same page all day; <code>?seed=</code> pins one, and Shuffle draws again.
      </p>
      <div class="dirs">
        <div class="dir rec">
          <h3><a href="/dev/design/browse">A · Mix</a> <span class="tag">Recommended</span></h3>
          <p>Two anchors (best of last year; new this year, by ratings so far), then a draw across families, at most one or two of each, interleaved so neighbours differ.</p>
          <p class="pro">The variety you asked for, with something you can count on at the top. Easy to add a family.</p>
          <p class="con">No sense of where you are in it; a page you'd scroll, not navigate.</p>
        </div>
        <div class="dir">
          <h3><a href="/dev/design/browse?v=sections">B · Sections</a></h3>
          <p>The same shelves grouped under When, How you play, What's in it and Who made it, three to a section, rotating within each.</p>
          <p class="pro">Orientation: you know where the player-count shelves are.</p>
          <p class="con">Less surprise, and a fixed skeleton that reads like a menu.</p>
        </div>
        <div class="dir">
          <h3><a href="/dev/design/browse?v=walls">C · Walls</a></h3>
          <p>The mix drawn as Best Of's ten-across walls, ranked, no paging.</p>
          <p class="pro">Denser and calmer; exactly Best Of's look, so Best Of is just this page with year shelves.</p>
          <p class="con">Ten tall tiles per shelf makes a long page; less "keep scrolling" pull.</p>
        </div>
      </div>
      <h3 class="sub">How it fits with Best Of and Explore</h3>
      <ul>
        <li><b>Browse</b> (this page) is the way in: covers, variety, no controls.</li>
        <li><b>Best Of</b> stays as the archive of years. "Best of 2019" shelves link to it, and its walls and tiles are the same parts.</li>
        <li><b>Explore</b> is where every "See all" lands, with the shelf's filter already set: browsing hands over to detail with nothing lost.</li>
        <li>Later: shelves for a signed-in user ("best at your group's size", "more like what you own"), built the same way.</li>
      </ul>
    </section>

    <section>
      <h2>3 · Designer and publisher pages</h2>
      <p>
        Every page answers two questions: <b>what are their best games</b>, and <b>what's characteristic of the games they make</b>.
        The second is the signature: the mechanics and categories far more common in their games than in all rated games, ranked so
        a trait that defines half their games beats a quirk two of them share. It reads true more often than not:
        Uwe Rosenberg is Farming and Automatic Resource Growth, Reiner Knizia is push-your-luck, set collection and tile-laying, GMT is wargames, hex grids and card-driven campaigns.
        By name for now, since the catalog carries names; the build goes by ID (roadmap).
      </p>
      <div class="dirs">
        <div class="dir rec">
          <h3><a href={p('designer', 'Uwe Rosenberg')}>A · Profile</a> <span class="tag">Recommended</span></h3>
          <p>Summary sentence and best-known game → their best (ranked shelf) → what sets them apart, beside every game on a year × rating chart → most played → coming up → who they work with, and who makes games like theirs → their best game each year, as a Winners wall.</p>
          <p class="pro">Answers both questions on the first screen, and the people links make a web you can wander.</p>
          <p class="con">Long for a newcomer with five games: below about eight it should fold to the summary, the covers and the signature.</p>
        </div>
        <div class="dir">
          <h3><a href={p('designer', 'Uwe Rosenberg', 'shelves')}>B · Shelves</a></h3>
          <p>Browse-first: summary, a signature band, then only shelves (best, most played, latest, coming up, with a frequent partner).</p>
          <p class="pro">Light, all covers, the same as the Browse page.</p>
          <p class="con">Loses the career and the "who's like them". Thin for what a profile should say.</p>
        </div>
        <div class="dir">
          <h3><a href={p('designer', 'Reiner Knizia', 'career')}>C · Career</a></h3>
          <p>The career is the spine: the year × rating chart and the signature first, then the walls, then people.</p>
          <p class="pro">Wonderful for a long career (Knizia, Kramer, GMT).</p>
          <p class="con">Empty for a short one, and their best games come later.</p>
        </div>
      </div>
      <p>Try: <a href={p('designer', 'Vital Lacerda')}>Vital Lacerda</a> · <a href={p('designer', 'Elizabeth Hargrave')}>Elizabeth Hargrave</a> (few games) ·
        <a href={p('artist', 'Vincent Dutrait')}>Vincent Dutrait</a> (an artist) · <a href={p('publisher', 'Stonemaier Games')}>Stonemaier Games</a> ·
        <a href={p('publisher', '999 Games')}>999 Games</a> (a localiser: see below).</p>
    </section>

    <section>
      <h2>One design language</h2>
      <table class="lang">
        <thead><tr><th>Piece</th><th>What it is</th><th>From</th><th>Where</th></tr></thead>
        <tbody>
          <tr><td>Tile</td><td>A cover, a name, optional rank or year ahead of it, optional facts at the foot</td><td>GameTile, as is</td><td>everywhere</td></tr>
          <tr><td>Shelf</td><td>A titled row of tiles that pages a row at a time, with "See all" into Explore</td><td>GameTileRow, now with <code>offset</code>, <code>tile</code>, <code>most</code> and a bindable <code>perRow</code> (opt-in, Recommend unchanged)</td><td>Browse, profiles, Explore B</td></tr>
          <tr><td>Wall</td><td>Ten across, a decade or a top ten</td><td>TileGrid (would move to <code>$lib/catalog</code>)</td><td>Best Of, profile careers, Shelves C</td></tr>
          <tr><td>Profile</td><td>One plain sentence about a set, and its signature</td><td>new: Summary, Signature</td><td>Explore header, profiles</td></tr>
        </tbody>
      </table>
      <p><b>When it's covers and when it's detail:</b> browsing pages are only tiles, shelves and walls, and every one of them ends in a "See all" that opens Explore. Explore is where the table, the strip and the charts live. Profile pages are both: covers at the top, detail below. That's also the order of Explore B.</p>
    </section>

    <section>
      <h2>Plainer words for Explore</h2>
      <p class="note">Suggestions only: you write the copy. The prototypes use the right-hand column where they can.</p>
      <table class="lang">
        <thead><tr><th>Now</th><th>Suggested</th><th>Where</th></tr></thead>
        <tbody>
          <tr><td>32,622 games in all rated games</td><td>32,622 rated games</td><td>Explore header</td></tr>
          <tr><td>94 games of 32,622</td><td>94 of 32,622 rated games</td><td>Explore header</td></tr>
          <tr><td>Shape of this set — drag a chart to filter</td><td>At a glance — drag across a chart to narrow</td><td>Strip heading</td></tr>
          <tr><td>(nothing)</td><td>Mostly Medium-Heavy, most often best at 2, about 90 min, 1992–2026.</td><td>Under the count (the Summary)</td></tr>
          <tr><td>Universe</td><td>Which games</td><td>Rail</td></tr>
          <tr><td>Search game names in this set</td><td>Search by name</td><td>Rail (screen reader label)</td></tr>
          <tr><td>None in this set.</td><td>None here.</td><td>Facet lists</td></tr>
          <tr><td>… games in scope</td><td>… games</td><td>Chart tooltips (strip, Visualize)</td></tr>
          <tr><td>your set sits inside the catalog's curve</td><td>these games, inside the curve of all games</td><td>Count / Share tooltips</td></tr>
          <tr><td>Show every game in scope as a faded backdrop behind the selection.</td><td>Show all games faintly behind these.</td><td>Scatter toggles (parked)</td></tr>
          <tr><td>List / Visualize</td><td>Table / Charts (and Covers)</td><td>View toggle, if it stays</td></tr>
          <tr><td>Top categories / mechanics (counts)</td><td>What sets these apart (signature)</td><td>Visualize's bar charts</td></tr>
        </tbody>
      </table>
    </section>

    <section>
      <h2>Things the data raised</h2>
      <ul>
        <li><b>Publishers are mostly localisers, and the warehouse doesn't mark the original.</b> The catalog can find localisers: publishers that almost never publish a game alone (under 6% of their games) and sit on games with five or more other publishers. That's 229 of them, led by Korea Boardgames, 999 Games, Hobby World, Devir and Hobby Japan. The prototypes now leave them out of publisher lists and "games like these", and mark a localiser's own page ("Mostly localisations"). Companies that do both (asmodee, IELLO, Matagot) land in the list too, so a real build wants a hand-kept override. Picking each game's one original from the catalog is weaker: with localisers and late arrivals removed, it's right for Agricola, Wingspan, Twilight Struggle, Gloomhaven, 7 Wonders, Dune: Imperium and Pandemic, wrong for Catan, Brass: Birmingham, Terraforming Mars, Ark Nova and Azul. The reliable source is BGG's version list (each edition's publisher, year and language); the warehouse's fetch doesn't ask for it yet.</li>
        <li><b>Placeholders.</b> "(Uncredited)" is the biggest designer (1,727 games), and there are (Self-Published) and (Web published). Pages and lists should leave them out; the prototypes do.</li>
        <li><b>Editions crowd shelves.</b> Agricola, Agricola (Revised Edition) and All Creatures Big and Small all sit in Uwe's most played. Grouping reimplementations would need data the catalog doesn't carry yet.</li>
        <li><b>People filters only OR.</b> "Games by both A and B" isn't something a scope can say, so a "with Hagen Dorgathen" shelf's See all shows either name's games.</li>
        <li><b>Summary honesty.</b> Uwe's 94 rated games are "mostly Light" (his small two-player games outnumber the big farms). True, and surprising; it might want "from Light to Heavy" when a set is spread out.</li>
        <li><b>Cost.</b> Every new query runs in the browser: a page's summary, signature and "games like these" take about 90ms together. Nothing new reaches the warehouse.</li>
      </ul>
    </section>

    <section>
      <h2>If you pick these, the build is roughly</h2>
      <ol>
        <li>Move TileGrid, Shelf, Summary and Signature to <code>$lib/catalog</code>; the GameTileRow changes are already here (opt-in).</li>
        <li>Profile pages by ID: carry designer, artist and publisher IDs in the catalog (core rebuild, warehouse PR #194), then the route.</li>
        <li>Explore B, behind the current layout until it's settled; then wording.</li>
        <li>Browse, with the shelf recipes in one tested module, linking to Best Of and Explore.</li>
      </ol>
      <p class="note">Each with its spec, the roadmap and the docs in the same PR, per CLAUDE.md. The planning comes after you choose.</p>
    </section>
  </article>
</Container>

<style>
  .doc { display: flex; flex-direction: column; gap: var(--space-xl); padding-bottom: var(--space-xl); max-width: 64rem; }
  .kicker { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--primary); }
  h1 { font-size: var(--text-display); font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; margin: 0.3rem 0 0; }
  .lede { font-size: 1.1rem; color: var(--muted-foreground); margin: 0.75rem 0 0; line-height: 1.5; max-width: 52rem; }
  h2 { margin: 0 0 var(--space-md); font-size: 1.5rem; font-weight: 740; letter-spacing: -0.02em; padding-top: var(--space-md); border-top: 1px solid var(--border); }
  h3 { margin: 0 0 0.4rem; font-size: 1.05rem; font-weight: 700; }
  h3.sub { margin-top: var(--space-lg); }
  p, li { line-height: 1.55; }
  p { margin: 0 0 0.6rem; max-width: 52rem; }
  ul, ol { margin: 0; padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.35rem; }
  a { color: var(--primary); text-decoration: none; font-weight: 600; }
  a:hover { text-decoration: underline; }
  code { font-size: 0.88em; padding: 0.05em 0.3em; border-radius: 4px; background: var(--muted); }
  .recs { list-style: none; padding: 0; gap: var(--space-md); }
  .recs li { padding: var(--space-md); border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: var(--space-lg); }
  .good, .bad { margin: var(--space-md) 0 0.3rem; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
  .good { color: var(--color-positive); }
  .bad { color: var(--color-negative); }
  .dirs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: var(--space-md); margin: var(--space-md) 0; }
  .dir { padding: var(--space-md); border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
  .dir p { font-size: 0.92rem; }
  .dir.rec { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
  .tag { margin-left: 0.3rem; font-size: 0.65rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--primary); vertical-align: middle; }
  .pro::before { content: '+ '; color: var(--color-positive); font-weight: 700; }
  .con::before { content: '− '; color: var(--color-negative); font-weight: 700; }
  .note { font-size: 0.88rem; color: var(--muted-foreground); }
  .lang { width: 100%; border-collapse: collapse; font-size: 0.9rem; margin-bottom: var(--space-md); }
  .lang th, .lang td { text-align: left; padding: 0.45rem 0.6rem; border-bottom: 1px solid var(--border); vertical-align: top; }
  .lang th { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted-foreground); font-weight: 650; }
  .lang td:first-child { font-weight: 600; }
</style>
