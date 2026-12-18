import type { ReactNode } from "react";
import { SyncMark } from "~/components/checkin-feed";
import { UnratedWarning } from "~/components/checkin-feed/checkin-card-parts";
import {
  b,
  FAQList,
  GuideTable,
  guideParts,
  h,
  Note,
  Steps,
  Warning,
} from "../guide-parts";

/** The guide's sections, in page order; also its table of contents. */
const sections = [
  { id: "overview", title: "How it works" },
  { id: "before", title: "Before you start" },
  { id: "link", title: "Link your StraboSpot account" },
  { id: "page", title: "The StraboSpot page" },
  { id: "send", title: "Send checkins to StraboSpot" },
  { id: "icons", title: "What the icons mean" },
  { id: "open", title: "Open a checkin in StraboSpot" },
  { id: "edit", title: "Edit a checkin and resync it" },
  { id: "resync", title: "Resync several checkins" },
  { id: "photos", title: "Photos that didn't sync" },
  { id: "unlink", title: "Unlink your account" },
  { id: "faq", title: "Frequently asked questions" },
];

const { Contents, Section, Figure } = guideParts(sections, "strabospot");

const integrations = h("a", { href: "/dev/strabospot" }, "Integrations");

export function Page() {
  return h("article.guide", [
    h("h1.guide-title", "StraboSpot"),
    h("p.lede", [
      "Link your Rockd account to StraboSpot, the structural geology field ",
      "database, to send your checkins there as spots. Checkins you made in ",
      "StraboSpot show up in Rockd too, and when you edit a checkin in Rockd, ",
      "one click brings StraboSpot up to date.",
    ]),
    h(Contents),
    h(Overview),
    h(Before),
    h(Link),
    h(StraboPage),
    h(Send),
    h(Icons),
    h(Open),
    h(Edit),
    h(Resync),
    h(Photos),
    h(Unlink),
    h(FAQ),
    h("p.guide-footer", [
      "Still have a question? ",
      h(
        "a",
        { href: "https://github.com/UW-Macrostrat/rockd-website/issues" },
        "Let us know"
      ),
      ".",
    ]),
  ]);
}

// ---- Sections ----

function Overview() {
  return h(Section, { id: "overview" }, [
    h("p", "The whole workflow takes four steps:"),
    h(Steps, [
      [b("Link"), " your StraboSpot account to Rockd, once per browser."],
      [
        b("Send"),
        " the checkins you choose. Each one becomes a spot in a StraboSpot dataset called ",
        b("Rockd Checkins"),
        ", with its notes, location, photos and measurements.",
      ],
      [
        b("Edit"),
        " a checkin in Rockd whenever you like. Rockd notices that StraboSpot is now out of date.",
      ],
      [
        b("Resync"),
        " to send your changes, one checkin at a time or all of them at once.",
      ],
    ]),
    h("p", "Your checkins come from one of two places:"),
    h(GuideTable, [
      h(
        "thead",
        h("tr", [h("th", "Made in"), h("th", "How it reaches the other")])
      ),
      h("tbody", [
        h("tr", [
          h("td", "Rockd"),
          h("td", [
            "You send it from the StraboSpot page. It becomes a new spot in your ",
            b("Rockd Checkins"),
            " dataset.",
          ]),
        ]),
        h("tr", [
          h("td", "StraboSpot"),
          h("td", [
            "It's already a spot. In Rockd it's marked ",
            b("via Strabospot"),
            " and arrives unrated, so edit it in Rockd to give it a rating. Resyncing it updates that same spot, in the dataset it's in.",
          ]),
        ]),
      ]),
    ]),
  ]);
}

