/**
 * A checkin summary card with no map attached. The map pages' sidebar card,
 * which flies the map to the checkin instead, is `./map-checkin-card`. Its
 * pieces (byline, rating, photo box, footer) are `./checkin-card-parts`.
 *
 * The published `RockdWebsiteCheckinList` in `@macrostrat/data-components` is
 * the same content, but built around a map: it calls `map.flyTo` on click and
 * appends marker elements to the map on hover, so it can't render in a
 * list-only view. This is the map-free shape, kept local while it settles —
 * it's the candidate to promote back into the library (converging with that
 * component and `CheckinListing`, which already carries a TODO to dedupe).
 */
import {
  createDataCard,
  type ItemComponentProps,
} from "@macrostrat/data-sheet";
import { getImageUrl, getProfilePicUrl } from "~/components";
import hyper from "@macrostrat/hyper";
import type { ReactNode } from "react";
import { checkinPath } from "~/checkin-links";
import styles from "./checkin-card.module.sass";
import type { Checkin } from "./checkin-provider";
import {
  organizationBadge,
  PhotoHover,
  Rating,
  ReservedImage,
  Stat,
  StrabospotSyncMark,
} from "./checkin-card-parts";

export * from "./checkin-card-parts";

const h = hyper.styled(styles);

/** The card as a link to the checkin's own page (the `/dev/feed` lists). */
function CheckinCardContent({ data }: ItemComponentProps<Checkin>) {
  return h(CheckinCardBody, { data });
}

export interface CheckinCardBodyProps {
  data: Checkin;
  /** What a click on the card does. Without it the card is a link to the
   * checkin's page; with it, a button (so it can hold links of its own) */
  onActivate?: () => void;
  /** Summary options, e.g. a page's own status in place of the StraboSpot
   * link */
  summary?: CheckinSummaryOptions;
  className?: string;
  /** After the summary, e.g. a prompt or a selection outline */
  children?: ReactNode;
}

/** The feed card's content, for a page's own card that changes what a click
 * does or adds to it (StraboSpot's selection and sync status). Details and
 * Edit live on the checkin's page, which the card opens. */
export function CheckinCardBody({
  data,
  onActivate,
  summary = {},
  className,
  children,
}: CheckinCardBodyProps) {
  let content = h(
    "a.checkin-card-link",
    { href: checkinPath(data) },
    checkinSummary(data, null, summary)
  );
  if (onActivate != null) {
    content = h(
      "div.checkin-card-link.clickable",
      {
        role: "button",
        tabIndex: 0,
        onClick: onActivate,
        onKeyDown: (e: { key: string }) => {
          if (e.key === "Enter") onActivate();
        },
      },
      checkinSummary(data, null, summary)
    );
  }

  return h("div.checkin-card-content", { className }, [content, children]);
}

export const CheckinCard = createDataCard<Checkin>(CheckinCardContent, {
  className: styles["checkin-card"],
});

/** Wraps a page's own card content (see `CheckinCardBody`) the way the feed
 * card is wrapped. */
export function createCheckinCard(
  content: (props: ItemComponentProps<Checkin>) => ReactNode
) {
  return createDataCard<Checkin>(content as any, {
    className: styles["checkin-card"],
  });
}

/** A checkin's summary as a post: who and where at the top, with its rating,
 * organization and StraboSpot mark at the header's end; the photo; the note as
 * its caption; then its counts. Coordinates, observations, StraboSpot links
 * and the rest are on the checkin's own page. Shared by the link card here,
 * the map pages' card (`./map-checkin-card`) and the organization page's
 * preview. A `badge` sits at the header's very end. */
export interface CheckinSummaryOptions {
  /** Turns the photo into a link to the checkin's own page, revealing a
   * "Details" overlay on hover. The map pages use it so the photo is the way
   * in, in place of a separate link under the card. */
  photoHref?: string | null;
  /** The photo's hover ("View checkin"); off where a click selects the card
   * instead. On by default. */
  photoHover?: boolean;
  /** A page's own StraboSpot mark (a ✓, or ⚠ when it needs resyncing), in
   * place of the plain ✓ */
  status?: ReactNode;
}

export function checkinSummary(
  data: Checkin,
  badge?: ReactNode,
  options: CheckinSummaryOptions = {}
) {
  const { person_id, first_name, last_name, notes, rating } = data;

  let status = options.status;
  if (status === undefined) {
    status = h(StrabospotSyncMark, { key: "strabospot", data });
  }

  return [
    h("div.post-header", { key: "header" }, [
      h(ReservedImage, {
        className: "profile-pic",
        src: getProfilePicUrl(person_id),
        alt: "",
      }),
      h("div.post-byline", [
        h("span.person-name", `${first_name} ${last_name}`),
        h(PostMeta, { data }),
      ]),
      h("div.post-header-end", [
        // The stars, or ⚠ Unrated
        h(Rating, { key: "rating", value: rating }),
        h.if(data.org_name != null)(
          "span.post-org",
          { key: "org" },
          organizationBadge(data)
        ),
        status,
        badge,
      ]),
    ]),
    h(PostPhoto, {
      key: "photo",
      data,
      href: options.photoHref,
      hover: options.photoHover ?? true,
    }),
    // The note, with the likes and comments at its row's end
    h("div.post-caption", { key: "caption" }, [
      h.if(notes != null && notes !== "")(
        "p.checkin-notes",
        { key: "notes" },
        notes
      ),
      h("div.post-footer", { key: "footer" }, [
        h(Stat, { key: "likes", icon: "thumbs-up", value: data.likes }),
        h(Stat, { key: "comments", icon: "comment", value: data.comments }),
      ]),
    ]),
  ];
}

/** Under the name: where, then when ("Near Baraboo, WI · March 3, 2026") */
function PostMeta({ data }: { data: Checkin }) {
  let text = data.created;
  if (data.near != null && data.near !== "") {
    text = `${data.near} · ${data.created}`;
  }
  return h("span.post-meta", { title: text }, text);
}

/** The photo, edge to edge across the card, saying where it leads on hover.
 * With `href`, a link to the checkin's page in a new tab (the map cards, whose
 * own click moves the map); otherwise the card around it is the link. */
function PostPhoto({
  data,
  href,
  hover = true,
}: {
  data: Checkin;
  href?: string | null;
  hover?: boolean;
}) {
  if (data.photo == null) return null;
  const image = h(ReservedImage, {
    className: "checkin-photo",
    src: getImageUrl(data.person_id, data.photo),
    alt: data.notes ?? "Checkin photo",
  });

  let label = "View checkin";
  let icon = "arrow-right";
  let linkProps = null;
  if (href != null) {
    icon = "share";
    linkProps = {
      // A new tab, so the map keeps its place
      target: "_blank",
      rel: "noreferrer",
      // The card's own click flies the map to the checkin; opening the
      // page should not also move the map under it.
      onClick: (event: { stopPropagation(): void }) => event.stopPropagation(),
    };
  }

  return h(
    PhotoHover,
    { className: "post-photo", href, label, icon, enabled: hover, linkProps },
    image
  );
}
