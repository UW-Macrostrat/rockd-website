import { AnchorButton } from "@blueprintjs/core";
import h from "@macrostrat/hyper";
import { useData } from "vike-react/useData";
import { useRockdAuth, UserPersona } from "~/components/auth";
import { isDevelopmentEnvironment } from "~/settings";

/** The checkin page's header: Edit, for the checkin's owner on the
 * development deployment where the editor is served, then the sign-in
 * indicator the rest of the site carries. */
export default function CheckinPageActions() {
  const { checkin } = useData<{
    checkin?: { checkin_id: number; person_id: number };
  }>();
  const { personId } = useRockdAuth();

  // Edit belongs to whoever made the checkin, and only where the editor is
  // served. `UserPersona` makes the same call about itself, so this condition
  // no longer returns early for the whole header.
  const own =
    checkin != null && personId != null && checkin.person_id === personId;

  let edit = null;
  if (isDevelopmentEnvironment() && own) {
    edit = h(
      AnchorButton,
      {
        key: "edit",
        href: `/dev/create-edit-checkin/${checkin.checkin_id}`,
        icon: "edit",
        minimal: true,
        small: true,
      },
      "Edit"
    );
  }

  return h([edit, h(UserPersona, { key: "persona" })]);
}
