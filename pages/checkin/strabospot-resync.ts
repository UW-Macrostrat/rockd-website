import { Button } from "@blueprintjs/core";
import hyper from "@macrostrat/hyper";
import { useEffect, useState } from "react";
import { getStoredRockdToken } from "~/components/auth";
import { useInStrabospot } from "~/components/checkin-feed/checkin-card-parts";
// The API module alone, not the editor's whole barrel (EXIF, drafts, sync)
import { fetchCheckin } from "~/checkin-editor/api";
import {
  needsResync,
  resyncReason,
  syncCheckins,
} from "../dev/strabospot/strabospot-sync";
import styles from "./main.module.sass";

const h = hyper.styled(styles);

type ResyncState = "idle" | "syncing" | "done";

/** A checkin's Resync, beside its StraboSpot link: shown to its owner, once
 * linked, when the card's ⚠ would show (edited since its last sync from this
 * browser, or photos that didn't make it). Sends the checkin as Rockd has it
 * now, as the StraboSpot page's resync does. */
export function StrabospotResync({ checkin }: { checkin: any }) {
  const inStrabospot = useInStrabospot(checkin);
  const id = checkin.checkin_id;
  // This browser's sync record is in its storage, so it's read once mounted
  const [needed, setNeeded] = useState(false);
  const [state, setState] = useState<ResyncState>("idle");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setNeeded(needsResync(checkin)), [checkin]);

  async function resync() {
    setState("syncing");
    setError(null);
    try {
      // As Rockd has it now, private details included
      const fresh = await fetchCheckin(id, getStoredRockdToken());
      const result = await syncCheckins([fresh ?? checkin]);
      if (result.sentIds.length === 0) throw new Error("It wasn't sent.");
      // Photos that didn't make it keep it needing a resync
      const stillNeeded = result.imageFailedIds.includes(id);
      setNeeded(stillNeeded);
      if (stillNeeded) setError(resyncReason(id));
      setState("done");
    } catch (err: any) {
      setError(err?.message ?? "Couldn't resync it.");
      setState("idle");
    }
  }

  if (!inStrabospot) return null;

  let done = null;
  if (state === "done" && !needed) {
    done = h("span.resync-done", { key: "done" }, "✓ Resynced");
  }
  let button = null;
  if (needed) {
    button = h(
      Button,
      {
        key: "resync",
        icon: "refresh",
        intent: "warning",
        small: true,
        loading: state === "syncing",
        title: resyncReason(id),
        onClick: resync,
      },
      "Resync"
    );
  }
  let message = null;
  if (error != null) {
    message = h("span.resync-error", { key: "error", title: error }, error);
  }
  if (done == null && button == null && message == null) return null;

  return h("span.strabospot-resync", [message, button, done]);
}
