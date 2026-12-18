import { Card, Icon } from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import { isDevelopmentEnvironment } from "~/settings";
import styles from "./docs.module.sass";

const h = hyper.styled(styles);

interface DocLink {
  href: string;
  title: string;
  description: string;
  icon: any;
}

const guides: DocLink[] = [
  {
    href: "/docs/organizations",
    title: "Organizations",
    description:
      "Create or join an organization, share checkins and manage members.",
    icon: "people",
  },
  {
    href: "/docs/strabospot",
    title: "StraboSpot",
    description:
      "Link your StraboSpot account, send checkins and keep them in sync.",
    icon: "link",
  },
];

const policies: DocLink[] = [
  {
    href: "/docs/terms",
    title: "Terms and Conditions",
    description: "The terms for using Rockd and the data it provides.",
    icon: "manual",
  },
  {
    href: "/docs/privacy",
    title: "Privacy Policy",
    description: "What Rockd collects, why, and the choices you have.",
    icon: "lock",
  },
];

export function Page() {
  // Organizations and StraboSpot are served on the development deployment only
  let guideSection = null;
  if (isDevelopmentEnvironment()) {
    guideSection = h(DocSection, { title: "Guides", links: guides });
  }

  return h("div.docs-index", [
    h("p.docs-intro", "Guides to using Rockd on the web, and the policies that cover it."),
    guideSection,
    h(DocSection, { title: "Policies", links: policies }),
  ]);
}

function DocSection({ title, links }: { title: string; links: DocLink[] }) {
  return h("section.doc-section", [
    h("h2.doc-section-title", title),
    h("div.doc-cards", links.map((link) => h(DocCard, { key: link.href, link }))),
  ]);
}

function DocCard({ link }: { link: DocLink }) {
  return h("a.doc-card-link", { href: link.href }, [
    h(Card, { interactive: true, className: "doc-card" }, [
      h(Icon, { icon: link.icon, size: 20, className: "doc-card-icon" }),
      h("div.doc-card-text", [
        h("h3.doc-card-title", link.title),
        h("p.doc-card-description", link.description),
      ]),
    ]),
  ]);
}
