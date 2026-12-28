/**
 * One organization's page (`/orgs/:id`), reached by clicking a card in the
 * directory. Everything on it comes from `GET /orgs/:id` and that
 * organization's roster — no new endpoints.
 *
 * Membership is a request by default: "Request to join" writes a `requested`
 * row and an admin approves it from their dashboard (or from the roster here).
 * An organization that has turned admin approval off offers "Join" instead,
 * which makes the person a member at once. The button below therefore reflects
 * four states — signed out, no row, requested-and-waiting, and in — rather
 * than being a toggle.
 */
import { checkinPath } from "~/checkin-links";
import {
  Alert,
  AnchorButton,
  Button,
  Callout,
  Card,
  Checkbox,
  Dialog,
  FormGroup,
  Icon,
  InputGroup,
  NonIdealState,
  Spinner,
  Switch,
  TextArea,
  Tag,
} from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import {
  checkinSummary,
  createCheckinProvider,
  type Checkin,
} from "~/components/checkin-feed";
import { ColorPicker } from "./color-picker";
import { membershipNote } from "./organization-form";
import { useEffect, useState, type ReactNode } from "react";
import { useStoredRockdAuth } from "~/components/auth";
import { ContentPage } from "~/layouts";
import {
  leaveOrganization,
  markJoinRequestsChanged,
  errorMessage,
  OrganizationAPIError,
  removeMember,
  requestMembership,
  safeExternalURL,
  safeOrganizationColor,
  setMemberRole,
  updateOrganization,
  useOrganization,
  type OrganizationDetail,
  type OrganizationMember,
  type UpdateOrganizationInput,
} from "~/organizations";
import { formatDate } from "~/_utils/date";
import styles from "./organizations.module.sass";

const h = hyper.styled(styles);

