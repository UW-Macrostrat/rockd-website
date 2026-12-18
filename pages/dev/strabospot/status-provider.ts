import type {
  FetchDataParams,
  FetchDataResult,
  TableDataProvider,
} from "@macrostrat/data-sheet";
import { type RefObject, useMemo, useRef } from "react";
import {
  type Checkin,
  createCheckinProvider,
  type FeedContext,
  feedQuery,
  fetchWindow,
  RowSet,
} from "~/components/checkin-feed";

/** A checkin's place in the StraboSpot sync, from its own fields: not sent
 * yet, sent from Rockd, or created in StraboSpot */
export type SyncStatus = "unsent" | "sent" | "strabospot";

/** Which checkins each tab shows. `sentIds` are those sent from this page
 * since the list was read, whose rows still lack their `spot_id`. */
function hasStatus(
  checkin: Checkin,
  status: SyncStatus | null,
  sentIds: Set<number>
): boolean {
  if (status == null) return true;
  if (status === "strabospot") return checkin.origin === "Strabospot";
  const sent = checkin.spot_id != null || sentIds.has(checkin.checkin_id);
  if (status === "sent") return sent && checkin.origin !== "Strabospot";
  return !sent;
}

// The route's own cap. The first read is small so the first cards come
// quickly; each later one doubles, up to the cap.
const FIRST_READ = 50;
const MAX_READ = 200;

/** One search's rows, read from the route in order only as far as a tab has
 * needed, and shared by every tab: switching tabs filters what is already
 * here and reads on only for rows it hasn't reached. */
class FeedReader {
  readonly rows = new RowSet();
  done = false;
  // Rows the route has sent, which is what the next offset is measured in
  // (the RowSet drops the repeats a checkin added mid-read causes)
  private fetched = 0;
  private reads = 0;
  // One read at a time, since each starts where the last ended
  private pending: Promise<void> | null = null;

  constructor(private readonly params: Record<string, string>) {}

  /** Reads on until `enough` holds or the route runs out of rows */
  async readUntil(enough: () => boolean) {
    while (!this.done && !enough()) {
      this.pending ??= this.readNext().finally(() => (this.pending = null));
      await this.pending;
    }
  }

  private async readNext() {
    const size = Math.min(MAX_READ, FIRST_READ * 2 ** this.reads);
    // Not tied to one window's signal: the rows are kept for every tab
    const rows = await fetchWindow(this.params, this.fetched, size);
    this.reads += 1;
    this.fetched += rows.length;
    this.rows.addAll(rows);
    if (rows.length < size) this.done = true;
  }
}

/**
 * The StraboSpot page's source of rows for `CheckinFeedPanel`, one per tab.
 * The route can't filter by sync status, so the page reads the user's
 * checkins once per search and every tab filters them, reading on only as far
 * as the windows it shows need. The readers outlive a tab change, so going
 * back to a tab, or to one whose rows were already read, makes no request.
 */
export function useStatusProvider(
  status: SyncStatus | null,
  sentIds: Set<number>
): typeof createCheckinProvider {
  // Read when filtering, so a checkin sent on this page leaves Not synced at
  // the next window or tab change without the list being read again
  const sentIdsRef = useRef(sentIds);
  sentIdsRef.current = sentIds;
  const readers = useRef(new Map<string, FeedReader>());

  return useMemo(
    () => (feed: FeedContext, onError?: (error: Error) => void) =>
      createStatusProvider(readers.current, feed, onError, (checkin) =>
        hasStatus(checkin, status, sentIdsRef.current)
      ),
    [status]
  );
}

function createStatusProvider(
  readers: Map<string, FeedReader>,
  feed: FeedContext,
  onError: ((error: Error) => void) | undefined,
  matches: (checkin: Checkin) => boolean
): TableDataProvider<Checkin> {
  return {
    identity: (row) => row.checkin_id,
    async fetchData({
      offset,
      limit,
      sorts,
      filters,
      signal,
    }: FetchDataParams): Promise<FetchDataResult<Checkin>> {
      const params = feedQuery(feed, sorts, filters);
      if (params == null) return { rows: [], totalCount: 0 };
      const reader = readerFor(readers, params);

      const matching = () => reader.rows.rows.filter(matches);
      const end = offset + limit;
      try {
        await reader.readUntil(() => matching().length >= end);
      } catch (error) {
        // Reported, and the window ends short, as the feed's own provider
        // does: a rejection would have the panel ask again in a loop
        onError?.(error as Error);
      }
      // The panel cancelled this window (a new search or tab); the rows read
      // meanwhile stay with the reader
      signal?.throwIfAborted();
      return { rows: matching().slice(offset, end) };
    },
  };
}

function readerFor(
  readers: Map<string, FeedReader>,
  params: Record<string, string>
) {
  const key = new URLSearchParams(params).toString();
  let reader = readers.get(key);
  if (reader == null) {
    reader = new FeedReader(params);
    readers.set(key, reader);
  }
  return reader;
}
