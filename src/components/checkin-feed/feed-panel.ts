/**
 * A searchable, infinitely scrolling list of checkins: `DataPanel` from
 * `@macrostrat/data-sheet` over the Rockd checkin route, with the search and
 * facet filter at the top. The `/dev/feed` pages and the map pages' sidebars
 * are both this panel, configured with their own feed, card and layout.
 */
import { AnchorButton, Button, Callout } from "@blueprintjs/core";
import {
  DataPanel,
  DataPanelToolbarStyle,
  LoadProgressIndicator,
  SelectionInteractionStyle,
  useLoadControls,
  type ItemComponentProps,
} from "@macrostrat/data-sheet";
import "@macrostrat/data-sheet/dist/data-sheet.css";
// The search's age and lithology chips (`IntervalTag`, `LithologyTag`) and the
// cards' coordinates. Loaded here rather than relied on from the checkin page,
// whose stylesheet otherwise only arrived after visiting one.
import "@macrostrat/data-components/dist/data-components.css";
import classNames from "classnames";
import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  initialViewStateFromURL,
  ViewStateURLSync,
} from "~/_utils/data-view-url-state";
import { CheckinCard } from "./checkin-card";
import {
  type Checkin,
  CheckinRequestError,
  createCheckinProvider,
  type FeedContext,
} from "./checkin-provider";
import {
  createOmniFilterAction,
  omniFilterAction,
} from "./semantic/omni-filter";
import { personFacet, SEMANTIC_FACETS } from "./semantic/facets";
import { columnSpec, tableFilters, urlBindings } from "./view-config";
import h from "./feed-panel.module.sass";

/** Rows per window, by default. One request per window whatever this is (the
 * route takes `?limit=`/`?offset=` directly), so it's purely a question of
 * scrolling feel. */
const PAGE_SIZE = 20;
/** Rows auto-loaded before the footer's "Load more" takes over, whatever the
 * window size. Deliberately few: scrolling forever is how you lose your place,
 * and narrowing the search is the better way to reach something deep. The
 * checkpoint is the point. */
const AUTO_LOAD_ROWS = 60;

/** A `mine` feed is one person's checkins (and the provider keeps it so), so
 * its search has no Person facet to offer. */
const mineSearchAction = createOmniFilterAction({
  facets: SEMANTIC_FACETS.filter((f) => f !== personFacet),
});

export interface CheckinFeedPanelProps {
  feed: FeedContext;
  /** How each checkin renders; the feed's link card by default */
  itemComponent?: ComponentType<ItemComponentProps<Checkin>>;
  /** The panel's scroll body, e.g. a masonry of several columns */
  scrollBody?: any;
  /** The end of the scrolled list; the load state by default */
  contentFooter?: ReactNode;
  /** Keeps the search and sort in the page's query string, so a search is a
   * link. For pages whose URL is the list's own. */
  syncURL?: boolean;
  /** Rows per window: the first load, and each one scrolling to the end of the
   * list asks for. Each window is one request. */
  pageSize?: number;
  /** For the `DataPanel`, e.g. to set its `--data-panel-content-width` */
  className?: string;
  /** A page's own controls at the toolbar's right end, past the search and
   * Sort (the `/dev/feed` tabs) */
  toolbarEnd?: ReactNode;
  /** A page's own source of rows for the feed, in place of the route's
   * window-per-request provider */
  createProvider?: typeof createCheckinProvider;
  /** Anything else that provider depends on (a page's tab); a change reloads
   * the list */
  providerKey?: string;
}

