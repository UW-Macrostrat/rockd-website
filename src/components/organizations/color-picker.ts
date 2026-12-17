/**
 * An organization's brand colour: a swatch that opens a small palette.
 *
 * Not `<input type="color">`, which hands off to the browser's own colour
 * panel — that stays open after a pick and can't be given a button of its
 * own. Not a Blueprint `Popover` either: inside the edit dialog Popper never
 * positions one, so it lands in the page's top-left corner. An inline panel
 * needs no positioning and behaves the same; OK closes it.
 *
 * Arbitrary colours still go in the hex field this sits beside, so the
 * palette is a shortcut rather than the only way in.
 */
import { Button } from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import { useState } from "react";
import { safeOrganizationColor } from "~/organizations";
import styles from "./organizations.module.sass";

const h = hyper.styled(styles);

/** A small spread rather than a full spectrum — enough to pick a
 * recognisable brand colour, with the hex field for anything else. */
export const BRAND_COLORS = [
  "#C5050C",
  "#E8710A",
  "#F2B01E",
  "#3FA03F",
  "#0F9B8E",
  "#4C71F1",
  "#3A4DA8",
  "#7B4FA8",
  "#B5446E",
  "#7B8896",
  "#5B4636",
  "#1C2127",
];

export interface ColorPickerProps {
  value: string;
  onChange(next: string): void;
  disabled?: boolean;
}

export function ColorPicker({
  value,
  onChange,
  disabled = false,
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const current = safeOrganizationColor(value);

  // Closed while disabled, so a submitting form can't leave it hanging open.
  const open = isOpen && !disabled;

  let palette = null;
  if (open) {
    palette = h("div.color-popover", [
      h(
        "div.color-swatches",
        BRAND_COLORS.map((swatch) =>
          h("button.color-swatch", {
            key: swatch,
            type: "button",
            style: { backgroundColor: swatch },
            "aria-label": swatch,
            "aria-pressed": current?.toLowerCase() === swatch.toLowerCase(),
            title: swatch,
            onClick: () => onChange(swatch),
          })
        )
      ),
      h("div.color-popover-actions", [
        h(
          Button,
          {
            small: true,
            minimal: true,
            disabled: value === "",
            onClick: () => onChange(""),
          },
          "Clear"
        ),
        h(
          Button,
          { small: true, intent: "primary", onClick: () => setIsOpen(false) },
          "OK"
        ),
      ]),
    ]);
  }

  return h("div.color-control", [
    h("button.color-trigger", {
      type: "button",
      disabled,
      "aria-label": "Choose brand color",
      "aria-expanded": open,
      title: "Choose brand color",
      style: { backgroundColor: current ?? "transparent" },
      onClick: () => setIsOpen(!isOpen),
    }),
    palette,
  ]);
}