function displayName(member: OrganizationMember): string {
  const name = [member.first_name, member.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  if (name !== "") return name;
  return `Person ${member.person_id}`;
}

export interface OrganizationPageProps {
  /** From the URL. The directory links by slug; a numeric id still works,
   * since every org route resolves `slug = $1 OR id::text = $1`. Anything
   * addressing the *checkin* routes needs the numeric `organization.id` off
   * the fetched record instead — they don't resolve slugs. */
  id: string;
}

export function OrganizationPage({ id }: OrganizationPageProps) {
  const { auth } = useStoredRockdAuth();
  const token = auth?.token ?? auth?.person?.token ?? null;
  const viewerId = auth?.person?.person_id ?? null;
  const [refreshKey, setRefreshKey] = useState(0);
  const { organization, members, error, loading } = useOrganization(
    id,
    token,
    refreshKey
  );

  const reload = () => setRefreshKey(refreshKey + 1);
  const [editing, setEditing] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  // The header trail takes the name from `ContentPage`, but the browser tab
  // takes it from the `title` config — a static "Organization", since only
  // this fetch knows the name. Kept in step here, after the fetch resolves.
  // No cleanup: vike-react sets the title from the next page's config on
  // navigation, and restoring it here would only race that.
  useEffect(() => {
    if (organization == null) return;
    document.title = organization.name;
  }, [organization]);

  if (loading) {
    return h(ContentPage, { title: "Organization" }, [
      h("main.organization-main", [
        h("div.directory-state", { role: "status" }, [
          h(Spinner),
          h("span", "Loading organization…"),
        ]),
      ]),
    ]);
  }

  if (error != null || organization == null) {
    let description = "This organization could not be loaded.";
    if (error instanceof OrganizationAPIError && error.status === 404) {
      description = "There is no organization at this address.";
    } else if (error != null) {
      description = error.message;
    }
    return h(
      ContentPage,
      { title: "Organization" },
      h(
        "main.organization-main",
        h(NonIdealState, {
          icon: "error",
          title: "Organization not found",
          description,
          action: h(
            AnchorButton,
            { href: "/orgs", icon: "arrow-left" },
            "All organizations"
          ),
        })
      )
    );
  }

  // The organization's own name is the page's title, so the header trail
  // reads "Rockd › Organizations › amazing test org" — which is also the
  // crumb back to the directory, so the page needs no back button of its own.
  return h(ContentPage, { title: organization.name }, [
    h("main.organization-main", [
    h(OrganizationHeader, {
      organization,
      canEdit: organization.role === "admin",
      onEdit: () => setEditing(true),
    }),
    h(EditDialog, {
      organization,
      token,
      isOpen: editing,
      onClose: () => setEditing(false),
      onSaved: reload,
    }),
    h(MembershipPanel, { organization, token, onChange: reload }),
    h(OrganizationFacts, { organization }),
    // Who is in it, then what they have been doing. Both are the
    // organization's own business: a private one shows neither to anyone who
    // isn't in it, which is also all the API would return.
    h.if(canSeeInside(organization))(Roster, {
      organization,
      members,
      token,
      viewerId,
      onChange: reload,
      requestError,
      onRequestError: setRequestError,
    }),
    h.if(canSeeInside(organization))(CheckinPreview, { organization, token }),
    ]),
  ]);
}

/** Whether this visitor sees the organization's roster and its checkins.
 *
 * A public organization is readable by anyone; a private one only by the
 * people in it. This is the page agreeing with the API rather than deciding
 * anything: a non-member asking for a private organization's members gets the
 * public profiles only, and its checkins not at all, so rendering the sections
 * would just show two permanently empty panels. */
function canSeeInside(organization: OrganizationDetail): boolean {
  if (organization.public) return true;
  return organization.role === "member" || organization.role === "admin";
}

// ---- Heading ----

function OrganizationHeader({
  organization,
  canEdit,
  onEdit,
}: {
  organization: OrganizationDetail;
  canEdit: boolean;
  onEdit(): void;
}) {
  let accent = null;
  const color = safeOrganizationColor(organization.color);
  if (color != null) {
    accent = h("span.organization-color", {
      style: { backgroundColor: color },
      role: "img",
      "aria-label": `Organization color ${color}`,
    });
  }

  let description = null;
  if (
    organization.description != null &&
    organization.description.trim() !== ""
  ) {
    description = h("p.organization-lede", organization.description);
  }

  // Admins only. The slug isn't editable here because the route won't take it
  // — changing it would break every link already pointing at the org.
  let editButton = null;
  if (canEdit) {
    editButton = h(
      Button,
      { className: "organization-edit", icon: "edit", onClick: onEdit },
      "Edit"
    );
  }

  // Whether the organization is public is the thing worth knowing beside its
  // name; the slug is already in the address bar.
  let visibility = h(Tag, { minimal: true, icon: "lock" }, "Private");
  if (organization.public) {
    visibility = h(
      Tag,
      { minimal: true, intent: "success", icon: "globe" },
      "Public"
    );
  }

  return h("header.organization-header", [
    h("div.organization-title-row", [
      h("h1.organization-title", organization.name),
      visibility,
      accent,
      editButton,
    ]),
    description,
  ]);
}

// ---- Admin editing ----

/** The admin's edit dialog, over `POST /protected/orgs/:id`.
 *
 * Only the fields that route accepts: name, description, website and whether
 * the organization is public. The slug is left out because the route refuses
 * it — it is the org's address, and every link already written points at it.
 *
 * Only what actually changed is sent, so two admins editing different fields
 * don't overwrite each other, and the route's "no editable fields" error is
 * avoided when nothing was touched.
 */
function EditDialog({
  organization,
  token,
  isOpen,
  onClose,
  onSaved,
}: {
  organization: OrganizationDetail;
  token: string | null;
  isOpen: boolean;
  onClose(): void;
  onSaved(): void;
}) {
  const [description, setDescription] = useState(organization.description ?? "");
  const [url, setUrl] = useState(organization.url ?? "");
  const [logoUrl, setLogoUrl] = useState(organization.logo_url ?? "");
  const [color, setColor] = useState(organization.color ?? "");
  const [isPublic, setIsPublic] = useState(organization.public);
  // Absent on a record from before the column existed, which means on.
  const savedApproval = organization.admin_approval !== false;
  const [adminApproval, setAdminApproval] = useState(savedApproval);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reopening after a cancel should show what is saved, not the abandoned
  // edits. Keyed on the record so a reload after saving refreshes it too.
  useEffect(() => {
    if (!isOpen) return;
    setDescription(organization.description ?? "");
    setUrl(organization.url ?? "");
    setLogoUrl(organization.logo_url ?? "");
    setColor(organization.color ?? "");
    setIsPublic(organization.public);
    setAdminApproval(organization.admin_approval !== false);
    setError(null);
  }, [isOpen, organization]);

  // Empty clears the field; anything else has to parse, so a typo is caught
  // here rather than stored and rendered as a broken image or no colour.
  const colorInvalid =
    color.trim() !== "" && safeOrganizationColor(color) == null;
  const urlInvalid = url.trim() !== "" && safeExternalURL(url) == null;
  const logoInvalid =
    logoUrl.trim() !== "" &&
    safeExternalURL(logoUrl, { httpsOnly: true }) == null;
  const invalid = colorInvalid || urlInvalid || logoInvalid;

  function changes(): UpdateOrganizationInput {
    const next: UpdateOrganizationInput = {};
    const nextDescription = description.trim() === "" ? null : description;
    if (nextDescription !== (organization.description ?? null)) {
      next.description = nextDescription;
    }
    const nextUrl = url.trim() === "" ? null : url.trim();
    if (nextUrl !== (organization.url ?? null)) next.url = nextUrl;
    const nextLogo = logoUrl.trim() === "" ? null : logoUrl.trim();
    if (nextLogo !== (organization.logo_url ?? null)) next.logo_url = nextLogo;
    const nextColor = color.trim() === "" ? null : color.trim();
    if (nextColor !== (organization.color ?? null)) next.color = nextColor;
    if (isPublic !== organization.public) next.public = isPublic;
    if (adminApproval !== savedApproval) next.admin_approval = adminApproval;
    return next;
  }

  async function save() {
    if (invalid || token == null) return;
    const next = changes();
    if (Object.keys(next).length === 0) {
      onClose();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateOrganization(organization.id, next, token);
      // Turning approval off lets in everyone waiting, so the header's count
      // of pending requests is stale until told.
      if (next.admin_approval === false) markJoinRequestsChanged();
      onSaved();
      onClose();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
  }

  let errorCallout = null;
  if (error != null) {
    errorCallout = h(Callout, { intent: "danger", role: "alert" }, error);
  }

  // Making an org private pulls its checkins out of public view server-side,
  // so it is worth saying before the save rather than after.
  let visibilityNote = "Members only. Nobody else sees this organization's checkins.";
  if (isPublic) {
    visibilityNote =
      "Anyone can see checkins shared here, as long as the checkin is public too.";
  }

  let approvalNote = membershipNote(adminApproval, isPublic);
  if (savedApproval && !adminApproval) {
    approvalNote += " Saving also approves everyone who is waiting now.";
  }

  return h(
    Dialog,
    {
      isOpen,
      onClose,
      title: "Edit organization",
      icon: "edit",
      className: "organization-edit-dialog",
    },
    [
      h("div.bp6-dialog-body", [
        errorCallout,
        // Read-only, for the same reason the slug is: the name is how people
        // refer to the organization, and the two are set together when it is
        // created. Shown rather than hidden so the dialog says which
        // organization is being edited.
        h(
          FormGroup,
          {
            label: "Name",
            helperText: "Set when the organization was created.",
          },
          h(InputGroup, {
            value: organization.name,
            readOnly: true,
            disabled: true,
          })
        ),
        h(
          FormGroup,
          { label: "Description" },
          h(TextArea, {
            value: description,
            onChange: (e) => setDescription(e.currentTarget.value),
            fill: true,
            autoResize: true,
            autoFocus: true,
            placeholder: "What this organization is for",
          })
        ),
        h(
          FormGroup,
          {
            label: "Website",
            intent: urlInvalid ? "danger" : "none",
            helperText: urlInvalid
              ? "Enter a complete http(s) address, or leave it empty."
              : undefined,
          },
          h(InputGroup, {
            value: url,
            onChange: (e) => setUrl(e.currentTarget.value),
            intent: urlInvalid ? "danger" : "none",
            placeholder: "https://example.org",
          })
        ),
        h(
          FormGroup,
          {
            label: "Logo URL",
            intent: logoInvalid ? "danger" : "none",
            helperText: logoInvalid
              ? "Use a complete HTTPS address, or leave it empty."
              : "A square or landscape image, over HTTPS.",
          },
          h(InputGroup, {
            value: logoUrl,
            onChange: (e) => setLogoUrl(e.currentTarget.value),
            intent: logoInvalid ? "danger" : "none",
            placeholder: "https://example.org/logo.png",
          })
        ),
        h(
          FormGroup,
          {
            label: "Brand color",
            intent: colorInvalid ? "danger" : "none",
            helperText: colorInvalid
              ? "Use a six-digit hex colour, or leave it empty."
              : undefined,
          },
          h("div.color-input", [
            h(InputGroup, {
              value: color,
              onChange: (e) => setColor(e.currentTarget.value),
              intent: colorInvalid ? "danger" : "none",
              placeholder: "#C5050C",
            }),
            h(ColorPicker, { value: color, onChange: setColor }),
          ])
        ),
        h(
          FormGroup,
          { label: "Visibility", helperText: visibilityNote },
          h(Switch, {
            checked: isPublic,
            onChange: (e) => setIsPublic(e.currentTarget.checked),
            label: isPublic ? "Public" : "Private",
          })
        ),
        h(
          FormGroup,
          { label: "Membership", helperText: approvalNote },
          h(Switch, {
            checked: adminApproval,
            onChange: (e) => setAdminApproval(e.currentTarget.checked),
            label: "Admin approval",
          })
        ),
      ]),
      h("div.bp6-dialog-footer", [
        h("div.bp6-dialog-footer-actions", [
          h(Button, { onClick: onClose, disabled: busy }, "Cancel"),
          h(
            Button,
            {
              intent: "primary",
              onClick: save,
              loading: busy,
              disabled: invalid,
            },
            "Save changes"
          ),
        ]),
      ]),
    ]
  );
}

// ---- Join / leave ----

interface MembershipPanelProps {
  organization: OrganizationDetail;
  token: string | null;
  onChange(): void;
}

/** The four states of a visitor's standing, as one panel. */
function MembershipPanel({
  organization,
  token,
  onChange,
}: MembershipPanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const { role } = organization;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onChange();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
  }

  let body = null;
  if (token == null) {
    body = h(Callout, { icon: "log-in" }, [
      h("span", "Sign in to ask to join this organization. "),
      h(AnchorButton, { href: "/login", small: true, minimal: true }, "Log in"),
    ]);
  } else if (role == null) {
    // Said before the click, since with approval off there is no request to
    // withdraw afterwards: the person is simply in. A record from before the
    // column existed has no value, which means approval is on.
    let joinLabel = "Request to join";
    let joinNote = "An admin reviews your request before you join.";
    if (organization.admin_approval === false) {
      joinLabel = "Join";
      joinNote = "You join straight away.";
    }
    body = h("div.membership-row", [
      h(
        Button,
        {
          intent: "primary",
          icon: "new-person",
          loading: busy,
          onClick: () => run(() => requestMembership(organization.id, token)),
        },
        joinLabel
      ),
      h(
        "span.membership-note",
        joinNote
      ),
    ]);
  } else if (role === "requested") {
    body = h("div.membership-row", [
      h(Tag, { icon: "time", minimal: true, large: true }, "Request pending"),
      h(
        Button,
        {
          minimal: true,
          loading: busy,
          onClick: () => run(() => leaveOrganization(organization.id, token)),
        },
        "Withdraw request"
      ),
      h(
        "span.membership-note",
        "An admin of this organization has to approve you."
      ),
    ]);
  } else {
    let roleTag = h(
      Tag,
      { icon: "tick", intent: "success", large: true },
      "Member"
    );
    if (role === "admin") {
      roleTag = h(
        Tag,
        { icon: "shield", intent: "success", large: true },
        "Admin"
      );
    }
    // Leaving takes your checkins out of the org with you, so it asks first.
    // Withdrawing a request above doesn't: a pending request has no checkins
    // attached to it.
    body = h("div.membership-row", [
      roleTag,
      // Not `minimal`: beside the filled role tag an unbacked button reads as
      // smaller than it is. Both are 30px tall; giving this one a background
      // makes the pair look it.
      h(
        Button,
        {
          className: "membership-action",
          loading: busy,
          onClick: () => setConfirmingLeave(true),
        },
        "Leave"
      ),
      h(
        Alert,
        {
          isOpen: confirmingLeave,
          intent: "danger",
          icon: "log-out",
          confirmButtonText: `Leave ${organization.name}`,
          cancelButtonText: "Cancel",
          loading: busy,
          onCancel: () => setConfirmingLeave(false),
          onConfirm: () =>
            run(() => leaveOrganization(organization.id, token)).then(() =>
              setConfirmingLeave(false)
            ),
        },
        [
          h("p", `Leave ${organization.name}?`),
          h(
            "p",
            "Any checkins you've shared with this organization stop being " +
              "shared. The checkins themselves stay in your account with " +
              "their own privacy setting, and you can share them with " +
              "another organization later."
          ),
        ]
      ),
    ]);
  }

  let callout = null;
  if (error != null) {
    callout = h(Callout, { intent: "danger", role: "alert" }, error);
  }

  return h("section.membership-panel", [body, callout]);
}

// ---- Facts ----

function OrganizationFacts({
  organization,
}: {
  organization: OrganizationDetail;
}) {
  let website = null;
  const websiteURL = safeExternalURL(organization.url);
  if (websiteURL != null) {
    website = h(
      "a.organization-website",
      {
        href: websiteURL,
        target: "_blank",
        rel: "noopener noreferrer nofollow ugc",
        referrerPolicy: "no-referrer",
      },
      [new URL(websiteURL).hostname, h(Icon, { icon: "share", size: 12 })]
    );
  }

  // Guarded against an API that predates the summary fields: a missing number
  // drops its tile rather than printing "undefined".
  const facts = [];
  if (organization.member_count != null) {
    facts.push(
      h(Fact, {
        key: "members",
        label: "Members",
        value: String(organization.member_count),
      })
    );
  }
  if (organization.checkin_count != null) {
    facts.push(
      h(Fact, {
        key: "checkins",
        label: "Checkins",
        value: String(organization.checkin_count),
      })
    );
  }
  const formatted = formatDate(organization.last_checkin);
  if (formatted !== "") {
    facts.push(
      h(Fact, { key: "last", label: "Last checkin", value: formatted })
    );
  }

  return h("section.organization-facts", [
    h.if(facts.length > 0)("div.fact-row", facts),
    h.if(website != null)("div.organization-meta", website),
  ]);
}

function Fact({ label, value }: { label: string; value: string }) {
  return h("div.fact", [
    h("span.fact-value", value),
    h("span.fact-label", label),
  ]);
}

// ---- Checkin preview ----

/** How many checkins the preview shows. A taste of the organization, with the
 * link to the full feed underneath — not a second feed. */
const PREVIEW_LIMIT = 4;

/** The organization's most recent checkins.
 *
 * Reuses the feed's own provider rather than calling the route directly, so
 * the org scoping, the token handling and the de-duplication are the feed's,
 * not a second copy. One window of `PREVIEW_LIMIT`, no panel: a preview wants
 * neither the search box, the sort control nor infinite scroll.
 */
function useOrganizationCheckins(
  organizationId: number,
  token: string | null,
  enabled: boolean
) {
  const [rows, setRows] = useState<Checkin[]>([]);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setRows([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const provider = createCheckinProvider({
      feedType: "orgs",
      orgId: organizationId,
      token,
    });
    provider
      .fetchData({
        offset: 0,
        limit: PREVIEW_LIMIT,
        sorts: [],
        filters: [],
        signal: controller.signal,
      } as any)
      .then(
        (result: any) => {
          if (controller.signal.aborted) return;
          setRows(result?.rows ?? []);
          setLoading(false);
        },
        () => {
          if (controller.signal.aborted) return;
          // The provider reports a refused window rather than rejecting, so
          // this is a genuine fault; an empty preview is the honest result.
          setRows([]);
          setLoading(false);
        }
      );
    return () => controller.abort();
  }, [organizationId, token, enabled]);

  return { rows, loading };
}

/** One checkin, in the feed's own card format.
 *
 * `checkinSummary` is built with the feed's stylesheet bound to it, so the
 * byline, notes, photo and footer come out sized exactly as they are on
 * `/dev/feed` — this component adds only the link and the card's frame.
 *
 * A checkin with no photo is simply shorter: nothing reserves space for an
 * image that was never there, and the grid lets each card keep its own
 * height rather than padding them all to the tallest.
 */
function PreviewCard({ checkin }: { checkin: Checkin }) {
  return h(
    "a.preview-card",
    { href: checkinPath(checkin) },
    checkinSummary(checkin)
  );
}

/** The organization's checkins, as a short two-column strip.
 *
 * Shown when there is something to show: a public organization's feed is
 * public, and a member or admin sees their own organization's either way.
 * To everyone else a private organization's feed is empty, so the section is
 * left out rather than rendered as a permanent "no checkins".
 */
function CheckinPreview({
  organization,
  token,
}: {
  organization: OrganizationDetail;
  token: string | null;
}) {
  const { rows, loading } = useOrganizationCheckins(
    organization.id,
    token,
    true
  );

  // `organization.id`, not the slug in the address bar: `/protected/checkins`
  // parses `org_id` as `/^\d+$/.test(raw) ? parseInt(raw) : 0`, so a slug
  // there is read as org 0 and the feed comes back empty rather than failing.
  const feedHref = `/dev/feed/orgs?org_id=${organization.id}`;

  let body: ReactNode = h("p.muted", "No checkins shared yet.");
  if (loading) {
    body = h("div.directory-state", { role: "status" }, [
      h(Spinner, { size: 20 }),
      h("span", "Loading checkins…"),
    ]);
  } else if (rows.length > 0) {
    body = h(
      "div.preview-grid",
      rows.map((checkin) => h(PreviewCard, { key: checkin.checkin_id, checkin }))
    );
  }

  return h("section.roster-section.checkin-preview", [
    h("h2.section-title", "Checkins"),
    body,
    h(
      "div.preview-footer",
      h(
        AnchorButton,
        {
          href: feedHref,
          // The square-with-arrow says "opens elsewhere", so it does.
          icon: "share",
          minimal: true,
          target: "_blank",
          rel: "noopener noreferrer",
        },
        "See this organization's checkins"
      )
    ),
  ]);
}

// ---- Roster ----

interface RosterProps {
  organization: OrganizationDetail;
  members: OrganizationMember[];
  token: string | null;
  /** The signed-in viewer, so an admin isn't offered Remove on their own row
   * — leaving is the Leave button up in the membership panel. */
  viewerId: number | null;
  onChange(): void;
  /** See `JoinRequestsProps.error`. */
  requestError: string | null;
  onRequestError(error: string | null): void;
}

/** The people in the organization, with the pending requests above them when
 * the viewer is an admin — the API only returns those rows to an admin, so for
 * anyone else the section simply isn't there. */
function Roster({
  organization,
  members,
  token,
  viewerId,
  onChange,
  requestError,
  onRequestError,
}: RosterProps) {
  const [showAll, setShowAll] = useState(false);
  const isAdmin = organization.role === "admin";
  const pending = members.filter((m) => m.role === "requested");
  const joined = members.filter((m) => m.role !== "requested");

  let requests = null;
  if (isAdmin && pending.length > 0) {
    requests = h(
      "section.roster-section",
      h(JoinRequests, {
        items: pending.map((member) => ({
          member,
          organizationId: organization.id,
        })),
        token,
        onChange,
        error: requestError,
        onError: onRequestError,
        // No organization name on the rows here: the heading already says it.
        title: h("h2.section-title", `Join requests (${pending.length})`),
      })
    );
  }

  // A long roster shouldn't push the rest of the page down, so only the first
  // few are listed until asked. Expands in place rather than linking away —
  // there is nowhere else for a member list to live.
  const overflow = joined.length - MEMBER_PREVIEW_LIMIT;
  let shown = joined;
  if (!showAll && overflow > 0) shown = joined.slice(0, MEMBER_PREVIEW_LIMIT);

  let roster = h("p.muted", "No members yet.");
  if (joined.length > 0) {
    roster = h(
      "ul.member-list",
      shown.map((member) =>
        h(MemberRow, {
          key: member.person_id,
          member,
          organizationId: organization.id,
          token,
          canRemove: isAdmin && member.person_id !== viewerId,
          onChange,
        })
      )
    );
  }

  let seeMore = null;
  if (overflow > 0) {
    let label = `See ${overflow} more`;
    if (showAll) label = "See fewer";
    seeMore = h(
      "div.roster-more",
      h(
        Button,
        {
          minimal: true,
          small: true,
          icon: showAll ? "chevron-up" : "chevron-down",
          onClick: () => setShowAll(!showAll),
        },
        label
      )
    );
  }

  return h("div", [
    requests,
    h("section.roster-section", [
      h("h2.section-title", "Members"),
      roster,
      seeMore,
      h.if(!isAdmin && organization.member_count > joined.length)(
        "p.muted",
        "Some members keep their Rockd profile private and aren't listed."
      ),
    ]),
  ]);
}

/** How many of the roster is listed before "See more". */
const MEMBER_PREVIEW_LIMIT = 5;

interface MemberRowProps {
  member: OrganizationMember;
  organizationId: number;
  token: string | null;
  /** True for an admin looking at someone else's row. */
  canRemove: boolean;
  onChange(): void;
}

/** One person in the roster. An admin gets a Remove control, which confirms
 * first because removing someone also unshares that person's checkins from
 * the organization. */
function MemberRow({
  member,
  organizationId,
  token,
  canRemove,
  onChange,
}: MemberRowProps) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await removeMember(organizationId, member.person_id, token!);
      onChange();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
    setConfirming(false);
  }

  let control = null;
  if (canRemove) {
    control = h("span.member-actions", [
      h(Button, {
        small: true,
        minimal: true,
        icon: "cross",
        disabled: busy,
        title: `Remove ${displayName(member)}`,
        "aria-label": `Remove ${displayName(member)}`,
        onClick: () => setConfirming(true),
      }),
      h(
        Alert,
        {
          isOpen: confirming,
          intent: "danger",
          icon: "cross",
          confirmButtonText: "Remove",
          cancelButtonText: "Cancel",
          loading: busy,
          onCancel: () => setConfirming(false),
          onConfirm: remove,
        },
        [
          h("p", `Remove ${displayName(member)} from this organization?`),
          h(
            "p",
            "Any checkins they've shared here stop being shared. The " +
              "checkins themselves stay in their account with their own " +
              "privacy setting."
          ),
        ]
      ),
    ]);
  }

  return h("li.member-row", [
    h(Icon, { icon: "person", size: 14, "aria-hidden": true }),
    h("span.member-name", displayName(member)),
    h(Tag, { minimal: true }, member.role),
    control,
    h.if(error != null)("span.field-error", error),
  ]);
}

