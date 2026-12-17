/**
 * Sends an edited checkin back to the StraboSpot spot it came from.
 *
 * A Rockd checkin's spot takes the checkin's id, so the sync route creates and
 * updates it by that id. A checkin created in StraboSpot has a spot of its own
 * already (`spot_id`), in one of the user's own datasets, so it's updated here
 * instead: the spot is read, the parts Rockd holds are replaced, and it's saved
 * under the same id, in the same dataset. The sync route would make a second
 * spot, and point the checkin at that one.
 */
import { macrostratApiURL } from "~/settings";
import {
  errorMessage,
  getStoredStrabospotAuth,
  parseJsonResponse,
  resyncStrabospotPhotos,
  sendCheckinsToStrabospotDataset,
} from "./strabospot-integration";

const STRABOSPOT_API = "https://strabospot.org/jwtdb";
const CHECKIN_TO_SPOT_ENDPOINT = `${macrostratApiURL}/api/v3/dev/convert/field-site?in=checkin&out=spot&bulk=false`;

interface ImageFailure {
  checkinId: number;
  photoIds: number[] | null;
}

/** True for a checkin whose spot was made in StraboSpot: a spot sent from
 * Rockd has the checkin's own id */
export function hasOwnSpot(checkin: any): boolean {
  return (
    checkin.spot_id != null &&
    Number(checkin.spot_id) !== Number(checkin.checkin_id)
  );
}

/**
 * Sends checkins to StraboSpot, each to the right spot: Rockd's through the
 * sync route, StraboSpot's own by updating the spot they came from. Returns
 * the sync route's result, covering both, with the `datasetId` updated when
 * it's one of the user's own rather than Rockd's.
 */
export async function sendCheckinsToStrabospot(
  checkins: any[],
  rockdToken: string
) {
  const fromStrabospot = checkins.filter(hasOwnSpot);
  const fromRockd = checkins.filter((c) => !hasOwnSpot(c));
  if (fromStrabospot.length === 0) {
    return await sendCheckinsToStrabospotDataset(fromRockd, rockdToken);
  }

  let synced: any = {};
  if (fromRockd.length > 0) {
    synced = await sendCheckinsToStrabospotDataset(fromRockd, rockdToken);
  }
  const sentCheckinIds: number[] = [...(synced.sentCheckinIds ?? [])];
  const failedCheckins = [...(synced.failedCheckins ?? [])];
  const imageFailures: ImageFailure[] = [
    ...(synced.imageFailures ??
      (synced.imageFailedCheckinIds ?? []).map((checkinId: number) => ({
        checkinId,
        photoIds: null,
      }))),
  ];

  // The datasets updated, for a link to the result
  const datasetIds = new Set<number>();

  // One at a time, as the sync route goes
  for (const checkin of fromStrabospot) {
    const checkinId = Number(checkin.checkin_id);
    try {
      datasetIds.add(await updateSpot(checkin));
    } catch (err: any) {
      const message = err?.message ?? "Couldn't update its spot.";
      failedCheckins.push({ checkinId, message });
      continue;
    }
    sentCheckinIds.push(checkinId);
    const failure = await uploadPhotos(checkinId, rockdToken);
    if (failure != null) imageFailures.push(failure);
  }

  let datasetId: number | undefined = undefined;
  if (fromRockd.length === 0 && datasetIds.size === 1) {
    datasetId = [...datasetIds][0];
  }

  return {
    success: failedCheckins.length === 0,
    sentCheckinIds,
    imageFailedCheckinIds: imageFailures.map((f) => f.checkinId),
    imageFailures,
    failedCheckins,
    datasetId,
  };
}

/** Uploads a checkin's photos, returning those that didn't make it, if any */
async function uploadPhotos(
  checkinId: number,
  rockdToken: string
): Promise<ImageFailure | null> {
  try {
    const result = await resyncStrabospotPhotos(checkinId, null, rockdToken);
    if (result.failed_photos.length === 0) return null;
    const photoIds = result.failed_photos.map((f) => f.photo_id);
    return { checkinId, photoIds };
  } catch {
    // Failed before any photo was tried: all of them are still to go
    return { checkinId, photoIds: null };
  }
}