export function CheckinFeedPanel({
  feed,
  itemComponent = CheckinCard,
  scrollBody,
  contentFooter = h(FeedLoadProgress),
  syncURL = false,
  pageSize = PAGE_SIZE,
  className,
  toolbarEnd,
  createProvider = createCheckinProvider,
  providerKey = "",
}: CheckinFeedPanelProps) {
  const { feedType, center, personId, token, bounds, orgId } = feed;
  const [error, setError] = useState<Error | null>(null);
  const provider = useMemo(
    () =>
      createProvider(
        {
          feedType,
          center,
          personId,
          token,
          bounds,
          orgId,
        },
        setError
      ),
    [
      feedType,
      center?.lng,
      center?.lat,
      personId,
      token,
      boundsKey(bounds),
      orgId,
      createProvider,
      providerKey,
    ]
  );

  // The panel resets on a view-state change or a `refreshToken` change, not on
  // a provider swap — so the provider's own inputs have to be announced here.
  const refreshToken = `${feedType}:${center?.lng ?? ""},${center?.lat ?? ""}:${
    personId ?? ""
  }:${boundsKey(bounds)}:${orgId ?? ""}:${providerKey}`;

  // A linked view (`?q=…&sort=…`) is applied when the store is created, so the
  // first request is the right one rather than an unfiltered one immediately
  // superseded. `ViewStateURLSync` keeps the two in step from there.
  let initialView = {};
  if (syncURL) {
    initialView = initialViewStateFromURL(urlBindings);
  }

  let searchAction = omniFilterAction;
  if (feedType === "mine") {
    searchAction = mineSearchAction;
  }

  // A new feed deserves a fresh attempt; otherwise the last failure would sit
  // above a list that has since loaded.
  useEffect(() => setError(null), [refreshToken]);

  // Shown rather than silently ending the feed: `fetchData` reports a refused
  // window instead of rejecting, so without this a failure is indistinguishable
  // from having run out of checkins.
  let errorCallout = null;
  if (error != null) {
    let message = "Checkins couldn't be loaded.";
    let action = null;
    if (error instanceof CheckinRequestError && error.status === 401) {
      message = "Your session has expired.";
      action = h(
        AnchorButton,
        { href: "/login", small: true, minimal: true },
        "Sign in"
      );
    }
    errorCallout = h(
      Callout,
      { intent: "warning", icon: "error", role: "alert" },
      [h("span", message), action]
    );
  }

  return h("div.checkin-feed-panel", [
    errorCallout,
    h(DataPanel, {
      provider,
      refreshToken,
      itemComponent,
      scrollBody,
      // The entire filter surface: search, facets and the applied tags in one
      // control. Passed as an action so it sits left of Sort; `filters: []`
      // keeps the built-in Filter menu out of the way.
      actions: [searchAction],
      // The cards renderer enables selection by default, which added a
      // selectable affordance with no action behind it.
      enableSelection: SelectionInteractionStyle.NEVER,
      columnSpec,
      filters: tableFilters,
      ...initialView,
      pageSize,
      autoLoadPages: Math.max(1, Math.round(AUTO_LOAD_ROWS / pageSize)),
      // On the panel itself, since it sets its own `--data-panel-*` defaults
      className: classNames("feed-data-panel", className),
      // The counter is folded into the inline footer.
      statusBar: false,
      toolbarStyle: DataPanelToolbarStyle.FLOATING,
      contentFooter,
      // Typing shouldn't fire a request per keystroke; the input stays
      // instant, only the fetch waits for the view to settle.
      filterDebounce: 300,
      itemLabel: "checkin",
      name: "Checkins",
      // The toolbar puts its `toolbar` content ahead of a flexible spacer; the
      // wrapper's `order` moves it past the spacer, to the row's right end
      toolbar: h.if(toolbarEnd != null)("div.toolbar-end", toolbarEnd),
      children: h.if(syncURL)(ViewStateURLSync, { bindings: urlBindings }),
    }),
  ]);
}

/** The end-of-list load state: progress, then "Load more" once the
 * auto-loaded windows run out. */
export function FeedLoadProgress({ className }: { className?: string }) {
  const controls = useLoadControls();

  let more = null;
  if (controls.paused) {
    more = h(
      Button,
      { minimal: true, intent: "primary", onClick: controls.loadMore },
      "Load more"
    );
  }

  return h("div.load-progress", { className: classNames(className) }, [
    h(LoadProgressIndicator),
    more,
  ]);
}

function boundsKey(bounds: FeedContext["bounds"]): string {
  if (bounds == null) return "";
  return [bounds.minLat, bounds.maxLat, bounds.minLng, bounds.maxLng]
    .map((d) => d.toFixed(2))
    .join(",");
}