// ---- Join requests ----

/** Every request waiting on this organization.
 *
 * One at a time by default. "Select requests" switches the rows to
 * checkboxes and puts Accept and Reject on a footer, the way the StraboSpot
 * page batches checkins — a new organization can collect a lot of requests at
 * once, and approving them one dialog at a time is the slow path.
 *
 * There is no bulk route, so a batch is N calls. They run sequentially rather
 * than in parallel: the API is the same one serving the page, and a burst of
 * twenty writes is worse for it than twenty in a row. Partial failure is
 * expected and reported — whatever succeeded stays done, and the list reloads
 * to show what is left.
 */
export interface JoinRequestItem {
  member: OrganizationMember;
  organizationId: number;
  /** Shown after the name where the list spans organizations. */
  organizationName?: string;
}

/** Identifies a request across organizations: the same person can be waiting
 * on two of them at once, so `person_id` alone would conflate the rows. */
function itemKey({ member, organizationId }: JoinRequestItem): string {
  return `${organizationId}:${member.person_id}`;
}

export interface JoinRequestsProps {
  items: JoinRequestItem[];
  token: string | null;
  onChange(): void;
  /** What went wrong with the last batch. Held by the page, because `onChange`
   * reloads it and this list unmounts while that happens. */
  error: string | null;
  onError(error: string | null): void;
  /** The section's heading, built by the caller so each page keeps its own
   * styles — a class from this module would not match theirs. */
  title: ReactNode;
  /** Optional line under the heading, above the list. Same reason as `title`:
   * the caller builds it with its own styles. */
  note?: ReactNode;
}

