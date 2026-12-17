/**
 * Tag colours as the Rockd API reports them.
 *
 * `interval.color` and each `liths[].color` come in one of two formats: a hex
 * triplet like `#7FA056`, which is what the current app writes, and a bare
 * `127, 160, 86, 0.5` tuple left over from earlier data. Both are widespread —
 * roughly a third of observations with an interval carry the second, and so do
 * about a third of lithologies.
 *
 * The tag components parse whatever they are given as a CSS colour, and the
 * tuple is not one: it throws inside `getLuminanceAdjustedColorScheme`, which
 * with no error boundary takes down the whole page rather than one tag. So
 * anything headed for a tag goes through here first.
 */

/** True for the bare `r, g, b` / `r, g, b, a` tuple. */
function isLegacyTuple(color: string): boolean {
  return /^\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?$/.test(color);
}

/**
 * A colour a CSS parser will accept, or undefined when there is nothing usable.
 * Hex and keyword values pass through untouched; the legacy tuple becomes
 * `rgb()` / `rgba()`, which keeps the alpha and so the colour on screen.
 */
export function cssColor(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const color = value.trim();
  if (color === "") return undefined;
  if (!isLegacyTuple(color)) return color;

  const parts = color.split(",").map((part) => Number(part.trim()));
  if (parts.some((part) => !Number.isFinite(part))) return undefined;
  const fn = parts.length > 3 ? "rgba" : "rgb";
  return `${fn}(${parts.join(", ")})`;
}

/**
 * The same colour as an opaque hex triplet, dropping any alpha. For the places
 * that want a flat swatch rather than the API's half-transparent one.
 */
export function hexColor(value: unknown): string | undefined {
  const color = cssColor(value);
  if (color == null) return undefined;
  if (!color.startsWith("rgb")) return color;

  const [r, g, b] = color
    .slice(color.indexOf("(") + 1, -1)
    .split(",")
    .map((part) => Number(part.trim()));
  const byte = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}
