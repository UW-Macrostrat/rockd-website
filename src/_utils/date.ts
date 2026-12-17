/** A date from the API as "March 12, 2019". Empty for anything absent or
 * unparseable, so a bad value drops the line rather than printing
 * "Invalid Date". */
export function formatDate(value: string | null | undefined): string {
  if (value == null) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
