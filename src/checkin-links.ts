const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

interface CheckinIdentity {
  checkin_id: number;
  uuid?: string | null;
}

// An API without uuids still returns integers, so links fall back to them.
export function checkinPath(checkin: CheckinIdentity): string {
  return `/checkin/${checkin.uuid ?? checkin.checkin_id}`;
}
