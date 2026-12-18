/**
 * The checkin cards' pieces — byline, rating, photo box, counts and footer —
 * apart from the cards themselves (`./checkin-card`), so a page can compose
 * them without the cards' `@macrostrat/data-sheet` wrapper (the checkin page,
 * which also renders on the server; the trip cards).
 */
import { type ReactNode, useState } from "react";
import { Icon, Tag } from "@blueprintjs/core";
import { LngLatCoords } from "@macrostrat/data-components";
import { getProfilePicUrl } from "~/components";
import { useRockdAuth } from "~/components/auth/rockd-auth";
import {
  getStrabospotSpotURL,
  useStrabospotLinked,
} from "~/components/auth/strabospot-link";
import hyper from "@macrostrat/hyper";
import styles from "./checkin-card.module.sass";
import type { Checkin } from "./checkin-provider";

const h = hyper.styled(styles);

const MAX_RATING = 5;

/** True for a checkin nobody has rated. The API reports that as either a null
 * or a 0, and `draftFromAPI` folds the null to 0, so both arrive here. */
export function isUnrated(value?: number | null): boolean {
  const rating = Number(value);
  return !Number.isFinite(rating) || rating < 1;
}

/** "⚠ Unrated", the one marker for a checkin with no rating.
 *
 * Shared rather than written per page: it stands in for the stars on a card
 * and sits beside them in the editor, and the two should not drift apart.
 * Checkins arrive unrated from the StraboSpot sync, so this is a real state,
 * not a defensive one. */
export function UnratedWarning({ className }: { className?: string } = {}) {
  return h(
    "span.unrated",
    { className, title: "This checkin has no rating yet" },
    [
      // 14, matching the text beside it; the stars elsewhere are 12, but a
      // lone glyph next to a word reads small at that size.
      h(Icon, { className: "unrated-icon", icon: "warning-sign", size: 14 }),
      h("span.unrated-label", "Unrated"),
    ]
  );
}

/** A checkin's 1–5 star rating, or a nudge to add one.
 *
 * An unrated checkin used to draw five empty stars, which reads as "rated
 * zero" — a judgement the author never made — rather than "nobody has rated
 * this". It says so instead, so the author knows there is something to go and
 * fix in the editor. */
/** Which organization a checkin was shared with, when it was shared with one.
 * Every checkin response carries `org_name` beside `org_id` — the org feed, a
 * person's own checkins and a single checkin alike — so this needs no lookup
 * of its own. Most checkins belong to no organization and get nothing.
 *
 * Lives here rather than with the cards because the checkin page builds its
 * own byline from these pieces, and the badge has to look the same there.
 */
export function organizationBadge(data: {
  org_name?: string | null;
}): ReactNode {
  if (data.org_name == null) return null;
  return h(Tag, { key: "org", minimal: true, icon: "people" }, data.org_name);
}

/** A link to the checkin's spot in StraboSpot, for the checkin's own page:
 * "via Strabospot" for one made there, "View in Strabospot" for one sent from
 * Rockd. Only on your own checkins, and only while this browser is linked to
 * StraboSpot (the login is the one /dev/strabospot makes); otherwise nothing.
 * The cards show a ✓ instead (`StrabospotSyncMark`).
 *
 * Not an anchor, so it can sit inside a card that is a link itself. It opens
 * StraboSpot in a new tab. */
