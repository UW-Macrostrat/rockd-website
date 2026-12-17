/**
 * `/dashboard` — the signed-in person's account and settings, and the one
 * place that shows every organization join request waiting on them.
 *
 * Read-only: everything here comes from the login payload the site already
 * holds and from the organization routes. Changing any of it goes through
 * `POST /protected/profile/update`, which this page deliberately does not
 * call yet — that route rewrites all eight account fields at once, so an
 * editable control here has to send the whole set or blank the rest.
 */
import {
  AnchorButton,
  Callout,
  Card,
  Icon,
  NonIdealState,
  Spinner,
  Tag,
} from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import { useState } from "react";
import {
  accountName,
  useStoredRockdAuth,
  type RockdLoginPayload,
} from "~/components/auth";
// Aliased: this file has its own `JoinRequests` section around it, which
// handles the loading and error states.
import { JoinRequests as JoinRequestList } from "~/components/organizations";
import {
  useMyMemberships,
  type OrganizationMembership,
  type PendingRequest,
} from "~/organizations";
import { formatDate } from "~/_utils/date";
import styles from "./dashboard.module.sass";

const h = hyper.styled(styles);

export function DashboardPage() {
  const { checked, auth } = useStoredRockdAuth();
  const token = auth?.token ?? auth?.person?.token ?? null;
  const [refreshKey, setRefreshKey] = useState(0);
  const [requestErrors, setRequestErrors] = useState<RequestErrors>({});
  const { memberships, requests, error, loading } = useMyMemberships(
    token,
    refreshKey
  );

  if (!checked) {
    return h("main.dashboard-main", [
      h("div.dashboard-state", { role: "status" }, [
        h(Spinner),
        h("span", "Checking your sign-in…"),
      ]),
    ]);
  }

  if (auth == null) {
    return h(
      "main.dashboard-main",
      h(NonIdealState, {
        icon: "user",
        title: "Not signed in",
        description: "Sign in to see your account and your organizations.",
        action: h(
          AnchorButton,
          { href: "/login", intent: "primary", icon: "log-in" },
          "Log in"
        ),
      })
    );
  }

  return h("main.dashboard-main", [
    h(AccountSummary, { auth, memberships, loading }),
    h(JoinRequests, {
      requests,
      token,
      loading,
      error,
      onChange: () => setRefreshKey(refreshKey + 1),
      requestErrors,
      onRequestError: (organizationId, message) =>
        setRequestErrors((current) => ({
          ...current,
          [organizationId]: message,
        })),
    }),
    h(Memberships, { memberships, loading }),
    h(Settings, { auth }),
  ]);
}

// ---- Account ----

/** The strongest role this person holds anywhere, which is the nearest thing
 * Rockd has to an account-level one — `people` carries no role column, so a
 * role only exists in relation to an organization. "No organizations" rather
 * than a blank, so the row never reads as missing data. */
function roleType(memberships: OrganizationMembership[]): string {
  if (memberships.some((m) => m.role === "admin")) {
    return "Organization admin";
  }
  if (memberships.some((m) => m.role === "member")) return "Member";
  if (memberships.length > 0) return "Membership requested";
  return "No organizations";
}

function AccountSummary({
  auth,
  memberships,
  loading,
}: {
  auth: RockdLoginPayload;
  memberships: OrganizationMembership[];
  loading: boolean;
}) {
  const person = auth.person ?? ({} as RockdLoginPayload["person"]);

  let visibility = h(Tag, { minimal: true, icon: "lock" }, "Private profile");
  if (person.public) {
    visibility = h(
      Tag,
      { minimal: true, intent: "success", icon: "globe" },
      "Public profile"
    );
  }

  const facts: { label: string; value: string }[] = [];
  if (person.email) facts.push({ label: "Email", value: person.email });
  if (person.affiliation) {
    facts.push({ label: "Affiliation", value: person.affiliation });
  }
  if (person.orc_id) facts.push({ label: "ORCID", value: person.orc_id });
  const joined = formatDate(person.created);
  if (joined !== "") facts.push({ label: "Member since", value: joined });
  if (person.person_id != null) {
    facts.push({ label: "Person ID", value: String(person.person_id) });
  }
  // Last, under the id, and only once the memberships it reads are in —
  // otherwise it would flash "No organizations" on every load.
  let role = "…";
  if (!loading) role = roleType(memberships);
  facts.push({ label: "Role", value: role });

  return h("header.dashboard-header", [
    h("div.dashboard-identity", [
      h(Icon, { icon: "user", size: 28, "aria-hidden": true }),
      h("h1.dashboard-name", accountName(auth, "Your account")),
      visibility,
    ]),
    h(
      "dl.dashboard-facts",
      facts.flatMap(({ label, value }) => [
        h("dt", { key: `${label}-label` }, label),
        h("dd", { key: `${label}-value` }, value),
      ])
    ),
  ]);
}

// ---- Settings ----

/** The account settings the login payload carries. Read-only for now: the
 * one route that changes them, `POST /protected/profile/update`, rewrites
 * every field at once, so making one of these editable means sending the
 * whole account with it. */