/**
 * The join requests waiting on you, with the bulk controls.
 *
 * Renders the heading row, any error, and the list — but not the section
 * around them, which each page supplies with its own class. Used by an
 * organization's roster and by the dashboard's cross-organization list, so
 * every row carries the organization it belongs to rather than the component
 * assuming one.
 */
export function JoinRequests({
  items,
  token,
  onChange,
  error,
  onError,
  title,
  note = null,
}: JoinRequestsProps) {
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<null | "accept" | "reject">(null);

  function toggle(key: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
    onError(null);
  }

  async function apply(action: "accept" | "reject") {
    if (token == null || selected.size === 0) return;
    setBusy(action);
    onError(null);
    const attempted = selected.size;
    const failures: string[] = [];
    for (const item of items) {
      if (!selected.has(itemKey(item))) continue;
      const { member, organizationId } = item;
      try {
        if (action === "accept") {
          await setMemberRole(organizationId, member.person_id, "member", token);
        } else {
          await removeMember(organizationId, member.person_id, token);
        }
      } catch (caught) {
        const reason = errorMessage(caught, "could not be updated");
        failures.push(`${displayName(member)} (${reason})`);
      }
    }
    setBusy(null);
    setSelected(new Set());
    if (failures.length > 0) {
      onError(
        `${failures.length} of ${attempted} failed: ${failures.join(", ")}`
      );
    } else {
      setSelecting(false);
    }
    // Partial failure still processed the rest, so this is keyed on anything
    // having succeeded rather than on the batch being clean.
    if (failures.length < attempted) markJoinRequestsChanged();
    onChange();
  }

  const allSelected = selected.size === items.length && items.length > 0;

  let rows: ReactNode[] = items.map((item) =>
    h(JoinRequestRow, {
      key: itemKey(item),
      member: item.member,
      organizationId: item.organizationId,
      organizationName: item.organizationName,
      token,
      // Handling a request by itself puts an earlier batch's failure behind it
      onChange: () => {
        onError(null);
        onChange();
      },
    })
  );
  if (selecting) {
    rows = items.map((item) =>
      h(SelectableRequestRow, {
        key: itemKey(item),
        member: item.member,
        organizationName: item.organizationName,
        checked: selected.has(itemKey(item)),
        disabled: busy != null,
        onToggle: () => toggle(itemKey(item)),
      })
    );
  }

  let toolbar: ReactNode = h(
    Button,
    { small: true, icon: "multi-select", onClick: () => setSelecting(true) },
    "Select requests"
  );
  if (selecting) {
    // With nothing ticked the box's job is to select all, so it says so —
    // "0 selected" described the state but not the action. Once there is a
    // selection the count is the more useful thing to show.
    let selectAllLabel = "Select all";
    if (selected.size > 0 && !allSelected) {
      selectAllLabel = `${selected.size} of ${items.length} selected`;
    } else if (allSelected) {
      selectAllLabel = `All ${items.length} selected`;
    }

    toolbar = h("div.request-toolbar", [
      h(Checkbox, {
        checked: allSelected,
        indeterminate: selected.size > 0 && !allSelected,
        disabled: busy != null,
        label: selectAllLabel,
        onChange: () =>
          setSelected(allSelected ? new Set() : new Set(items.map(itemKey))),
      }),
      h("span.toolbar-spacer"),
      h(
        Button,
        {
          small: true,
          intent: "success",
          icon: "tick",
          disabled: selected.size === 0 || busy != null,
          loading: busy === "accept",
          onClick: () => apply("accept"),
        },
        "Accept"
      ),
      h(
        Button,
        {
          small: true,
          intent: "danger",
          icon: "cross",
          disabled: selected.size === 0 || busy != null,
          loading: busy === "reject",
          onClick: () => apply("reject"),
        },
        "Reject"
      ),
      h(Button, { small: true, minimal: true, disabled: busy != null, onClick: stopSelecting }, "Cancel"),
    ]);
  }

  let errorCallout = null;
  if (error != null) {
    errorCallout = h(Callout, { intent: "warning", role: "alert" }, error);
  }

  return h([
    h("div.section-heading", { key: "heading" }, [title, toolbar]),
    h.if(note != null)("div", { key: "note" }, note),
    h.if(errorCallout != null)("div.request-error", { key: "error" }, errorCallout),
    h("ul.member-list", { key: "rows" }, rows),
  ]);
}