export function StrabospotBadge({
  data,
}: {
  data: Pick<Checkin, "person_id" | "spot_id" | "origin">;
}) {
  if (!useInStrabospot(data)) return null;

  let label = "View in Strabospot";
  let title = "Sent to StraboSpot";
  if (data.origin === "Strabospot") {
    label = "via Strabospot";
    title = "Created in StraboSpot";
  }
  const url = getStrabospotSpotURL(data.spot_id);
  function open(event: { preventDefault(): void; stopPropagation(): void }) {
    event.preventDefault();
    event.stopPropagation();
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return h(
    "span.strabospot-link",
    {
      key: "strabospot",
      role: "link",
      tabIndex: 0,
      title,
      onClick: open,
      onKeyDown: (event) => {
        if (event.key === "Enter") open(event);
      },
    },
    label
  );
}

/** Whether a checkin is your own and in StraboSpot, with this browser linked:
 * the condition for any of its StraboSpot marks or links */
export function useInStrabospot(
  data: Pick<Checkin, "person_id" | "spot_id">
): boolean {
  const linked = useStrabospotLinked();
  const { personId } = useRockdAuth();
  if (!linked || data.spot_id == null) return false;
  return personId != null && data.person_id === personId;
}

/** A card's StraboSpot mark: a green ✓ when it's in StraboSpot (made there or
 * sent from Rockd), or the Unrated ⚠ when it needs resyncing */
export function SyncMark({
  kind,
  title,
}: {
  kind: "synced" | "resync";
  title: string;
}) {
  if (kind === "resync") {
    return h(
      "span.unrated.sync-mark",
      { title },
      h(Icon, { className: "unrated-icon", icon: "warning-sign", size: 14 })
    );
  }
  return h("span.synced-mark.sync-mark", { title }, "✓");
}

/** The ✓ on your own checkins that are in StraboSpot, while linked */
export function StrabospotSyncMark({
  data,
}: {
  data: Pick<Checkin, "person_id" | "spot_id" | "origin">;
}) {
  if (!useInStrabospot(data)) return null;
  let title = "Sent to StraboSpot";
  if (data.origin === "Strabospot") title = "Created in StraboSpot";
  return h(SyncMark, { kind: "synced", title });
}

export function Rating({ value }: { value?: number | null }) {
  const rating = Number(value);
  if (isUnrated(rating)) {
    return h("div.rating", h(UnratedWarning));
  }

  const filled = Math.min(MAX_RATING, Math.round(rating));
  const stars = Array.from({ length: MAX_RATING }, (_, i) => {
    let icon = "star-empty";
    if (i < filled) icon = "star";
    return h(Icon, { key: i, className: "star", icon, size: 12 });
  });
  return h("div.rating", { title: `${filled} of ${MAX_RATING}` }, stars);
}

/**
 * A checkin's `photo` id can point at a file that isn't there. On error the
 * element **keeps its reserved box** rather than collapsing: the masonry
 * measures each card once and freezes its column, so an image that disappears
 * afterwards leaves the layout balanced against a height the card no longer
 * has. An empty placeholder is the honest, stable option — the box was already
 * reserved by `aspect-ratio` before the request resolved either way.
 *
 * (Contrast `BlankImage` elsewhere in the app, which hides on error. That's
 * right in a flow layout, where collapsing is free.)
 */
export function ReservedImage(props: {
  src: string;
  className: string;
  alt: string;
}) {
  const { src, className, alt } = props;
  const [failed, setFailed] = useState(false);

  if (failed) {
    return h("div", { className, role: "presentation" });
  }

  return h("img", {
    src,
    className,
    alt,
    loading: "lazy",
    onError: () => setFailed(true),
  });
}

/** A photo that says where it leads on hover: it zooms in a touch, darkens
 * toward the bottom, and shows a label there ("View checkin"). With `href`, a
 * link of its own; without, it sits inside one (a card that's a link). The
 * hover adds no height, so the masonry's measurement of the card holds. */
export function PhotoHover({
  href,
  label,
  icon = "arrow-right",
  enabled = true,
  className,
  linkProps,
  children,
}: {
  href?: string | null;
  label: string;
  icon?: any;
  /** Off where a click on the photo does something else (selecting it) */
  enabled?: boolean;
  className?: string;
  /** For the link: a target, an onClick */
  linkProps?: Record<string, any>;
  children: ReactNode;
}) {
  let overlay = null;
  if (enabled) {
    overlay = h(
      "span.photo-hover-overlay",
      { key: "overlay", "aria-hidden": true },
      h("span.photo-hover-label", [h(Icon, { icon, size: 13 }), label])
    );
  }
  const content = [
    h("span.photo-hover-media", { key: "media" }, children),
    overlay,
  ];
  if (href == null) {
    return h("div.photo-hover", { className }, content);
  }
  return h(
    "a.photo-hover",
    { className, href, "aria-label": label, ...linkProps },
    content
  );
}

/** A count with its icon, as a card's footer shows likes and comments */
export function Stat({ icon, value }: { icon: any; value: number | string }) {
  return h("div.stat", [
    h(Icon, { icon, size: 12 }),
    h("span.stat-value", String(value ?? 0)),
  ]);
}

/** Who posted something and when: their gravatar, name and date, with
 * anything else for the row (a checkin's rating) at its end. Heads the
 * checkin cards and trip cards. */
export function PersonByline({
  personId,
  name,
  date,
  children,
}: {
  personId: number;
  name: string;
  date: string;
  children?: ReactNode;
}) {
  return h("div.checkin-header", [
    h(ReservedImage, {
      className: "profile-pic",
      src: getProfilePicUrl(personId),
      alt: "",
    }),
    h("div.checkin-byline", [
      h("span.person-name", name),
      h("span.checkin-date", date),
    ]),
    children,
  ]);
}

/** A checkin's place and coordinates, and its like, observation and comment
 * counts: the cards' footer, and the checkin page's. */
export function CheckinFooter({ data }: { data: Checkin }) {
  const { near, likes, comments, observations } = data;

  let observationCount = null;
  if (Array.isArray(observations)) {
    observationCount = h(Stat, { icon: "camera", value: observations.length });
  }

  return h("div.checkin-footer", [
    h("div.checkin-place", [
      h.if(near != null)("span.near", `Near ${near}`),
      h(LngLatCoords, {
        position: { lat: data.lat, lng: data.lng },
        precision: 3,
        zoom: 10,
      }),
    ]),
    h("div.checkin-stats", [
      h(Stat, { icon: "thumbs-up", value: likes }),
      observationCount,
      h(Stat, { icon: "comment", value: comments }),
    ]),
  ]);
}
