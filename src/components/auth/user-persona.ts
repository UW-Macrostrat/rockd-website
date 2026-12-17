import {
  AnchorButton,
  Button,
  Divider,
  Icon,
  PopoverNext,
} from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import classNames from "classnames";
import { useJoinRequestsVersion, useMyMemberships } from "~/organizations";
import { isDevelopmentEnvironment } from "~/settings";
import { exploreNavItems, type NavLinkItem } from "../footer";
import {
  clearRockdAuth,
  type RockdLoginPayload,
  useStoredRockdAuth,
} from "./rockd-auth";
import styles from "./user-persona.module.sass";

const h = hyper.styled(styles);

export interface UserPersonaProps {
  /** Icon only; the name shows on hover and in the panel. For a crowded
   * toolbar, like the map pages' sidebar header. */
  compact?: boolean;
  /** What Log out does beyond clearing the login (and reloading the page) —
   * a page's own logout, which may clear more */
  onLogout?: () => void;
  className?: string;
}

/**
 * The standard sign-in indicator, as Macrostrat's `UserPersona`: signed in it
 * shows the user's name, signed out it reads "Sign in". Clicking opens a panel
 * with the user's name and email, links around the site (Explore, Trips, the
 * checkin feed, Organizations), and their checkins and Log out — or, signed
 * out, Sign in and the same links.
 */
export function UserPersona({
  compact = false,
  onLogout,
  className,
}: UserPersonaProps) {
  const { checked, auth } = useStoredRockdAuth();

  // Join requests waiting on this person, so the count is on screen wherever
  // the header is rather than only on the dashboard. `null` outside the
  // development deployment, and signed out, so the hook fetches nothing —
  // and it is called before the early returns below, as hooks must be.
  let token: string | null = null;
  if (isDevelopmentEnvironment()) {
    token = auth?.token ?? auth?.person?.token ?? null;
  }
  // Refetched whenever a request is approved or denied anywhere in the app,
  // so the badge clears without a reload.
  const version = useJoinRequestsVersion();
  const { requests } = useMyMemberships(token, version);
  const pendingCount = requests.length;

  // Accounts are served on the development deployment only for now: sign-in
  // and most of the pages this menu leads to are behind the production guard
  if (!isDevelopmentEnvironment()) return null;

  let icon: "user" | "blocked-person" = "blocked-person";
  let text: string | null = "Sign in";
  let title = "Not signed in";
  if (auth != null) {
    icon = "user";
    text = accountName(auth);
    title = `Signed in as ${text}`;
  }
  if (pendingCount > 0) {
    title += ` — ${requestLabel(pendingCount)} to review`;
  }
  if (compact) text = null;

  // Until the login is read, hold the space without claiming either state
  if (!checked) {
    return h(Button, {
      className: classNames("user-persona", className),
      minimal: true,
      icon: "user",
      disabled: true,
    });
  }

  // `PopoverNext` (floating-ui), as Macrostrat's persona uses; the older
  // `Popover` lands at the page's corner here
  return h(
    PopoverNext,
    {
      content: h(UserPanel, { auth, onLogout, pendingCount }),
      placement: "bottom-end",
      minimal: true,
    },
    h(
      Button,
      {
        className: classNames("user-persona", className, {
          "has-requests": pendingCount > 0,
        }),
        icon,
        minimal: true,
        text,
        title,
        "aria-label": title,
      },
      h(RequestBadge, { count: pendingCount })
    )
  );
}

/** Join requests are waiting on you. Nothing at all when there are none, so
 * the button is unchanged for everyone with no organization to administer.
 *
 * A bell and the count, the same in both places: on the account button, where
 * it has to be noticed from any page, and beside your name in the panel. */
function RequestBadge({ count }: { count: number }) {
  if (count === 0) return null;

  let label = String(count);
  if (count > 99) label = "99+";

  return h(
    "span.request-badge",
    { "aria-label": `${requestLabel(count)} to review` },
    [
      h(Icon, {
        key: "bell",
        icon: "notifications",
        size: 10,
        "aria-hidden": true,
      }),
      h("span.request-count", { key: "count" }, label),
    ]
  );
}

