# Changelog

## Unreleased

- Checkin links and pages use the checkin's short id (`/checkin/7k3m9x2p`);
  integer and UUID paths redirect to it, and integers still work against an
  API that returns no short id.
- **`/docs`**: a docs index linking the guides and policies. Terms and
  Privacy moved to `/docs/terms` and `/docs/privacy` (the old URLs redirect),
  and the footer's About column gains a Docs link.
- **Organizations guide** (`/docs/organizations`, development only, like the
  organizations pages): finding, joining, sharing checkins, creating, reviewing
  join requests, editing, admin approval, removing members, leaving and
  deleting, with screenshots and short animations of each step.
- **StraboSpot guide at `/docs/strabospot`** (development deployment, listed
  under Guides on `/docs`): linking an account, the page's tabs, sending,
  what the ✓ and ⚠ marks mean, the checkin page's StraboSpot links, editing
  and resyncing (one checkin or all), rating checkins that arrive unrated
  from StraboSpot, photos that didn't sync, unlinking and an FAQ, with
  screenshots and animations of fictional data.
- **`/dev/strabospot` is a feed page, not a map.** Your checkins are cards in
  the `/dev/feed` grid, with search, sort and three tabs (`?status=` in the
  URL): All, Not synced, and Resync, which lists checkins edited since their
  last sync or with photos that didn't make it, with a Resync all row over its
  cards that sends every one of them again. Once linked, Select checkins /
  Send to Strabospot and, set apart, the StraboSpot logo and Linked button sit
  in a row over the list, right-aligned with the cards. While selecting, Not
  synced and Resync have a Select all checkbox for everything the tab lists. Clicking a card
  opens it; while selecting, it selects it. The tabs filter in the page from
  each checkin's `spot_id` and `origin`: one read of your checkins per search,
  shared by all tabs and fetched only as far as the cards shown need (50, then
  100, then 200 per request). Until StraboSpot is linked, only Not synced
  lists checkins; the other tabs ask you to link first.
- **Checkin cards are laid out as posts**: avatar, name, and place · date at
  the top, with the stars (or ⚠ Unrated), the organization and, while linked
  to StraboSpot, a green ✓ on your checkins that are in StraboSpot (⚠ on the
  StraboSpot page when one needs resyncing) at the header's right. Then the
  photo edge to edge, then the note as a three-line caption with the
  like/comment counts at the end of its row. Coordinates, observation counts, Details and Edit are on the
  checkin's own page, which the card opens. Hovering a card's photo zooms it
  slightly, darkens its bottom edge and shows a "View checkin" pill (on
  `/explore` the photo opens the checkin in a new tab); the checkin page's
  photo does the same with "View photo".
- The checkin feeds (`/dev/feed`, `/dev/strabospot`) fit narrow windows: no
  sideways scroll, a long place or date is cut short with "…", and on a phone
  the tabs and "Show in map" move under the search and Sort.
