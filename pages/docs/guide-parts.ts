/**
 * The building blocks of a docs guide: its table of contents, sections,
 * screenshots, tables, steps and callouts, styled as the organizations guide
 * is (its stylesheet, shared).
 */
import { Callout, HTMLTable, Tag } from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import type { ReactNode } from "react";
import styles from "./organizations/guide.module.sass";

export const h = hyper.styled(styles);

export interface GuideSection {
  id: string;
  title: string;
}

/** A guide's table of contents, sections and screenshots, for its sections
 * (in page order) and its screenshots' folder under `public/docs` */
export function guideParts(sections: GuideSection[], imageFolder: string) {
  function Contents() {
    return h("nav.contents", { "aria-label": "On this page" }, [
      h("h2.contents-title", "On this page"),
      h(
        "ol.contents-list",
        sections.map((s) =>
          h("li", { key: s.id }, h("a", { href: `#${s.id}` }, s.title))
        )
      ),
    ]);
  }

  function Section({ id, children }: { id: string; children: ReactNode }) {
    const title = sections.find((s) => s.id === id)?.title;
    return h("section.guide-section", { id }, [
      h("h2.section-heading", [
        h("a.anchor", { href: `#${id}`, "aria-hidden": true }, "#"),
        title,
      ]),
      children,
    ]);
  }

  /** A screenshot from `public/docs/<imageFolder>`, shown at its natural
   * size (they're captured at 2×) */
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
      badge = h(
        "span.animated-badge",
        { key: "badge" },
        h(Tag, { minimal: true, round: true, icon: "play" }, "Animation")
      );
    }
    return h("figure.figure", [
      h(
        "div.figure-frame",
        { style: { maxWidth: width } },
        h("img.figure-image", {
          src: `/docs/${imageFolder}/${name}.webp`,
          alt,
          width,
          loading: "lazy",
        })
      ),
      h.if(caption != null || animated)("figcaption.figure-caption", [
        badge,
        h("span", { key: "text" }, caption),
      ]),
    ]);
  }

  return { Contents, Section, Figure };
}

export function GuideTable({ children }: { children: ReactNode }) {
  return h("div.guide-table", h(HTMLTable, { compact: true }, children));
}

export function Steps({ children }: { children: ReactNode[] }) {
  return h(
    "ol.steps",
    children.map((step, i) => h("li", { key: i }, step))
  );
}

export function Note({
  children,
  title,
}: {
  children: ReactNode;
  title?: string;
}) {
  return h(
    "div.note",
    h(Callout, { intent: "primary", icon: "info-sign", title }, children)
  );
}

export function Warning({
  children,
  title,
}: {
  children: ReactNode;
  title?: string;
}) {
  return h(
    "div.note",
    h(Callout, { intent: "warning", icon: "warning-sign", title }, children)
  );
}

export const b = (text: string) => h("strong", text);

/** Frequently asked questions, as a definition list */
export function FAQList({ items }: { items: [string, ReactNode][] }) {
  return h(
    "dl.faq",
    items.map(([q, a]) => [
      h("dt", { key: `q-${q}` }, q),
      h("dd", { key: `a-${q}` }, a),
    ])
  );
}