/** A request row in selection mode: the whole row is the checkbox's label, so
 * it behaves like the cards on the StraboSpot page rather than needing a
 * small target. */
function SelectableRequestRow({
  member,
  organizationName,
  checked,
  disabled,
  onToggle,
}: {
  member: OrganizationMember;
  organizationName?: string;
  checked: boolean;
  disabled: boolean;
  onToggle(): void;
}) {
  let className = "member-row request-row selectable-row";
  if (checked) className += " is-selected";

  // Which organization, where the list spans more than one — without it two
  // requests from the same person are indistinguishable while selecting.
  let target = null;
  if (organizationName != null) {
    target = h("span.member-target", [
      h(Icon, { icon: "arrow-right", size: 12, "aria-hidden": true }),
      organizationName,
    ]);
  }

  return h("li", { className }, [
    h(Checkbox, {
      checked,
      disabled,
      onChange: onToggle,
      className: "request-checkbox",
      labelElement: h("span.member-label", [
        h("span.member-name", displayName(member)),
        target,
      ]),
    }),
  ]);
}

export interface JoinRequestRowProps {
  member: OrganizationMember;
  organizationId: number;
  token: string | null;
  /** Shown after the person's name, for a list that spans organizations (the
   * profile page). Left out on an organization's own page, where it would
   * repeat the heading. */
  organizationName?: string;
  onChange(): void;
}