function Before() {
  return h(Section, { id: "before" }, [
    h("p", "You'll need:"),
    h("ul", [
      h("li", [
        "A Rockd account, and to be ",
        h("a", { href: "/login" }, "logged in"),
        ".",
      ]),
      h("li", [
        "A StraboSpot account. You can create one at ",
        h(
          "a",
          {
            href: "https://strabospot.org",
            target: "_blank",
            rel: "noreferrer",
          },
          "strabospot.org"
        ),
        ".",
      ]),
    ]),
  ]);
}

function Link() {
  return h(Section, { id: "link" }, [
    h(Steps, [
      [
        "Open your account menu at the top right of any page and select ",
        b("Integrations"),
        ".",
      ],
      ["Select ", b("Link to Strabospot"), "."],
      [
        "Sign in to StraboSpot. StraboSpot then sends you back to Rockd, which ",
        "finishes linking your account.",
      ],
    ]),
    h(Figure, {
      name: "integrations-menu",
      alt: "The account menu, with Integrations highlighted",
      width: 256,
    }),
    h(Figure, {
      name: "link-first",
      alt: "The StraboSpot logo above the message Link to StraboSpot first and a Link to Strabospot button",
      caption:
        "Until you link, the All and Resync tabs show this prompt. Not synced still lists the checkins you haven't sent.",
      width: 1004,
    }),
    h("p", [
      "Once you're linked, the StraboSpot logo and a green ",
      b("Linked"),
      " button sit under your account menu.",
    ]),
    h(Figure, {
      name: "linked",
      alt: "Select checkins, then the StraboSpot logo and a green Linked button",
      width: 568,
    }),
    h(Note, { title: "Set up for you" }, [
      "The first time you link, Rockd creates a project called ",
      b("Rockd Integration"),
      " in your StraboSpot account, with a dataset called ",
      b("Rockd Checkins"),
      ". That's where checkins you send from Rockd are stored.",
    ]),
  ]);
}

function StraboPage() {
  return h(Section, { id: "page" }, [
    h("p", [
      "The StraboSpot page (",
      integrations,
      " in your account menu) lists your own checkins. Search ",
      "and sort them from the toolbar, and use the tabs to narrow the list:",
    ]),
    h(GuideTable, [
      h("thead", h("tr", [h("th", "Tab"), h("th", "What it lists")])),
      h("tbody", [
        h("tr", [
          h("td", "All"),
          h("td", "Every checkin, with its StraboSpot status."),
        ]),
        h("tr", [
          h("td", "Not synced"),
          h("td", "Checkins you haven't sent to StraboSpot yet."),
        ]),
        h("tr", [
          h("td", "Resync"),
          h(
            "td",
            "Checkins in StraboSpot that you've edited since, or whose photos didn't all make it."
          ),
        ]),
      ]),
    ]),
    h(Figure, {
      name: "overview",
      alt: "The StraboSpot page's All tab, with checkin cards marked with a green check or an amber warning",
      width: 1056,
    }),
    h("p", "Select a card to open the checkin's own page."),
  ]);
}

function Send() {
  return h(Section, { id: "send" }, [
    h(Steps, [
      ["Go to the ", b("Not synced"), " tab."],
      ["Select ", b("Select checkins"), "."],
      [
        "Select the cards you want to send. A green outline marks each one, ",
        "and the count updates as you go. To pick every checkin on the tab, ",
        "including ones further down, tick ",
        b("Select all"),
        ".",
      ],
      ["Select ", b("Send to Strabospot"), "."],
    ]),
    h(Figure, {
      name: "send-checkins",
      alt: "Selecting two checkins on the Not synced tab and sending them to StraboSpot",
      caption: [
        "Changed your mind? Select ",
        b("Cancel"),
        " to leave selection mode without sending.",
      ],
      width: 1056,
      animated: true,
    }),
    h("p", [
      "When the send is done, a summary shows how many checkins went over. Select ",
      b("Open my field data"),
      " to see them in StraboSpot.",
    ]),
    h(Figure, {
      name: "send-results",
      alt: "Checkins sent to StraboSpot: 2 checkins sent, with a link to open your field data",
      width: 500,
    }),
    h(Figure, {
      name: "select-all",
      alt: "Selection mode with Select all ticked and every checkin on the Not synced tab outlined",
      caption: [
        "Select all is available on the Not synced and Resync tabs. Untick it to clear the selection.",
      ],
      width: 1056,
    }),
  ]);
}

