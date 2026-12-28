const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Crockford base32 as typed: any case, and i, l, o read as digits by the API
const SHORT_ID = /^[0-9a-z]{8,16}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export function isLegacyId(value: string): boolean {
  return /^\d+$/.test(value);
}

export function isShortId(value: string): boolean {
  return SHORT_ID.test(value) && !isLegacyId(value);
}

interface CheckinIdentity {
  checkin_id: number;
  short_id?: string | null;
  uuid?: string | null;
}

// An API without short ids still returns integers, so links fall back to them.
export function checkinPath(checkin: CheckinIdentity): string {
  return `/checkin/${checkin.short_id ?? checkin.checkin_id}`;
}
