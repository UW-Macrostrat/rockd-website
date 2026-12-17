import h from "@macrostrat/hyper";
import { DashboardPage } from "~/components/dashboard";

/** `/dashboard` — your account and settings, your organizations, and the
 * join requests waiting on you. */
export function Page() {
  return h(DashboardPage);
}