/** Updates the spot a checkin came from, returning its dataset */
async function updateSpot(checkin: any): Promise<number> {
  const spotId = Number(checkin.spot_id);
  const spot = await strabospotRequest(`feature/${spotId}`);
  if (spot?.properties == null) {
    throw new Error(`Spot ${spotId} wasn't found in StraboSpot.`);
  }
  const datasetId = await findDataset(spotId);
  const edited = await checkinToSpot(checkin);
  await strabospotRequest(
    `datasetsinglespot/${datasetId}`,
    mergeSpot(spot, edited, spotId)
  );
  return datasetId;
}

/** The spot with what Rockd holds replaced (its name, place, photos and
 * strike and dip), and everything else in it (samples, lines, tags, its own
 * date) as it was. An image or measurement the checkin still has keeps the
 * details StraboSpot had for it. */
export function mergeSpot(spot: any, edited: any, spotId: number) {
  // `self` is the reply's link to the spot, not part of it
  const { self, ...kept } = spot.properties;
  const orientations = list(kept.orientation_data);

  return {
    type: "Feature",
    geometry: edited.geometry,
    properties: {
      ...kept,
      id: spotId,
      name: edited.properties.name,
      modified_timestamp: edited.properties.modified_timestamp,
      images: mergeImages(list(kept.images), edited.properties.images),
      orientation_data: [
        ...edited.properties.orientation_data.map((plane: any) =>
          mergePlane(orientations, plane)
        ),
        ...orientations.filter((o) => !isStrikeDip(o)),
      ],
    },
  };
}

/** The checkin's photos, as the spot's images. A checkin with none leaves the
 * spot's alone: its own photo can't be removed in Rockd, so it never had one,
 * and the spot's images were never sent. */
function mergeImages(existing: any[], photos: any[]): any[] {
  if (photos.length === 0) return existing;
  return photos.map(
    (photo) => existing.find((i) => Number(i.id) === Number(photo.id)) ?? photo
  );
}

/** A measurement Rockd holds: a plane with both strike and dip */
function isStrikeDip(orientation: any): boolean {
  const type = orientation.type ?? orientation.orientation_type;
  return (
    type === "planar_orientation" &&
    orientation.strike != null &&
    orientation.dip != null
  );
}

/** A checkin's plane, with the details (label, feature type) the spot had for
 * the one with its strike and dip */
function mergePlane(orientations: any[], plane: any) {
  const existing = orientations.find(
    (o) =>
      isStrikeDip(o) &&
      Number(o.strike) === Number(plane.strike) &&
      Number(o.dip) === Number(plane.dip)
  );
  if (existing == null) return plane;
  const dip_direction = plane.dip_direction ?? existing.dip_direction;
  return { ...existing, dip_direction };
}

function list(value: any): any[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item != null);
}

async function checkinToSpot(checkin: any) {
  const res = await fetch(CHECKIN_TO_SPOT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(checkin),
  });
  const body = await parseJsonResponse(res);
  if (!res.ok) throw new Error(errorMessage(body));
  return body;
}

// Where each spot was found, so a second resync doesn't search again
const spotDatasets = new Map<number, number>();

/** The dataset a spot is in. Saving a spot takes one, and a spot's own reply
 * doesn't name it, so the user's datasets are searched. */
async function findDataset(spotId: number): Promise<number> {
  const known = spotDatasets.get(spotId);
  if (known != null) return known;

  const { datasets } = (await strabospotRequest("myDatasets")) ?? {};
  for (const dataset of list(datasets)) {
    const spots = await strabospotRequest(`datasetSpots/${dataset.id}`);
    const found = list(spots?.features).some(
      (f) => Number(f.properties?.id) === spotId
    );
    if (found) {
      spotDatasets.set(spotId, dataset.id);
      return dataset.id;
    }
  }
  throw new Error(`Spot ${spotId} isn't in any of your StraboSpot datasets.`);
}

/** A request to StraboSpot as the linked user: a GET, or a POST with a body */
async function strabospotRequest(path: string, body?: unknown) {
  const auth = getStoredStrabospotAuth();
  if (auth?.accessToken == null) {
    throw new Error("StraboSpot is not linked. Missing access token.");
  }
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${auth.accessToken}`,
  };
  const request: RequestInit = { headers };
  if (body !== undefined) {
    request.method = "POST";
    request.body = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${STRABOSPOT_API}/${path}`, request);
  const reply = await parseJsonResponse(res);
  if (!res.ok) throw new Error(`StraboSpot: ${errorMessage(reply)}`);
  return reply;
}
