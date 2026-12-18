import { Callout, HTMLTable, Icon, Tag } from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import type { ReactNode } from "react";
import styles from "./guide.module.sass";

const h = hyper.styled(styles);

/** The guide's sections, in page order; also its table of contents. */
const sections = [
  { id: "overview", title: "What is an organization?" },
  { id: "find", title: "Find an organization" },
  { id: "join", title: "Join an organization" },
  { id: "share", title: "Share checkins with an organization" },
  { id: "create", title: "Create an organization" },
  { id: "requests", title: "Review join requests" },
  { id: "edit", title: "Edit your organization" },
  { id: "approval", title: "Turn admin approval on or off" },
  { id: "remove", title: "Remove a member" },
  { id: "leave", title: "Leave an organization" },
  { id: "delete", title: "Delete an organization" },
  { id: "faq", title: "Frequently asked questions" },
];

export function Page() {
  return h("article.guide", [
    h("h1.guide-title", "Organizations"),
    h("p.lede", [
      "Organizations bring people together around shared fieldwork — a ",
      "geology club, a research group, a field course or a survey team. ",
      "Members share checkins with the organization so the whole group can ",
      "see them in one place, and admins decide who joins.",
    ]),
    h(Contents),
    h(Overview),
    h(Find),
    h(Join),
    h(Share),
    h(Create),
    h(Requests),
    h(Edit),
    h(Approval),
    h(Remove),
    h(Leave),
    h(Delete),
    h(FAQ),
    h("p.guide-footer", [
      "Still have a question? ",
      h("a", { href: "https://github.com/UW-Macrostrat/rockd-website/issues" }, "Let us know"),
      ".",
    ]),
  ]);
}

function Contents() {
  return h("nav.contents", { "aria-label": "On this page" }, [
    h("h2.contents-title", "On this page"),
    h(
      "ol.contents-list",
      sections.map((s) => h("li", { key: s.id }, h("a", { href: `#${s.id}` }, s.title)))
    ),
  ]);
}

// ---- Building blocks ----

function Section({ id, children }: { id: string; children: ReactNode }) {
  const title = sections.find((s) => s.id === id)?.title;
  return h("section.guide-section", { id }, [
    h("h2.section-heading", [h("a.anchor", { href: `#${id}`, "aria-hidden": true }, "#"), title]),
    children,
  ]);
}

/** A screenshot from `public/docs/organizations`, shown at its natural size
 * (they're captured at 2×). */
function Figure({
  name,
  alt,
  caption,
  width,
  animated = false,
}: {
  name: string;
  alt: string;
  caption?: ReactNode;
  width: number;
  animated?: boolean;
}) {
  let badge = null;
  if (animated) {
    badge = h("span.animated-badge", { key: "badge" }, h(Tag, { minimal: true, round: true, icon: "play" }, "Animation"));
  }
  return h("figure.figure", [
    h(
      "div.figure-frame",
      { style: { maxWidth: width } },
      h("img.figure-image", {
        src: `/docs/organizations/${name}.webp`,
        alt,
        width,
        loading: "lazy",
      })
    ),
    h.if(caption != null || animated)("figcaption.figure-caption", [badge, h("span", { key: "text" }, caption)]),
  ]);
}

function GuideTable({ children }: { children: ReactNode }) {
  return h("div.guide-table", h(HTMLTable, { compact: true }, children));
}

function Steps({ children }: { children: ReactNode[] }) {
  return h("ol.steps", children.map((step, i) => h("li", { key: i }, step)));
}

function Note({ children, title }: { children: ReactNode; title?: string }) {
  return h("div.note", h(Callout, { intent: "primary", icon: "info-sign", title }, children));
}

function Warning({ children, title }: { children: ReactNode; title?: string }) {
  return h("div.note", h(Callout, { intent: "warning", icon: "warning-sign", title }, children));
}

const b = (text: string) => h("strong", text);

// ---- Sections ----

function Overview() {
  return h(Section, { id: "overview" }, [
    h("p", "Everyone in an organization has one of two roles:"),
    h(GuideTable, [
      h("thead", h("tr", [h("th", "Role"), h("th", "What they can do")])),
      h("tbody", [
        h("tr", [
          h("td", h(Tag, { minimal: true }, "member")),
          h("td", "See the organization's members and checkins, share their own checkins with it, and leave at any time."),
        ]),
        h("tr", [
          h("td", h(Tag, { minimal: true }, "admin")),
          h("td", "Everything a member can do, plus approve or deny join requests, edit the organization's details and settings, remove members and delete the organization."),
        ]),
      ]),
    ]),
    h("p", [
      "Each organization is either ",
      b("public"),
      " or ",
      b("private"),
      ". This decides who outside the group can see what it shares:",
    ]),
    h(GuideTable, [
      h("thead", h("tr", [h("th"), h("th", "Public organization"), h("th", "Private organization")])),
      h("tbody", [
        h("tr", [h("td", "Name, description and totals"), h("td", "Everyone"), h("td", "Everyone")]),
        h("tr", [h("td", "Member list"), h("td", "Members; others see people with a public profile"), h("td", "Members only")]),
        h("tr", [h("td", "Shared checkins"), h("td", "Everyone, if the checkin is public"), h("td", "Members only")]),
      ]),
    ]),
    h(Note, { title: "Private always wins" }, [
      "A checkin shared with a public organization is only shown publicly when ",
      "the checkin itself is public and its author's Rockd profile is public. ",
      "Sharing a private checkin never makes it visible to anyone outside the organization.",
    ]),
  ]);
}