- **StraboSpot links on the checkin page**, at the title row's right with the
  organization: "via Strabospot" for a checkin made in StraboSpot, "View in
  Strabospot" for one sent from Rockd (`StraboFieldDatasetDetail/?spot_id=`,
  which StraboSpot is still adding). Only on your own checkins, and only while
  this browser is linked to StraboSpot; unlinking hides them at once.
  When the checkin needs resyncing (its card's ⚠), a Resync button beside
  the link sends it again and shows "✓ Resynced".
- Organizations have an **Admin approval** switch, under a new Membership
  section in the edit dialog and on `/orgs/new`. It is on by default; turned
  off, asking to join makes you a member at once, and turning it off also
  approves everyone already waiting. A private organization says so in the
  switch's note, since joining it reveals its members and checkins.
  The button on an organization's page reads **Request to join** while
  approval is on, and **Join** when it is off.
- **Fixed: a failed bulk accept or reject of join requests showed no error.**
- On the `/explore` pages, a checkin card's **photo is the way into the
  checkin**: hovering washes it light grey and shows an open-in-new-tab
  "Details", replacing the small link under the card. Cards with no photo keep
  the link, and the other feeds and the StraboSpot page are unchanged.
- The checkin page shows its organization under the title rather than in the
  card beside the rating, carries the account menu like the rest of the site,
  and no longer has a back button.
- A checkin shared with an organization carries that organization's tag on
  **every** card, not just the organizations feed: `/explore/mine`, the
  StraboSpot page, the map sidebars and the checkin's own page. The tag moved
  into the shared checkin summary, so it looks the same in all of them.
- **Fixed: the account badge kept its count after requests were processed.**
  It is fetched in the header, which had no way to learn that a page had just
  approved or denied one, so the number sat stale until the next navigation.
  Processing a request now signals the header, from either page.
- The account button carries a **bell when join requests are waiting on you**,
  so an admin sees them from any page rather than only on the dashboard; the
  panel shows the count beside your name, and the name already leads to the
  dashboard where the requests are. Nothing is drawn when there are none.
- Pending join requests carry a red edge and a faint wash, on both the
  dashboard and the organization page, marking the rows that await a decision.
  Selecting one for a bulk action turns it blue while you choose.
- **Select requests** — the bulk accept/reject flow — is on the dashboard as
  well as an organization's page, where the requests are now grouped by
  organization: each block is the organization's name and its own Select
  requests, over that organization's pending rows. One shared component
  serves both pages.
- The join-request bulk checkbox reads **Select all** when nothing is ticked,
  then "N of M selected" / "All M selected" — it said "0 selected", which
  described the state but not what clicking would do.
- **Fixed: checkin cards' text was link-blue, not grey.** The card link
  already declared `color: var(--text-color)`, but Blueprint's `.bp6-dark a`
  outranks a lone class, so the rule was declared and then lost. Affects every
  feed. "Details →" stays blue, since that one really is a link.
- **`/my-checkins` is now `/explore/mine`**, with the account menu and both
  login redirects pointing at it.
- Organization pages are addressed by **slug** — `/orgs/macrostrat`, not
  `/orgs/1`. The API already resolved either, so old numeric links still work.
  The slug now sits beside the name in the header.
- **Admins can edit an organization** from its page: description, website,
  logo, brand colour and whether it's public. Name and slug are fixed at
  creation — the update route refuses the slug, and links point at both.
  Colour is picked from a small palette that closes on **OK**, rather than the
  browser's own colour panel — the create form uses the same picker.
- An organization's page carries its own name in the header trail and the
  browser tab ("Rockd › Organizations › Macrostrat"), and no longer has a back
  button of its own — the trail is the way back.
- An organization's page uses the full content width, lining up with the
  footer instead of stopping ~250px short of it.
- An organization's page leads with its **members**, then a preview of its
  checkins. Neither is shown for a private organization unless you're in it —
  which is also all the API would return. The roster lists five with a **See
  more** for the rest, and the public/private tag has moved up beside the name
  in place of the slug.
- An organization's page shows a **preview of its checkins** — four cards in
  two columns, in the feed's own format — when the organization is public or
  you're a member or admin. The link to the full feed sits underneath. It's a
  glance, not a second feed: no search, no sort, no infinite scroll. A checkin
  with no photo, or one whose photo can't be loaded, is a short text-only
  card rather than a card-sized empty box.
- Join requests can be **selected in bulk** and accepted or rejected together,
  the way checkins are batched on the StraboSpot page. There's no bulk route,
  so a batch is one call per person, run in sequence; a partial failure says
  which ones didn't take and leaves the rest done.
- The account menu drops the email line, and your name at the top of it reads
  as one of the menu's options rather than as a link: no underline and the
  normal text colour, with the same grey hover the buttons below it have.
- **`/profile` is now `/dashboard`**, in the URL, the page title and the
  account menu. It gains **Person ID** and **Role** rows under *Member since*
  — role being the strongest one held across organizations, since `people`
  carries no role column — the public/private tag moves up beside the name,
  and a read-only **Settings** section shows profile visibility, save photos,
  autocorrect and sign-in method. Those stay read-only because
  `POST /protected/profile/update` rewrites all eight account fields at once.
- An unrated checkin shows a warning-toned **Unrated** instead of five empty
  stars, which read as a score of zero the author never gave. Covers both a
  null and a 0 rating, and applies wherever the rating is shown — the feed
  cards, the checkin page and the photo page. The editor marks its Rating
  field with the same amber ⚠ until one is set, so the card's nudge points at
  a field that says the same thing. Checkins arrive unrated from the
  StraboSpot sync, which is where this comes up.
- **Fixed: opening a picker in the checkin editor no longer throws the page to
  the top.** A Blueprint `Select` focuses its search input before Popper has
  positioned the popover, so for that moment the input sits at the origin of
  `.bp6-portal` — `position: absolute; top: 0` — and the browser scrolls up to
  reveal it. The scroll position is now restored within the same scroll event,
  so nothing is painted at the wrong offset.
- **Fixed: an observation's colour format no longer blanks the checkin editor.**
  The API reports `interval.color` and `liths[].color` either as a hex triplet
  or as a bare `127, 160, 86, 0.5` tuple, and the tag components throw on the
  second inside `getLuminanceAdjustedColorScheme` — which, with no error
  boundary, took the whole page down rather than one tag. Roughly a third of
  observations carry the older format. Both are now normalised on the way in
  (`~/_utils/colors`), which the checkin page's own local conversion has moved
  to as well.
- **Fixed: a failed checkin feed no longer loops.** `fetchData` reported a
  refused window by rejecting, and the panel answers a rejection by asking for
  the same window again — no backoff, no advancing offset — so any route
  failure became an unbounded request loop. An expired session on
  `/my-checkins` was the ordinary way in: the stored person id still rendered
  the page, every window answered 401, and the browser hammered the API until
  the tab closed. A refused window is now reported and the feed ends, with a
  callout saying so; a 401 says the session expired and offers **Sign in**.
  Aborts still propagate, so cancelling a window on a view change is unchanged.
- **Leaving an organization takes your checkins with you.** Leave now confirms
  first and explains what it does; the checkins themselves stay in your
  account with their original privacy setting and can be shared elsewhere
  later. Withdrawing a pending request is unchanged and still doesn't confirm.
- An organization's roster gives admins a **Remove** control on every member
  but themselves, with the same confirmation — removing someone unshares that
  person's checkins from the organization. **Needs the matching Rockd API
  deploy**; against an older API the removal happens but the checkins stay
  shared.
- In the checkin editor, an observation's stored photo can be removed
  (**Remove**, undoable until saved). Saving sends `"photo": null` for that
  observation, which deletes the photo and keeps the observation's data. A
  checkin's own photo still can only be replaced. **Needs the matching Rockd
  API deploy** — an older API ignores the removal and keeps the photo.
- On the StraboSpot page, a checkin created in StraboSpot (`origin` =
  `Strabospot`) reads "via Strabospot" in place of the green ✓, whether or not
  StraboSpot is linked. **Needs the Rockd API deploy that returns `origin`** —
  until then every card shows the ✓ as before.
- A checkin created in StraboSpot and since edited gets the amber ! and
  **Resync**, like an edited Rockd checkin. Resyncing (or selecting and sending
  it) updates the spot it came from, by its `spot_id` and in its own dataset,
  keeping what Rockd doesn't hold, such as samples. **Fixed:** sending one
  made a second spot, and pointed the checkin at that one.
- On the StraboSpot page, a sent checkin's green ✓ has a **View in Strabospot**
  link beside it, opening the dataset it was sent to in a new tab (the same
  link as the results dialog's "Open my field data").

## 2.5.0 (2026-12-04)

- Outside development, the account menu is hidden, and the footer and
  homepage don't link to Heatmap or Login, since those pages are
  development-only.
- A checkin's observations show their minerals and mineral notes. An
  observation that records only minerals is no longer hidden.
- **An organization has a page** (`/orgs/:id`, by id or slug), opened by
  clicking its card in the directory: its details and summary numbers, its
  roster, a link to its checkins, and a **Join** button. Joining files a
  request — an admin approves it; nobody joins by their own action. Admins see
  pending requests on the roster with Approve and Deny.
- **`/profile`**: a read-only account summary (name, email, affiliation,
  ORCID, profile visibility, member since), the organizations you belong to,
  and every join request waiting on you across the organizations you
  administer, each with Approve and Deny. Linked from the header dropdown.
- The invitation role is gone. An organization membership is now `requested`,
  `member` or `admin`; there is no way to invite someone, only to approve the
  people who ask. **Needs the `org_role` enum migration.**
- The Orgs feed takes `?org_id=` to narrow to one organization, which is how
  an organization's page links to its checkins. Without it the tab still shows
  every organization at once.
- Checkin feeds load one request per window, from `/protected/checkins`'s new
  `?limit=`/`?offset=`, replacing the fan-out of parallel `?page=N` requests
  the route's fixed five-row page used to force. A 47-row scroll at the default
  window of 20 went from 12 requests to 3. **Needs the matching Rockd API
  deploy** — against an API without those parameters the feed stops after the
  first window.
- **Orgs feed** (`/dev/feed/orgs`): a fourth tab beside All, Nearby and Mine,
  showing checkins shared with an organization across every organization at
  once (`?org_id=all`). Works signed out — public organizations' public
  checkins — and widens to everything shared with your own organizations once
  signed in. The Person filter is dropped on this feed, since the API refuses
  `org_id` and `person_id` together.
- Checkin cards carry the organization a checkin was shared with, as a tag
  beside the rating, from the `org_name` the feed response now returns.
- `/orgs` cards show a checkin count and the date of the most recent checkin
  alongside the member count, and the directory can sort by either. An admin
  gets a Delete control on their own organizations, behind a confirmation that
  spells out that the checkins are unassigned rather than deleted.
- `/orgs/new` has a "Checkin visibility" switch, so an organization can be
  created public instead of being created private and then edited.
- `/dev` lists every page in the development section (behind its dev guard),
  each by title with its URL, found from the `+Page` files under `pages/dev`
  so new pages appear on their own. The Development breadcrumb now leads there.
  A second section lists the other pages whose `+guard.ts` is the production
  guard (403 outside development), found the same way: `/heatmap`, `/login`
  and its sub-pages, `/my-checkins` and `/orgs`.
- Removed `/login/strabojwt`, the original StraboSpot account-linking page
  (StraboSpot redirected there with `?j=<jwt>`). StraboSpot no longer uses it;
  linking happens on `/dev/strabospot` through `strabospot.org/rockd_login`.
- **Checkin editing on the web** (`/dev/create-edit-checkin`, signed-in users): the app's
  create/edit flow as pages, so new features can be prototyped here before the
  mobile app.
  - `/dev/create-edit-checkin/new` creates a checkin; `/dev/create-edit-checkin/:id` edits one of your
    own; `/dev/create-edit-checkin` lists edits kept in this browser (the app's "Unsynced"
    feed). Laid out as `/orgs` is: a "Checkins" title, then an introduction
    with Your checkins and New checkin at the row's right end, then the
    Unsaved edits section. Breadcrumbs: Rockd › Development › Edit checkins.
    Both editor pages are the one `CheckinEditor`, with Back at the top left
    (the page before, or `/dev/create-edit-checkin` when opened directly); an existing
    checkin opens prefilled, titled by its id (Rockd › Development › Edit
    checkins › 43766, and in the browser tab). A page's `title` may be a
    function of the page context (`+title.ts`), which the site header calls.
  - The editor (`~/components/checkin-editor`): description, star rating (five
    spaced stars), date observed, private, organization (from your
    memberships), location (the `/checkin/:id` page's map — square, at its
    regional view — typed coordinates or the browser's position, with the
    server's place name) and photo. The checkin's fields are in three titled
    groups — Outcrop (the description, with an example placeholder and a note
    that its first line is the title), Details (rating, observed, visibility
    and organization on a two-column grid) and Location (the map beside
    labelled latitude and longitude, Use my location and the place) — each
    control labelled above it, in the page's font, with aligned figures in the
    date and coordinates. The save column is one box: the status after a
    coloured dot (green saved, amber unsaved changes, grey not yet saved), then
    every action stacked as full-width buttons of one size — Save and, once
    saved, View checkin (in a new tab) and Delete checkin under it. Unsaved
    edits stay as a draft rather than being discarded. Observations are cards with the app's four
    modules — rocks (stratigraphic name, map unit, age, lithologies with
    attributes), fossils (PBDB taxa), minerals, structure (strike/dip,
    trend/plunge with uncertainties, feature) — each collapsible, plus a photo
    and an optional location of its own.
  - Vocabularies come from `@macrostrat/data-components` pickers
    (`LithologyPicker`, `TagPicker`) over `@macrostrat/data-provider`
    (`MacrostratDataProvider`), with minerals and structures loaded from
    Macrostrat's `/defs` routes, stratigraphic names searched on Macrostrat,
    taxa on the Paleobiology Database, and map units from Macrostrat's nearby
    geology at the checkin's location. The age picker lists the ages of the
    map units there first, marked "Nearby", as the app's picker does.
  - A chosen photo's EXIF is read in the browser (`~/checkin-editor/exif`): its
    position and date are offered for the checkin, as the app's EXIF prompt
    does. JPEGs upload as-is; other formats are re-encoded through a canvas.
  - Saving follows the app's two-phase sync (`~/checkin-editor/sync`): one
    `POST /protected/checkin` for the checkin and its observations, then one
    `POST /protected/photos` per new photo with retries; failed photos can be
    retried without re-saving. The draft reloads from the server after a save,
    so ids are the server's. Delete, with confirmation, as in the app.
  - Unsaved edits are kept in `localStorage` per checkin and offered back on
    return. The draft model and its operations are pure functions
    (`~/checkin-editor`), and `syncCheckins` runs over a list, for bulk editing
    to build on.
- Signed in, the `/dev/feed` pages show New checkin in the header, as the
  same blue button `/dev/create-edit-checkin` has (the `/dev/create-edit-checkin` pages' header has
  only the sign-in indicator, as `/orgs` does), every card ends in a Details
  link to its page with Edit to its right on your own, and a checkin page you
  own has Edit in its
  header. New checkin and Unsaved edits are reached from `/dev`, not the
  account panel. A shared `useRockdAuth` hook (`~/components/auth`) reads the
  stored login once for every component.
- `@macrostrat/data-components` 1.10 (the pickers) and
  `@macrostrat/data-provider` 1.4 added.

- The map pages (Explore, My checkins, StraboSpot, a trip and the new Trips
  page) are built from one set of components in `~/components/map-sidebar`:
  - `MapSidebarLayout`, built on `@macrostrat/map-interface`'s
    `MapAreaContainer` slots and `FloatingNavbar` as Macrostrat's map pages
    are: a floating panel with the Rockd icon, the view's title, the page's own
    controls (StraboSpot's link button), Settings, the account button (icon
    only) and a close button, over a scrolling body.
  - `RockdMapPage`: that layout around the map, with the standard Settings
    view (`MapSettingsPanel`: Dark/Light, Satellite and Overlay, as a centered
    column of the same outlined grey button; a toggle is shaded only while
    it's on) and the map style
    (`useRockdMapStyle`: the Mapbox base map, the Macrostrat overlay and the
    page's own layers). Settings are shared across the map pages.
  - Point layers: the Rockd API's clustered checkin tiles, or points clustered
    in the browser (`clusteredPointsStyle`). `MapPointClicks` handles clicks as
    Explore always has: a cluster zooms in, a point gets a blue pin
    (`SelectedPin`) and shows in the sidebar, and a click elsewhere clears it.
  - `CheckinMapPage`: Explore, My checkins and StraboSpot, each just its title,
    list and filter. A checkin picked on the map shows as the map pages'
    checkin card under "Selected checkins".
- A sign-in indicator, `UserPersona` (`~/components/auth`), as Macrostrat's:
  signed in, a button with the user's name, opening a panel with their name
  and email, "My checkins", "Create/edit checkins" (`/dev/create-edit-checkin`,
  on the development deployment only), "Integrations" (`/dev/strabospot`) and
  Log out, every option with one light gray hover; signed out, "Sign in", opening a
  panel that links to `/login`. Either way the panel links to Explore and
  Trips (with the footer's icons), the Feed and Organizations. It's at the top right of the `/dev/feed` and
  `/orgs` pages, and, icon only (`compact`), in every map page's
  sidebar header right of Settings, where its Log out is the page's own. The
  stored login's helpers (`rockd-auth`) moved there from `pages/login`.
- Trips (`~/components/trips`):
  - A trip's page has a "Trips" sidebar with a header card (the trip's name,
    edited date and stop count, description, KMZ download and a Comments view)
    over its stops in trip order, each the map pages' checkin card under its
    stop's name. On the map, each stop is its own blue point, joined in order
    by a dotted line; picking one scrolls the sidebar to its card (outlined).
    Closing the trip returns to `/trips`, at the view it was left in.
  - `/trips` puts every public trip on the map as one clustered point (its
    first stop), from the Rockd API's `/trips?points=true`, and lists the 10
    most recent as cards: the author's gravatar, name and the trip's date (the
    checkin cards' byline), then its name, description, and stop, like and
    comment counts. Picking a trip in either opens its page. The footer links
    to it under Explore.

- Explore's, My checkins' and StraboSpot's sidebar lists are the `/dev/feed`
  checkin list (StraboSpot's keeps its selection mode, "Send to Strabospot",
  sent badges and results dialog around it):
  `CheckinFeedPanel` (`~/components/checkin-feed`, moved from
  `pages/dev/feed` with its provider, cards and search) in one column, scrolling
  infinitely (one API page of 5 at a time, so a reload is a single request and
  more load only as the sidebar is scrolled), with the notes/age/lithology/person
  search at the top. Explore's
  list follows the map's visible area; a card flies the map to its checkin,
  with "Details" opening the checkin page. The search replaces Explore's filter
  button and panel. A notes, age or lithology search covers every checkin, since
  the Rockd API errors when those are combined with a region. Explore's Overlay
  setting toggles the map overlay again (it was wired to the old filter).
  A `mine` feed (My checkins) only ever searches the signed-in user's own
  checkins: its `person_id` outranks any filter, and its search has no Person
  facet. The search's age and lithology chips are styled on every page that
  shows the list; they had relied on the checkin page's stylesheet.
  StraboSpot's sent badge sits after a card's star rating rather than over it
  (`MapCheckinCardBody`'s `badge`).
- `/dev/strabospot` resyncs. Sending a checkin again (same checkin_id and
  spot_id) updates its spot and photos in StraboSpot, so already-sent
  checkins can be selected too, to carry an edit ("N selected (M already
  sent, to update)"). Photos that didn't reach StraboSpot are remembered by
  id per checkin in `localStorage` (`strabospot-photo-failures`, across
  reloads): their card shows an amber ! instead of ✓ and an "N photos didn't
  sync — Resync" row, and the footer offers "Resync them" for all of them.
  Resync uploads only those photos (api-v3 `POST
  /dev/convert/resync-strabo-photos`), not the spot or the photos already
  there; a photo that fails again stays recorded for the next try. Needs
  api-v3's per-photo `imageFailures` in the sync response.
  A checkin edited since it was synced is flagged the same way, with an
  "Edited since last sync — Resync" row that sends the whole checkin again.
  After each sync the page records the checkin's `updated` as Rockd then
  reports it (`localStorage` `strabospot-synced-at`); a later `updated` means
  an edit. Both are the server's times, so the browser's clock doesn't
  matter. Needs the Rockd API's checkins GET to return `updated`.
- The "Checkins sent to StraboSpot" dialog is Blueprint's own dialog, so it
  follows the light and dark theme like the site's other dialogs: the Rockd
  icon in its header, the count and a summary, photo failures and failed
  checkins as warning and danger callouts, and a "Next step" card with
  StraboSpot's logo beside "Open my field data". The logo's URL is shared
  (`STRABOSPOT_LOGO_URL`) with the page's Link to StraboSpot control.
- On `/dev/strabospot`, the Linked button, the cards' ✓ and a selected
  card's outline use the Rockd icon's green (`ROCKD_GREEN`: its sage
  `#93b398`, with the icon's darker outline green `#759a7b` as the border and
  a deep green for the text and tick) instead of a bright green. The Linked /
  Link to StraboSpot button has 4px corners, like the logo beside it.
- `/dev/strabospot` sets up its StraboSpot "Rockd Integration" project and
  "Rockd Checkins" dataset only when linking (a page load just refreshes the
  login, one request to StraboSpot). If they're deleted in StraboSpot,
  unlinking and linking again (or logging out of Rockd and back in, then
  linking) recreates them. A failed link shows why on the page ("Couldn't link
  to StraboSpot", with the API's message) instead of only in the console. The
  one-time `?u=` code is removed from the URL whatever happens, so a reload
  can't retry a spent code, and is sent to StraboSpot once even when React
  runs the page's effect twice in development.

- The checkin page (`/checkin/{id}`) is rebuilt from the site's components,
  under the header "Rockd › Checkin": Back at the top left (the page before,
  or home when opened directly — the editor's button, now the shared
  `BackButton` in `~/components`), then the checkin's title (its notes' first
  line) as the page heading, a long one cut short at a sentence or word with
  a clickable "…" that shows it all (`TruncatedText`); the checkin as its
  card shows it (byline and
  rating, description, photo, place and counts; `checkin-card-parts`) beside
  a "Location" card whose map of where it is matches the photo's size and
  place (`LocationMap`: the map pages' base map, Macrostrat overlay and blue
  pin, scrolling with the page); its observations as a grid
  of cards (photo, then, centered, a small table of strike, dip and dip
  direction with its compass point, Macrostrat tags, notes and location;
  the photo page shows the same details); and its comments. Photos open the
  photo page. It replaces the static map image and full-screen map overlay.

- The photo page (`/photo/{id}`) uses the content layout ("Rockd › Photo"):
  a "← Checkin" link back to its checkin, the checkin's title as the heading
  (cut short if long, as on the checkin page), the photo as large
  as fits, then previous (left), a dot per photo of the checkin — each a link,
  the current one filled, with "3 of 11" — and next (right); the arrow keys
  step through them too. Below, a card of what the photo shows: an
  observation's details as on the checkin page, or, for the checkin's own
  photo, the checkin's byline, notes, place and counts. The photo list no
  longer test-loads every image first.

- Standard page chrome shared with the Macrostrat website. A page's
  `pageStyle` config picks a layout from `~/layouts` (`home`, `content`,
  `fullscreen`). `content` pages get `SitePageHeader` — `PageHeader` from
  `@macrostrat/ui-components` with the Rockd logo and a breadcrumb trail
  ending in the page's `title` (`Rockd › Section › Page`) on one row; a page's
  `headerActions` config adds header controls — and the new Macrostrat-style
  `Footer` (link lists, credits and a hydration-safe `ThemeButton`). Terms,
  Privacy, Metrics, Organizations and the checkin page use the `content`
  layout and the homepage
  the `home` layout, replacing their hand-built headers and footers; the
  Metrics "Show bar charts" switch sits in its header. Upgraded
  `@macrostrat/ui-components` to 5.5.0 and imported its stylesheet.

- The homepage is compressed into a centered column (960px): a header with the
  Rockd icon and "Explore the data", "Trips" and "Login" as links; the field
  photo as a banner behind the wordmark, tagline and app badges beside the
  app's screens; then each section as tall as its content, its text and
  pictures side by side (the Dashboard and progress sections as rounded
  boxes). The full-screen sections and their "Next page" buttons are gone.
- `/login` takes the homepage's layout: the same column, header (`HomeNav`,
  now in `pages/index/home-nav.ts`) and footer, with the login form in the
  banner in place of the app badges. The banner has no photo behind it and
  takes the theme's panel colors, and the app's screens beside the form are
  larger (up to 480px). Its Login button matches the header's
  Login link (icon and bold label), in gray with a thin gray border and roomy
  padding around them, centered under the fields, and a transparent gray
  hover the same in either theme. The email and password fields take the
  theme's colors, and keep them when the browser autofills them. The green
  hero-button styles, no longer used
  anywhere, are gone. `/login/callback` keeps its full-window layout.

- Added development-only organization directory and creation pages (`/orgs`
  and `/orgs/new`), with a typed
  Rockd organization API client, URL-backed directory search and filters,
  accessible organization cards, and validated organization setup fields. The
  brand-color field includes a synchronized picker, and external organization
  URLs are protocol-checked again when rendered with safer link and image
  privacy attributes. The directory has an "Organizations" heading, with
  "New organization" beside its introduction.

- Added a "Continue with Apple" option to `/login`, alongside Google and
  Facebook. Requires the matching API support in UW-Macrostrat/rockd; the
  button routes to `/auth/apple` and returns through the existing
  `/login/callback` handler, so no changes to session storage or the
  post-login redirect.

- Checkin photos and avatars reserve their space before loading (square aspect
  ratio) and keep it as an empty placeholder if the image fails, so the masonry
  balances columns against a height the card actually keeps.

- Facet option lists distinguish a failed vocabulary request from an empty one,
  showing an error with a retry instead of spinning; a failed request is no
  longer re-fired on every remount.

- Wrapped the app in Blueprint's `BlueprintProvider`, so overlays render inside
  an `OverlaysProvider` instead of Blueprint's legacy fallback.

- Added `/dev/feed`, `/dev/feed/nearby` and `/dev/feed/mine` — list-only
  checkin feeds built on `DataPanel` from `@macrostrat/data-sheet`, with
  URL-linkable search and sort state.
- `/dev/feed/nearby` carries a helper map that sets the region's center point
  (`?lat=&lng=`); the API's 100 km radius around it is fixed server-side.
  With a center picked, the map sits at the top of the list's scroll, under
  the pinned search bar, and scrolls away with the cards; before one is
  picked it keeps its own row above the prompt.
- `/dev/feed/mine` reads the Rockd login stored by `/login`.
- Added `~/_utils/url-atoms` and `~/_utils/data-view-url-state` (ported from the
  `web` repo) for query-string-backed view state.
- Added semantic checkin filters — age (interval), lithology and person — as
  `?int_id=`/`?lith_id=`/`?person_id=` id lists (the same names the API uses).
  Age and lithology hold their whole vocabulary, so search is local and each
  offers common options before anything is typed. Values render with `IntervalTag`/`LithologyTag` from
  `@macrostrat/data-components`.
- The feed's whole filter surface is one wide control, left of the sort button:
  a tag field holding the applied notes term and facet values inline, with a
  dropdown that searches every facet at once. Options are grouped by the facet's
  own categories (interval rank, lithology class) under sticky headers, laid out
  as wrapped tags, and drill into a full per-facet list.
- Feed cards use the data-sheet masonry scroll body (responsive, up to three
  columns), so uneven card heights pack without gaps and paging doesn't reflow
  what's on screen. Cards are plain links to the checkin page; selection is off.
- The nearby helper map is the site's `LocationMap` (the checkin page's: the
  standard base map, Macrostrat overlay and blue pin), in a page-level row
  above the search, as wide as the cards' row. A click picks the center, a
  located center is brought into view, and it renders before a center is
  chosen. The feed takes the page's width rather than its content's, so it
  no longer runs off a narrow page.
- `/dev/feed/mine` shows a non-ideal state with a login link when signed out.
- The feed pages use the site header (`Rockd › Development › Feed`) over
  their own scrolling list; the site footer is part of the feed's end-of-scroll
  region, below the load progress and "Load more" checkpoint. The All /
  Nearby / Mine tabs (the site's small outlined buttons, the current feed
  shaded) stand on their own at the right end of the search row
  (the search box still wraps just the search and Sort), in line with the
  cards' right edge (`CheckinFeedPanel`'s `toolbarEnd`).
- Fixed server-rendered pages that import `@macrostrat/data-components`
  (`/checkin/@id`) failing with "Cannot require() ES Module ... in a cycle":
  `ssr.noExternal` now covers transitive `@macrostrat/*` packages, not only
  direct dependencies.