function Icons() {
  return h(Section, { id: "icons" }, [
    h(
      "p",
      "While you're linked, the right end of each card's header shows its StraboSpot status:"
    ),
    h(GuideTable, [
      h(
        "thead",
        h("tr", [
          h("th", "Mark"),
          h("th", "What it means"),
          h("th", "What to do"),
        ])
      ),
      h("tbody", [
        h("tr", [
          h("td", h(SyncMark, { kind: "synced", title: "In StraboSpot" })),
          h("td", "In StraboSpot and up to date."),
          h("td", "Nothing."),
        ]),
        h("tr", [
          h("td", h(SyncMark, { kind: "resync", title: "Needs resyncing" })),
          h(
            "td",
            "In StraboSpot, but edited in Rockd since, or some of its photos didn't sync. Hover over it to see which."
          ),
          h("td", [
            "Resync it. See ",
            h("a", { href: "#edit" }, "Edit a checkin and resync it"),
            ".",
          ]),
        ]),
        h("tr", [
          h("td", "No mark"),
          h("td", "Not in StraboSpot yet."),
          h("td", ["Send it from the ", b("Not synced"), " tab."]),
        ]),
      ]),
    ]),
    h(Note, { title: "Checkins from StraboSpot arrive unrated" }, [
      "StraboSpot spots don't have star ratings, so every checkin made in ",
      "StraboSpot comes into Rockd showing ",
      h(UnratedWarning),
      " in place of its stars. To rate one, open it, select ",
      b("Edit"),
      ", give it a rating and save. Editing marks it ",
      h(SyncMark, { kind: "resync", title: "Needs resyncing" }),
      ", so resync it afterwards to clear the mark.",
    ]),
  ]);
}

function Open() {
  return h(Section, { id: "open" }, [
    h(
      "p",
      "A checkin's own page links to its spot, at the right of the title:"
    ),
    h(GuideTable, [
      h("thead", h("tr", [h("th", "Link"), h("th", "Shown for")])),
      h("tbody", [
        h("tr", [
          h("td", "via Strabospot"),
          h("td", "A checkin you made in StraboSpot."),
        ]),
        h("tr", [
          h("td", "View in Strabospot"),
          h("td", "A checkin you sent from Rockd."),
        ]),
      ]),
    ]),
    h(Figure, {
      name: "checkin-via",
      alt: "A checkin's title with via Strabospot at the right",
      width: 1040,
    }),
    h(Figure, {
      name: "checkin-view",
      alt: "A checkin's title with View in Strabospot at the right",
      width: 1040,
    }),
    h(Note, {}, [
      "These links only appear on your own checkins, and only while you're linked. ",
      "Nobody else sees them.",
    ]),
  ]);
}

function Edit() {
  return h(Section, { id: "edit" }, [
    h(Steps, [
      ["Open the checkin and select ", b("Edit"), " at the top right."],
      ["Make your changes and save."],
      [
        "On the checkin's page, a ",
        b("Resync"),
        " button now appears next to its StraboSpot link, and its card shows ",
        h(SyncMark, { kind: "resync", title: "Needs resyncing" }),
        ".",
      ],
      [
        "Select ",
        b("Resync"),
        ". When it's done, the button changes to ",
        b("✓ Resynced"),
        ".",
      ],
    ]),
    h(Figure, {
      name: "edit-checkin",
      alt: "A checkin page with the Edit button highlighted, and a Resync button next to View in Strabospot",
      width: 1056,
    }),
    h(Figure, {
      name: "resync-one",
      alt: "Selecting Resync on a checkin's page; the button changes to Resynced",
      width: 1056,
      animated: true,
    }),
    h(Warning, { title: "Rockd's version wins" }, [
      "Resyncing a checkin you made in StraboSpot replaces its name, location, photos ",
      "and strike and dip in StraboSpot with what Rockd has. Anything else in the ",
      "spot, such as samples, tags or other measurements, is kept as it was.",
    ]),
  ]);
}

