/**
 * The checkin card for a map page's sidebar: the same summary as the feed's
 * `CheckinCard`, but a click flies the map to the checkin (as the map pages'
 * lists always have), with the checkin's own page behind a "Details" link.
 * Needs the map context `MapAreaContainer` provides.
 */
import { Icon } from "@blueprintjs/core";
import { createDataCard, type ItemComponentProps } from "@macrostrat/data-sheet";
import { useMapRef } from "@macrostrat/mapbox-react";
import hyper from "@macrostrat/hyper";
import type { ReactNode } from "react";
import { checkinPath } from "~/checkin-links";
import styles from "./checkin-card.module.sass";
import { checkinSummary } from "./checkin-card";
import type { Checkin } from "./checkin-provider";

const h = hyper.styled(styles);

export interface MapCheckinCardBodyProps {
  data: Checkin;
  /** What a click does; flies the map to the checkin by default */
  onActivate?: () => void;
  className?: string;
  /** Shown after the rating, e.g. a status badge */
  badge?: ReactNode;
  /** Laid over the card, e.g. a selection outline */
  children?: ReactNode;
  /** The photo becomes the way to the checkin's page — hovering it reveals a
   * "Details" overlay — in place of the small link under the card. The
   * /explore pages use this; StraboSpot keeps the link, since its cards are
   * for picking checkins rather than reading them. A checkin with no photo
   * has nothing to hover, so it keeps the link either way. */
  detailsOnPhoto?: boolean;
}

/** The map card's content, for a page's own card that changes what a click
 * does or adds overlays (StraboSpot's selection and "sent" badge). */
export function MapCheckinCardBody({
  data,
  onActivate,
  className,
  badge,
  children,
  detailsOnPhoto = false,
}: MapCheckinCardBodyProps) {
  const mapRef = useMapRef();

  function showOnMap() {
    mapRef.current?.flyTo({ center: [data.lng, data.lat], zoom: 12 });
  }
  const activate = onActivate ?? showOnMap;

  // The photo carries the link where the page asked for it and there is a
  // photo to carry it; otherwise the link under the card stays.
  const onPhoto = detailsOnPhoto && data.photo != null;
  let photoHref: string | null = null;
  if (onPhoto) photoHref = checkinPath(data);
  const detailsLink = !onPhoto;

  return h(
    "div.checkin-card-content.map-checkin",
    {
      className,
      role: "button",
      tabIndex: 0,
      onClick: activate,
      onKeyDown: (e) => {
        if (e.key === "Enter") activate();
      },
    },
    [
      checkinSummary(data, badge, { photoHref }),
      // Dropped when the photo already leads there, so the card is not
      // offering the same thing twice.
      h.if(detailsLink)(
        "a.checkin-details",
        {
          href: checkinPath(data),
          // A new tab, so the map keeps its place
          target: "_blank",
          onClick: (e) => e.stopPropagation(),
        },
        ["Details", h(Icon, { icon: "arrow-right", size: 12 })]
      ),
      children,
    ]
  );
}

function MapCheckinCardContent({ data }: ItemComponentProps<Checkin>) {
  // The /explore pages' card: the photo is the way to the checkin's page.
  return h(MapCheckinCardBody, { data, detailsOnPhoto: true });
}

export const MapCheckinCard = createDataCard<Checkin>(MapCheckinCardContent, {
  className: styles["checkin-card"],
});

/** Wraps a page's own card content the way the map card is wrapped. */
export function createMapCheckinCard(
  content: (props: ItemComponentProps<Checkin>) => ReactNode
) {
  return createDataCard<Checkin>(content as any, {
    className: styles["checkin-card"],
  });
}