function Settings({ auth }: { auth: RockdLoginPayload }) {
  const person = auth.person ?? ({} as RockdLoginPayload["person"]);

  const settings: { label: string; value: string; help: string }[] = [
    {
      label: "Profile visibility",
      value: person.public ? "Public" : "Private",
      help: "Whether other people can see your checkins and your profile.",
    },
    {
      label: "Save photos",
      value: person.save_photos ? "On" : "Off",
      help: "Keep a copy of the photos you attach to a checkin.",
    },
    {
      label: "Autocorrect",
      value: person.autocorrect ? "On" : "Off",
      help: "Correct spelling as you type a checkin's notes.",
    },
    {
      label: "Sign-in method",
      value: signInMethod(person.oauth_type),
      help: "How you sign in to Rockd.",
    },
  ];

  return h("section.dashboard-section", [
    h("h2.section-title", "Settings"),
    h(
      "p.section-note",
      "From your Rockd account. Change these in the Rockd app — the web editor doesn't write them yet."
    ),
    h(
      "ul.settings-list",
      settings.map(({ label, value, help }) =>
        h("li.setting", { key: label }, [
          h("div.setting-text", [
            h("span.setting-label", label),
            h("span.setting-help", help),
          ]),
          h(Tag, { minimal: true, className: "setting-value" }, value),
        ])
      )
    ),
  ]);
}

function signInMethod(oauthType: string | null | undefined): string {
  if (oauthType == null || oauthType === "") return "Email and password";
  return oauthType.charAt(0).toUpperCase() + oauthType.slice(1);
}

// ---- Join requests ----

/** The last failed batch's message, by organization id. */
type RequestErrors = Record<number, string | null>;

interface JoinRequestsProps {
  requests: PendingRequest[];
  token: string | null;
  loading: boolean;
  error: Error | null;
  onChange(): void;
  requestErrors: RequestErrors;
  onRequestError(organizationId: number, message: string | null): void;
}

/** Everyone waiting on this person, across every organization they
 * administer. Absent entirely when there is nothing to act on — a heading
 * reading "0 requests" is noise on an account page. */
function JoinRequests({
  requests,
  token,
  loading,
  error,
  onChange,
  requestErrors,
  onRequestError,
}: JoinRequestsProps) {
  if (loading) {
    return h("section.dashboard-section", [
      h("h2.section-title", "Join requests"),
      h("div.dashboard-state", { role: "status" }, [
        h(Spinner, { size: 20 }),
        h("span", "Checking your organizations…"),
      ]),
    ]);
  }

  if (error != null) {
    return h("section.dashboard-section", [
      h("h2.section-title", "Join requests"),
      h(
        Callout,
        { intent: "warning", role: "alert" },
        "Your organizations couldn't be loaded, so any pending requests aren't shown."
      ),
    ]);
  }

  if (requests.length === 0) return null;

  // One block per organization, each with its own Select requests: a batch is
  // approved against one organization at a time, and grouping is what makes
  // "select all" mean something you would actually want. The rows drop the
  // organization name, since the block's heading already carries it.
  const groups = groupByOrganization(requests);

  return h("section.dashboard-section", [
    h("h2.section-title", [
      "Join requests ",
      h(Tag, { intent: "danger", round: true }, String(requests.length)),
    ]),
    h(
      "p.section-note",
      "People who have asked to join an organization you administer."
    ),
    ...groups.map(({ organization, members }) =>
      h(
        "div.request-group",
        { key: organization.id },
        h(JoinRequestList, {
          items: members.map((member) => ({
            member,
            organizationId: organization.id,
          })),
          token,
          onChange,
          error: requestErrors[organization.id] ?? null,
          onError: (message) => onRequestError(organization.id, message),
          title: h("h3.request-group-title", organization.name),
        })
      )
    ),
  ]);
}

interface RequestGroup {
  organization: PendingRequest["organization"];
  members: PendingRequest["member"][];
}

/** Pending requests gathered by organization, each organization keeping the
 * position of its first request so the order is stable between reloads. */
function groupByOrganization(requests: PendingRequest[]): RequestGroup[] {
  const groups = new Map<number, RequestGroup>();
  for (const { organization, member } of requests) {
    let group = groups.get(organization.id);
    if (group == null) {
      group = { organization, members: [] };
      groups.set(organization.id, group);
    }
    group.members.push(member);
  }
  return [...groups.values()];
}

// ---- Organizations ----

function Memberships({
  memberships,
  loading,
}: {
  memberships: OrganizationMembership[];
  loading: boolean;
}) {
  if (loading) return null;

  let body = h(
    "p.muted",
    "You haven't joined an organization yet."
  );
  if (memberships.length > 0) {
    body = h(
      "div.membership-grid",
      memberships.map((organization) =>
        h(MembershipCard, { key: organization.id, organization })
      )
    );
  }

  return h("section.dashboard-section", [
    h("h2.section-title", "Your organizations"),
    body,
    h(
      AnchorButton,
      { href: "/orgs", icon: "search", minimal: true },
      "Browse organizations"
    ),
  ]);
}

function MembershipCard({
  organization,
}: {
  organization: OrganizationMembership;
}) {
  let roleTag = h(Tag, { minimal: true }, organization.role);
  if (organization.role === "admin") {
    roleTag = h(Tag, { intent: "success", minimal: true }, "admin");
  } else if (organization.role === "requested") {
    roleTag = h(Tag, { icon: "time", minimal: true }, "awaiting approval");
  }

  return h(Card, { className: "membership-card" }, [
    h("a.membership-link", { href: `/orgs/${organization.slug}` }, [
      h("span.membership-name", organization.name),
      h("span.membership-slug", `@${organization.slug}`),
    ]),
    roleTag,
  ]);
}
