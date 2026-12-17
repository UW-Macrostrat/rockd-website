export class OrganizationAPIError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "OrganizationAPIError";
    this.status = status;
  }
}

/** What to tell the user about a failed organization request: the API's own
 * message when it sent one, otherwise the fallback. */
export function errorMessage(
  caught: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (caught instanceof OrganizationAPIError) return caught.message;
  return fallback;
}
