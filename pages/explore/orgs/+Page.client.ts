import h from "@macrostrat/hyper";
import { useAtom } from "jotai";
import { MapCheckinFeed } from "~/components/checkin-feed";
import { getStoredRockdToken, useStoredRockdAuth } from "~/components/auth";
import { CheckinMapPage } from "~/components/map-sidebar";
import { OrgScopePicker, orgScopeAtom } from "~/components/organizations";

/**
 * `/explore/orgs` — organization checkins on the map, with the picker for
 * which organization in the sidebar header.
 *
 * The scope lives in `?org_id=`, the same parameter `/dev/feed/orgs` reads,
 * so "Show in map" carries the chosen organization straight across and a
 * link to either lands on the same view.
 */
export function Page() {
  const { checked } = useStoredRockdAuth();
  const [orgId, setOrgId] = useAtom(orgScopeAtom);
  const token = getStoredRockdToken();

  // The token decides which organizations are visible at all, so the feed
  // waits for the stored login to be read rather than fetching as a stranger
  // and refetching a moment later.
  if (!checked) return null;

  // The map's pins are every public checkin, not the organization's: the
  // `/checkin-tile` route filters by `person_id` only, so there is no org
  // dimension to ask it for. The sidebar list below is scoped correctly.
  return h(CheckinMapPage, {
    title: "Organizations",
    tools: h(OrgScopePicker, { value: orgId, onChange: setOrgId, token }),
    list: h(MapCheckinFeed, {
      feed: { feedType: "orgs", orgId, token },
      followMap: true,
    }),
  });
}
