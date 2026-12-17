/**
 * Which organization a checkin feed is showing: every one the visitor can
 * see, or one they belong to.
 *
 * Shared by `/dev/feed/orgs` and `/explore/orgs` so the two offer the same
 * choices. "All" is the route's own default — `/protected/checkins?org_id=all`
 * means every organization visible to the caller, which is the public ones
 * plus the caller's own. The named options are the caller's memberships,
 * since those are the only organizations they can name.
 *
 * Signed out, there is nothing to choose between: the feed is already every
 * public organization, so the picker stays out of the way.
 */
import { HTMLSelect, Spinner } from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import { atom } from "jotai";
import { useEffect, useState } from "react";
import { locationAtom } from "~/_utils/url-atoms";
import { listMyOrganizations, type OrganizationMembership } from "~/organizations";
import styles from "./organizations.module.sass";

const h = hyper.styled(styles);

/** `all`, or one organization's id. */
export type OrgScope = number | "all";

/** The chosen organization, held in `?org_id=` so the view is linkable — an
 * organization's own page links its checkins this way, and the picker writes
 * the same parameter. Shared by the orgs feed and the orgs map so a link from
 * one opens the same scope in the other. */
export const orgScopeAtom = atom(
  (get): OrgScope => {
    const raw = get(locationAtom).searchParams?.get("org_id");
    if (raw == null || !/^\d+$/.test(raw)) return "all";
    return parseInt(raw, 10);
  },
  (get, set, scope: OrgScope) => {
    const loc = get(locationAtom);
    const searchParams = new URLSearchParams(loc.searchParams);
    // "all" is the default, so it stays out of the URL rather than being
    // written as `?org_id=all`.
    if (scope === "all") searchParams.delete("org_id");
    else searchParams.set("org_id", String(scope));
    set(locationAtom, { ...loc, searchParams });
  }
);

/** The organizations this person belongs to, newest-joined last as the route
 * returns them. Errors are swallowed to an empty list: the picker is a
 * convenience, and a feed that still works beats a broken control. */
export function useMyOrganizations(token: string | null) {
  const [organizations, setOrganizations] = useState<OrganizationMembership[]>(
    []
  );
  const [loading, setLoading] = useState(token != null);

  useEffect(() => {
    if (token == null) {
      setOrganizations([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    listMyOrganizations(token, { signal: controller.signal }).then(
      (rows) => {
        if (controller.signal.aborted) return;
        setOrganizations(rows ?? []);
        setLoading(false);
      },
      () => {
        if (controller.signal.aborted) return;
        setOrganizations([]);
        setLoading(false);
      }
    );
    return () => controller.abort();
  }, [token]);

  return { organizations, loading };
}

export interface OrgScopePickerProps {
  value: OrgScope;
  onChange(next: OrgScope): void;
  token: string | null;
  className?: string;
}

export function OrgScopePicker({
  value,
  onChange,
  token,
  className,
}: OrgScopePickerProps) {
  const { organizations, loading } = useMyOrganizations(token);

  if (loading) {
    return h(Spinner, { size: 16, className: "org-picker-spinner" });
  }
  // Nothing to pick between — "All" is the only thing this person can see.
  if (organizations.length === 0) return null;

  return h(HTMLSelect, {
    className: ["org-picker", className].filter(Boolean).join(" "),
    minimal: true,
    value: String(value),
    "aria-label": "Organization",
    onChange: (event) => {
      const next = event.currentTarget.value;
      onChange(next === "all" ? "all" : Number(next));
    },
    options: [
      { value: "all", label: "All organizations" },
      ...organizations.map((org) => ({
        value: String(org.id),
        label: org.name,
      })),
    ],
  });
}