function Find() {
  return h(Section, { id: "find" }, [
    h("p", [
      "Open ",
      h("a", { href: "/orgs" }, "Organizations"),
      " from the account menu to browse every organization on Rockd. Search by name or description, ",
      "filter by visibility, and sort by name, size or recent activity. Select a card to open the organization's page.",
    ]),
    h(Figure, {
      name: "directory",
      alt: "The Organizations directory, showing a search box, filters and organization cards",
      caption: "Each card shows the organization's size, how many checkins it has and when it was last active.",
      width: 1056,
    }),
  ]);
}

function Join() {
  return h(Section, { id: "join" }, [
    h("p", "You'll need to be logged in to join. On the organization's page:"),
    h(Steps, [
      ["Select ", b("Request to join"), "."],
      ["Your request shows as ", b("Request pending"), " until an admin approves it."],
      ["Once you're approved, you're a member — the organization appears on your dashboard and its checkins open up to you."],
    ]),
    h(Figure, {
      name: "request-to-join",
      alt: "Selecting Request to join changes the button to Request pending",
      caption: ["Changed your mind? Select ", b("Withdraw request"), " while it's still pending."],
      width: 1056,
      animated: true,
    }),
    h("p", [
      "Some organizations let anyone in without waiting for approval. Their page shows a ",
      b("Join"),
      " button instead, and you become a member straight away.",
    ]),
    h(Figure, {
      name: "join-open",
      alt: "An organization page with a Join button and the note You join straight away",
      width: 1056,
    }),
  ]);
}

function Share() {
  return h(Section, { id: "share" }, [
    h("p", [
      "When you create or edit a checkin, choose an organization from the ",
      b("Organization"),
      " menu. Only organizations you're a member or admin of are listed.",
    ]),
    h(Figure, {
      name: "share-checkin",
      alt: "The checkin editor's Organization menu with Cascade Field Geology Club selected",
      width: 812,
    }),
    h("p", [
      "Shared checkins carry the organization's name as a tag, wherever they appear on Rockd. ",
      "The organization's page previews its latest checkins, and the ",
      h("a", { href: "/explore/orgs" }, "organizations map"),
      " shows them on the map.",
    ]),
    h(Figure, {
      name: "org-checkins",
      alt: "Checkin cards tagged with the organization's name",
      width: 1056,
    }),
    h(Note, {}, [
      "A checkin can be shared with one organization at a time. Choose ",
      b("No organization"),
      " to stop sharing it.",
    ]),
  ]);
}

function Create() {
  return h(Section, { id: "create" }, [
    h(Steps, [
      ["Go to ", h("a", { href: "/orgs" }, "Organizations"), " and select ", b("New organization"), "."],
      ["Enter a ", b("name"), ". Rockd suggests a ", b("slug"), " — the short name used in the organization's web address — which you can adjust."],
      ["Add a description, and optionally a website, logo and brand color."],
      ["Choose whether to ", b("allow public checkins"), " (off by default, so the organization starts private)."],
      ["Leave ", b("Admin approval"), " on if you want to approve each person who joins (recommended), or turn it off to let anyone join."],
      ["Select ", b("Create organization"), ". You become its first admin."],
    ]),
    h(Figure, {
      name: "create-form",
      alt: "The Create an organization form, filled in",
      width: 660,
    }),
    h(Warning, {}, [
      "The organization's name and slug can't be changed after it's created, so double-check the spelling.",
    ]),
  ]);
}

function Requests() {
  return h(Section, { id: "requests" }, [
    h("p", [
      "When someone asks to join an organization you administer, a red counter appears on your account ",
      "button — on every page — and next to your name in the account menu.",
    ]),
    h(Figure, {
      name: "account-menu",
      alt: "The account menu with a red notification counter showing 3 requests",
      width: 276,
    }),
    h("p", [
      "Your ",
      h("a", { href: "/dashboard" }, "dashboard"),
      " lists every waiting request, grouped by organization. You'll find the same list on the organization's own page.",
    ]),
    h(Figure, {
      name: "dashboard-requests",
      alt: "The dashboard's Join requests section, grouped by organization",
      width: 760,
    }),
    h("h3.subheading", "Approve or deny one person"),
    h("p", [
      "Select ",
      b("Approve"),
      " to make them a member, or ",
      b("Deny"),
      " to turn the request down. Denying only removes the request — the person can ask again later.",
    ]),
    h(Figure, {
      name: "approve-one",
      alt: "Join requests, each with Approve and Deny buttons",
      width: 1056,
    }),
    h("h3.subheading", "Approve or deny several at once"),
    h(Steps, [
      ["Select ", b("Select requests"), "."],
      ["Tick the people you want, or tick ", b("Select all"), "."],
      ["Select ", b("Accept"), " or ", b("Reject"), "."],
    ]),
    h(Figure, {
      name: "approve-requests",
      alt: "Selecting all join requests and accepting them; the members list grows",
      width: 1056,
      animated: true,
    }),
  ]);
}

