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
import { AnchorButton, Icon, Tag } from "@blueprintjs/core";
import {
  createDataCard,
  type ItemComponentProps,
} from "@macrostrat/data-sheet";
import { getImageUrl } from "~/components";
import { useRockdAuth } from "~/components/auth";
import hyper from "@macrostrat/hyper";
import type { ReactNode } from "react";
import styles from "./checkin-card.module.sass";
import type { Checkin } from "./checkin-provider";
import {
  CheckinFooter,
  organizationBadge,
  PersonByline,
  Rating,
  ReservedImage,
} from "./checkin-card-parts";

export * from "./checkin-card-parts";

const h = hyper.styled(styles);

/** The card as a link to the checkin's own page (the `/dev/feed` lists), with
 * a row beneath it: the map cards' Details link to its page, then Edit when
 * the checkin is the signed-in user's own. */
function CheckinCardContent({ data }: ItemComponentProps<Checkin>) {
  const { personId } = useRockdAuth();
  const own = personId != null && data.person_id === personId;
  return h("div.checkin-card-content", [
    h(
      "a.checkin-card-link",
      { href: `/checkin/${data.checkin_id}` },
      checkinSummary(data)
    ),
    h("div.card-actions", [
      h(
        "a.checkin-details",
        { key: "details", href: `/checkin/${data.checkin_id}` },
        ["Details", h(Icon, { icon: "arrow-right", size: 12 })]
      ),
      h.if(own)(
        AnchorButton,
        {
          key: "edit",
          href: `/dev/create-edit-checkin/${data.checkin_id}`,
          icon: "edit",
          minimal: true,
          small: true,
        },
        "Edit"
      ),
    ]),
  ]);
}

export const CheckinCard = createDataCard<Checkin>(CheckinCardContent, {
  className: styles["checkin-card"],
});

/** A checkin's summary — byline, notes, photo, place and stats — for a card
 * to wrap. Shared by the link card here and the map pages' card
 * (`./map-checkin-card`), which differ only in what a click does. A `badge`
 * sits after the rating. */
export interface CheckinSummaryOptions {
  /** Turns the photo into a link to the checkin's own page, revealing a
   * "Details" overlay on hover. The map pages use it so the photo is the way
   * in, in place of a separate link under the card. */
  photoHref?: string | null;
}

export function checkinSummary(
  data: Checkin,
  badge?: ReactNode,
  options: CheckinSummaryOptions = {}
) {
  const { person_id, first_name, last_name, photo, notes, created, rating } =
    data;

  let image = null;
  if (photo != null) {
    image = h(ReservedImage, {
      className: "checkin-photo",
      src: getImageUrl(person_id, photo),
      alt: notes ?? "Checkin photo",
    });

    if (options.photoHref != null) {
      image = h(
        "a.checkin-photo-link",
        {
          href: options.photoHref,
          // A new tab, as the link it replaces did, so the map keeps its place
          target: "_blank",
          rel: "noreferrer",
          // The card's own click flies the map to the checkin; opening the
          // page should not also move the map under it.
          onClick: (event: { stopPropagation(): void }) =>
            event.stopPropagation(),
          "aria-label": "Checkin details",
        },
        [
          image,
          h("span.photo-details-overlay", { "aria-hidden": true }, [
            h(Icon, { icon: "share", size: 14 }),
            "Details",
          ]),
        ]
      );
    }
  }

  return [
    h(
      PersonByline,
      {
        personId: person_id,
        name: `${first_name} ${last_name}`,
        date: created,
      },
      [h(Rating, { value: rating }), organizationBadge(data), badge]
    ),
    h.if(notes != null && notes !== "")("p.checkin-notes", notes),
    image,
    h(CheckinFooter, { data }),
  ];
}
