// Whether this browser is linked to StraboSpot, for every page that shows a
// checkin: its StraboSpot links appear only while it is. The login itself is
// made and refreshed on /dev/strabospot; this reads what that page stored.
// Shared through jotai's default store, as the Rockd login is (`./rockd-auth`).

import { useEffect } from "react";
import { atom, getDefaultStore, useAtomValue } from "jotai";

export const STRABOSPOT_AUTH_STORAGE_KEY = "strabospot-auth";

/** A single spot in StraboSpot, by its id (the checkin's `spot_id`). Needs no
 * lookup: StraboSpot's dataset page takes the spot itself. */
export function getStrabospotSpotURL(spotId: number | string): string {
  return `https://strabospot.org/StraboFieldDatasetDetail/?spot_id=${spotId}`;
}

// Unknown (false) until read in the browser, so the server render and the
// first client render agree
const linkedAtom = atom<boolean>(false);

function readLinked(): boolean {
  try {
    const raw = localStorage.getItem(STRABOSPOT_AUTH_STORAGE_KEY);
    const auth = JSON.parse(raw ?? "null");
    return auth?.accessToken != null && auth?.refreshToken != null;
  } catch {
    return false;
  }
}

/** Re-reads the stored StraboSpot login (after linking, unlinking, or a
 * change in another tab) into the shared state. */
export function refreshStrabospotLink() {
  getDefaultStore().set(linkedAtom, readLinked());
}

let listening = false;

export function useStrabospotLinked(): boolean {
  const linked = useAtomValue(linkedAtom, { store: getDefaultStore() });

  useEffect(() => {
    refreshStrabospotLink();
    if (listening) return;
    listening = true;
    window.addEventListener("storage", (event) => {
      if (event.key === STRABOSPOT_AUTH_STORAGE_KEY || event.key == null) {
        refreshStrabospotLink();
      }
    });
  }, []);

  return linked;
}