function requestLabel(count: number): string {
  if (count === 1) return "1 join request";
  return `${count} join requests`;
}

function UserPanel({
  auth,
  onLogout,
  pendingCount,
}: {
  auth: RockdLoginPayload | null;
  onLogout?: () => void;
  pendingCount: number;
}) {
  if (auth == null) return h(SignedOutPanel);
  return h(SignedInPanel, { auth, onLogout, pendingCount });
}

// Where the panel leads, whether or not anyone's signed in: the footer's
// Explore and Trips (with its icons), the checkin feed and organizations
const siteLinks: NavLinkItem[] = [
  ...exploreNavItems.filter(
    (item) => item.href === "/explore" || item.href === "/trips"
  ),
  { href: "/dev/feed", text: "Feed", icon: "feed" },
  { href: "/orgs", text: "Organizations", icon: "people" },
];

function SiteLinks() {
  return h(
    "div.user-panel-actions",
    siteLinks.map(({ href, text, icon }) =>
      h(AnchorButton, { key: href, minimal: true, icon, href }, text)
    )
  );
}

function SignedOutPanel() {
  return h("div.user-panel", [
    h("div.user-panel-header", [
      h(Icon, { icon: "blocked-person", size: 20 }),
      h("div.user-panel-identity", [h("div.user-panel-name", "Not signed in")]),
    ]),
    h(
      AnchorButton,
      { href: "/login", icon: "log-in", intent: "primary" },
      "Sign in"
    ),
    h(Divider),
    h(SiteLinks),
  ]);
}

function SignedInPanel({
  auth,
  onLogout,
  pendingCount,
}: {
  auth: RockdLoginPayload;
  onLogout?: () => void;
  pendingCount: number;
}) {
  function logOut() {
    clearRockdAuth();
    if (onLogout != null) {
      onLogout();
      return;
    }
    window.location.reload();
  }

  // Your name at the top of the panel is the way to /dashboard, which is also
  // where join requests waiting on you show up. It reads as one of the
  // panel's options rather than as a link — same hover, no underline — since
  // everything else in here is a button too.
  return h("div.user-panel", [
    h(
      "a.user-panel-header.user-panel-profile",
      { href: "/dashboard", title: "Your dashboard" },
      [
        h(Icon, { icon: "user", size: 20 }),
        h("div.user-panel-identity", [
          h("div.user-panel-name", [
            accountName(auth),
            h(RequestBadge, { count: pendingCount }),
          ]),
        ]),
        h(Icon, {
          className: "user-panel-chevron",
          icon: "chevron-right",
          size: 14,
          "aria-hidden": true,
        }),
      ]
    ),
    h(Divider),
    h(SiteLinks),
    h(Divider),
    h("div.user-panel-actions", [
      h(
        AnchorButton,
        { minimal: true, icon: "map-marker", href: "/explore/mine" },
        "My checkins"
      ),
      // The checkin editor is served on the development deployment only
      h.if(isDevelopmentEnvironment())(
        AnchorButton,
        { minimal: true, icon: "edit", href: "/dev/create-edit-checkin" },
        "Create/edit checkins"
      ),
      h(
        AnchorButton,
        { minimal: true, icon: "link", href: "/dev/strabospot" },
        "Integrations"
      ),
      h(
        Button,
        { minimal: true, icon: "log-out", intent: "danger", onClick: logOut },
        "Log out"
      ),
    ]),
  ]);
}

/** The signed-in person's name, or the fallback when the login has none. */
export function accountName(
  auth: RockdLoginPayload,
  fallback = "Signed in"
): string {
  const { first_name, last_name } = auth.person ?? {};
  const name = [first_name, last_name].filter(Boolean).join(" ").trim();
  if (name !== "") return name;
  return fallback;
}
