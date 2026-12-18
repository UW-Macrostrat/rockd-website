/**
 * Sending checkins to StraboSpot, and keeping this browser's record of how
 * each one stands there: when it was last synced (to spot a later edit) and
 * which of its photos didn't make it. Shared by the StraboSpot page (its sends
 * and Resync all) and a checkin's own page (its Resync button).
 */
import { getStoredRockdToken } from "~/components/auth";
// The API module alone, not the editor's whole barrel (EXIF, drafts, sync)
import { fetchCheckin } from "~/checkin-editor/api";
import {
  editedSinceSync,
  getStoredPhotoFailures,
  getStoredSyncedAt,
  saveStoredPhotoFailures,
  saveStoredSyncedAt,
} from "./strabospot-integration";
import { sendCheckinsToStrabospot } from "./strabospot-spot-update";

export interface SyncResult {
  sentIds: number[];
  imageFailedIds: number[];
  failedCheckins: Array<{ checkinId: number; message: string }>;
  /** Where they went, when not to Rockd's own dataset */
  datasetId?: number;
}

/** True for a checkin in StraboSpot that was edited in Rockd since its last
 * sync from this browser, or some of whose photos never made it */
export function needsResync(
  checkin: {
    checkin_id: number;
    spot_id?: number | null;
    updated?: string | null;
    origin?: string | null;
  },
  syncedAt: Record<string, string> = getStoredSyncedAt(),
  photoFailures = getStoredPhotoFailures()
): boolean {
  if (checkin.spot_id == null) return false;
  const id = checkin.checkin_id;
  return (
    editedSinceSync(checkin, syncedAt[String(id)]) || photoFailures.has(id)
  );
}

/** Why a checkin needs resyncing, for a tooltip */
export function resyncReason(
  checkinId: number,
  photoFailures = getStoredPhotoFailures()
): string {
  const failed = photoFailures.get(checkinId);
  if (failed !== undefined) return `${photoFailureLabel(failed)}: resync it`;
  return "Edited since it was last in sync with StraboSpot: resync it";
}

export function photoFailureLabel(photoIds: number[] | null) {
  if (photoIds == null) return "Its photos didn't sync";
  if (photoIds.length === 1) return "1 photo didn't sync";
  return `${photoIds.length} photos didn't sync`;
}

/** Sends checkins to StraboSpot (new or again), then records which lost
 * photos on the way and when each that went through was synced. Throws when
 * none went through. */
export async function syncCheckins(checkins: any[]): Promise<SyncResult> {
  const rockdToken = getStoredRockdToken();
  if (!rockdToken) {
    throw new Error("Not logged in to Rockd. Please log in and try again.");
  }

  // Sends to StraboSpot and persists spot_id to the Rockd DB in one step.
  const response = await sendCheckinsToStrabospot(checkins, rockdToken);

  const sentIds: number[] = (response?.sentCheckinIds ?? []).map(Number);
  const imageFailedIds: number[] = (response?.imageFailedCheckinIds ?? []).map(
    Number
  );
  const failedCheckins = response?.failedCheckins ?? [];
  if (sentIds.length === 0 && failedCheckins.length > 0) {
    throw new Error(
      failedCheckins
        .map((f) => `Checkin ${f.checkinId}: ${f.message}`)
        .join("\n")
    );
  }

  recordPhotoFailures(sentIds, response, imageFailedIds);
  await recordSyncTimes(sentIds, rockdToken);

  return {
    sentIds,
    imageFailedIds,
    failedCheckins,
    datasetId: response?.datasetId,
  };
}

/** A checkin sent cleanly clears its old photo failure; one whose photos
 * failed (again) records exactly which (null: all of them). An api-v3 without
 * per-photo results names only the checkins; those are recorded as "all
 * photos still to go". */
function recordPhotoFailures(
  sentIds: number[],
  response: any,
  imageFailedIds: number[]
) {
  let imageFailures = response?.imageFailures;
  if (!Array.isArray(imageFailures)) {
    imageFailures = imageFailedIds.map((checkinId) => ({
      checkinId,
      photoIds: null,
    }));
  }
  const next = getStoredPhotoFailures();
  for (const id of sentIds) next.delete(id);
  for (const failure of imageFailures) {
    let photoIds: number[] | null = null;
    if (Array.isArray(failure.photoIds)) {
      photoIds = failure.photoIds.map(Number);
    }
    next.set(Number(failure.checkinId), photoIds);
  }
  saveStoredPhotoFailures(next);
}

/** Records each sent checkin's `updated` as Rockd now reports it (the sync
 * just set it), so a later edit shows as needing a resync */
async function recordSyncTimes(checkinIds: number[], rockdToken: string) {
  const fresh = await Promise.all(
    checkinIds.map((id) => fetchCheckin(id, rockdToken).catch(() => null))
  );
  const next = getStoredSyncedAt();
  for (const checkin of fresh) {
    if (checkin?.updated != null) {
      next[String(checkin.checkin_id)] = checkin.updated;
    }
  }
  saveStoredSyncedAt(next);
}