function Resync() {
  return h(Section, { id: "resync" }, [
    h("p", [
      "The ",
      b("Resync"),
      " tab lists every checkin that needs resyncing. To send them all, select ",
      b("Resync all"),
      " above the cards.",
    ]),
    h(Figure, {
      name: "resync-all",
      alt: "The Resync tab with Resync all highlighted, then the summary of checkins sent",
      caption: "Resynced checkins leave the Resync tab.",
      width: 1056,
      animated: true,
    }),
    h("p", [
      "To resync only some of them, select ",
      b("Select checkins"),
      ", pick the ones you want (or tick ",
      b("Select all"),
      " and untick the rest), then select ",
      b("Send to Strabospot"),
      ".",
    ]),
  ]);
}

function Photos() {
  return h(Section, { id: "photos" }, [
    h("p", [
      "Occasionally a photo doesn't upload. The checkin itself still reaches StraboSpot, and the page tells you which ",
      "checkins are missing photos. Select ",
      b("Resync them"),
      " to upload just the missing photos.",
    ]),
    h(Figure, {
      name: "photo-failures",
      alt: "Notice: 1 checkin has photos that didn't sync to StraboSpot, with a Resync them button",
      width: 976,
    }),
    h("p", [
      "Checkins with missing photos are also marked ",
      h(SyncMark, { kind: "resync", title: "Photos didn't sync" }),
      " and listed on the Resync tab.",
    ]),
  ]);
}

function Unlink() {
  return h(Section, { id: "unlink" }, [
    h("p", [
      "Select the green ",
      b("Linked"),
      " button on the StraboSpot page. Logging out from the StraboSpot page unlinks too.",
    ]),
    h(Note, {}, [
      "Unlinking only disconnects this browser. Nothing is deleted: spots you sent stay ",
      "in StraboSpot, and your checkins stay in Rockd. Link again at any time to pick up where you left off.",
    ]),
  ]);
}

function FAQ() {
  const items: [string, ReactNode][] = [
    [
      "Where do my checkins go in StraboSpot?",
      "Checkins you send from Rockd are stored in the Rockd Checkins dataset, inside the Rockd Integration project. Checkins you made in StraboSpot stay in the dataset they came from.",
    ],
    [
      "Do changes I make in StraboSpot come back to Rockd?",
      "No. Syncing goes one way, from Rockd to StraboSpot. Resync sends Rockd's version of a checkin.",
    ],
    [
      "Why do my StraboSpot checkins say Unrated?",
      "StraboSpot spots don't have star ratings, so they come into Rockd unrated. Open the checkin, select Edit, rate it and save, then resync it to clear the ⚠ mark.",
    ],
    [
      "Do I need to link on every device?",
      "Yes. The link is kept in the browser you linked from, so link once on each computer or browser you use.",
    ],
    [
      "Why does a checkin I haven't changed ask to be resynced?",
      "Rockd keeps track of your syncs in the browser you sync from. If you edited or synced a checkin from another browser, this one can't tell it's up to date. Resyncing it is safe, and clears the mark.",
    ],
    [
      "Can other people see my StraboSpot links?",
      "No. The StraboSpot marks and links only show on your own checkins, and only while you're linked.",
    ],
    [
      "What happens if I send the same checkin twice?",
      "Nothing is duplicated. A checkin that's already in StraboSpot is updated in place.",
    ],
  ];
  return h(Section, { id: "faq" }, h(FAQList, { items }));
}
