import h from "@macrostrat/hyper";
import { usePageContext } from "vike-react/usePageContext";
import { OrganizationPage } from "~/components/organizations";

/** `/orgs/:id` — one organization, opened from a card in the directory.
 * Cards link by slug (`/orgs/macrostrat`); a numeric id still resolves, so
 * older links keep working. Passed through as written. */
export function Page() {
  const { routeParams } = usePageContext();
  return h(OrganizationPage, { id: routeParams.id });
}