function Edit() {
  return h(Section, { id: "edit" }, [
    h("p", [
      "On your organization's page, select ",
      b("Edit"),
      " to update its description, website, logo, brand color, visibility and membership settings. ",
      "Select ",
      b("Save changes"),
      " when you're done.",
    ]),
    h(Figure, {
      name: "edit-dialog",
      alt: "The Edit organization dialog",
      width: 500,
    }),
    h(Note, {}, [
      "Turning ",
      b("Public"),
      " off makes every checkin shared with the organization visible to members only. Turning it back on restores public checkins.",
    ]),
  ]);
}

function Approval() {
  return h(Section, { id: "approval" }, [
    h("p", [
      b("Admin approval"),
      " is on by default: each person who asks to join waits until an admin approves them. ",
      "Turn it off in the Membership section of ",
      b("Edit"),
      " to let anyone join straight away.",
    ]),
    h(Figure, {
      name: "admin-approval-off",
      alt: "The Membership setting with Admin approval switched off",
      width: 500,
    }),
    h(Warning, {}, [
      "Turning admin approval off also approves everyone who is waiting at that moment. ",
      "If the organization is private, anyone who joins can then see its members and checkins.",
    ]),
  ]);
}

function Remove() {
  return h(Section, { id: "remove" }, [
    h("p", [
      "Admins see a ",
      h(Icon, { icon: "cross", size: 12 }),
      " next to each person in the organization's Members list. Select it, then confirm with ",
      b("Remove"),
      ".",
    ]),
    h(Figure, {
      name: "members",
      alt: "The Members list with a remove button next to each member",
      width: 1056,
    }),
    h(Figure, {
      name: "remove-member",
      alt: "Confirmation dialog: Remove Marcus Bell from this organization?",
      caption: "Any checkins the person shared with the organization stop being shared. They aren't deleted — they stay in that person's account.",
      width: 520,
    }),
  ]);
}

function Leave() {
  return h(Section, { id: "leave" }, [
    h("p", [
      "On the organization's page, select ",
      b("Leave"),
      " and confirm. Checkins you shared with the organization stop being shared, but they stay in your account ",
      "with their own privacy settings, and you can share them with another organization later.",
    ]),
    h(Figure, {
      name: "leave",
      alt: "Confirmation dialog: Leave Driftless Area Geologists?",
      width: 520,
    }),
    h(Note, {}, [
      "An organization always needs at least one admin, so its only admin can't leave. If you no longer want to run the organization, you can delete it instead.",
    ]),
  ]);
}

function Delete() {
  return h(Section, { id: "delete" }, [
    h("p", [
      "Admins can delete an organization from the ",
      h("a", { href: "/orgs" }, "Organizations"),
      " directory: select the ",
      h(Icon, { icon: "trash", size: 12 }),
      " on its card and confirm.",
    ]),
    h(Figure, {
      name: "delete-org",
      alt: "Confirmation dialog for deleting an organization",
      width: 520,
    }),
    h(Warning, { title: "This can't be undone" }, [
      "Everyone loses their membership and the organization's checkins are unshared. ",
      "The checkins themselves aren't deleted — they stay in their authors' accounts.",
    ]),
  ]);
}

function FAQ() {
  const items: [string, ReactNode][] = [
    [
      "Who can see that I'm a member?",
      "Other members can always see that you belong. For a private organization, nobody else can. For a public organization, people outside it see you only if your Rockd profile is public.",
    ],
    [
      "Can I share a checkin with more than one organization?",
      "Not at the moment — each checkin can be shared with one organization at a time.",
    ],
    [
      "What happens to my checkins if I leave or am removed?",
      "They stop being shared with the organization, but nothing is deleted. They stay in your account with the same privacy settings.",
    ],
    [
      "Can I rename an organization or change its web address?",
      "No. The name and slug are fixed once the organization is created. Everything else can be edited by an admin.",
    ],
    [
      "I requested to join. How do I know if I was approved?",
      "The organization's page shows you as a member, and the organization appears under Your organizations on your dashboard.",
    ],
  ];
  return h(Section, { id: "faq" }, [
    h(
      "dl.faq",
      items.map(([q, a]) => [h("dt", { key: `q-${q}` }, q), h("dd", { key: `a-${q}` }, a)])
    ),
  ]);
}