/** One person waiting to be let into an organization. Approve writes the row
 * to `member`; Deny removes it. Denying is the destructive one, so it
 * confirms first. Shared by an organization's roster and the profile page's
 * cross-organization list. */
export function JoinRequestRow({
  member,
  organizationId,
  organizationName,
  token,
  onChange,
}: JoinRequestRowProps) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    if (token == null) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      setConfirming(false);
      // The row is gone from this list now; the account badge is in the
      // header and has no other way to find that out.
      markJoinRequestsChanged();
      onChange();
    } catch (caught) {
      setError(errorMessage(caught, "That didn't work. Please try again."));
      setBusy(false);
    }
  }

  let target = null;
  if (organizationName != null) {
    target = h("span.member-target", [
      h(Icon, { icon: "arrow-right", size: 12, "aria-hidden": true }),
      organizationName,
    ]);
  }

  return h("li.member-row.request-row", [
    h(Icon, { icon: "new-person", size: 14, "aria-hidden": true }),
    h("span.member-name", displayName(member)),
    target,
    h("span.member-asked", `asked ${formatDate(member.date_added)}`),
    h("div.request-actions", [
      h(
        Button,
        {
          small: true,
          intent: "success",
          icon: "tick",
          loading: busy,
          onClick: () =>
            run(() =>
              setMemberRole(organizationId, member.person_id, "member", token!)
            ),
        },
        "Approve"
      ),
      h(
        Button,
        {
          small: true,
          minimal: true,
          icon: "cross",
          disabled: busy,
          onClick: () => setConfirming(true),
        },
        "Deny"
      ),
    ]),
    h.if(error != null)("span.field-error", error),
    h(
      Alert,
      {
        isOpen: confirming,
        intent: "danger",
        icon: "cross",
        confirmButtonText: "Deny request",
        cancelButtonText: "Cancel",
        loading: busy,
        onCancel: () => setConfirming(false),
        onConfirm: () =>
          run(() => removeMember(organizationId, member.person_id, token!)),
      },
      h(
        "p",
        `Deny ${displayName(
          member
        )}'s request to join? They can ask again later.`
      )
    ),
  ]);
}
