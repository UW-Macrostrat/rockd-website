import {
  AnchorButton,
  Button,
  ButtonGroup,
  Callout,
  Card,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  Icon,
  NonIdealState,
  Spinner,
} from "@blueprintjs/core";
import { createMasonryScrollBody } from "@macrostrat/data-sheet";
import hyper from "@macrostrat/hyper";
import { useAtom } from "jotai";
import { createContext, type ReactNode, useContext, useState } from "react";
import { atomWithSearchParam } from "~/_utils/url-atoms";
import { Footer } from "~/components";
import {
  type Checkin,
  CheckinCardBody,
  CheckinFeedPanel,
  createCheckinCard,
  SyncMark,
  FeedLoadProgress,
} from "~/components/checkin-feed";
import { type SyncStatus, useStatusProvider } from "./status-provider";
import {
  editedSinceSync,
  getStoredPhotoFailures,
  getStoredSyncedAt,
  getStrabospotFieldDataURL,
  type PhotoFailures,
  resyncStrabospotPhotos,
  ROCKD_GREEN,
  saveStoredPhotoFailures,
  STRABOSPOT_LOGO_URL,
} from "./strabospot-integration";
import { resyncReason, syncCheckins } from "./strabospot-sync";
import { getStoredRockdToken } from "~/components/auth";
import dialogStyles from "./send-results-dialog.module.sass";
import pageStyles from "./strabospot-page.module.sass";

// The results dialog's own classes
const s = hyper.styled(dialogStyles);
// The page's list, toolbar and cards
const h = hyper.styled(pageStyles);

/** The cards, several to a row as on /dev/feed: a masonry, so cards of
 * different heights pack without gaps and paging only adds to the bottom */
const CardMasonry = createMasonryScrollBody({
  columns: 3,
  minColumnWidth: 320,
});

/** The status tabs: every checkin, or those of one sync status */
const STATUS_TABS: { status: SyncStatus | null; label: string }[] = [
  { status: null, label: "All" },
  { status: "unsent", label: "Not synced" },
  { status: "resync", label: "Resync" },
];

/** The tab shown, in the URL (`?status=`), so each is a link */
const statusParamAtom = atomWithSearchParam("status");

function useStatusTab(): [SyncStatus | null, (s: SyncStatus | null) => void] {
  const [param, setParam] = useAtom(statusParamAtom);
  const tab = STATUS_TABS.find((t) => t.status != null && t.status === param);
  return [tab?.status ?? null, setParam];
}

// A selected card's outline, in the Rockd icon's greens: its darker outline
// green, so a thin line still shows on a white card, with a sage glow inside
const selectedOverlayStyle = {
  position: "absolute" as const,
  inset: 0,
  border: `2px solid ${ROCKD_GREEN.dark}`,
  borderRadius: "10px",
  boxShadow: "inset 0 0 0 2px rgba(147, 179, 152, 0.3)",
  pointerEvents: "none" as const,
};

/** What each card needs to know about the selection, from the list around it */
interface StrabospotSelection {
  isSynced: boolean;
  selectionMode: boolean;
  selected: Map<number, Checkin>;
  sentIds: Set<number>;
  /** Sent checkins some of whose photos didn't reach StraboSpot */
  photoFailures: PhotoFailures;
  /** Sending to StraboSpot just now */
  isSending: boolean;
  /** Resyncs everything the Resync tab lists */
  resyncAll: () => void;
  toggle(checkin: Checkin): void;
  /** In StraboSpot but out of date there: edited since, or photos missing */
  needsResync(checkin: Checkin): boolean;
}

const SelectionContext = createContext<StrabospotSelection | null>(null);

function useSelection(): StrabospotSelection {
  const selection = useContext(SelectionContext);
  if (selection == null) throw new Error("Missing StraboSpot selection");
  return selection;
}

/** A checkin counts as sent once the Rockd DB has its `spot_id`, or once it
 * was sent during this session (so the badge appears without a refetch). */
function isSent(checkin: Checkin, sentIds: Set<number>): boolean {
  return checkin.spot_id != null || sentIds.has(checkin.checkin_id);
}

/**
 * The StraboSpot page's body: the signed-in user's checkins as cards in the
 * feed's grid (search, sort, infinite scroll), with tabs for each sync status
 * and, once the account is linked, a selection mode for sending them to
 * StraboSpot. Its toolbar carries the page's link control. A sent checkin can be
 * selected and sent again to carry an edit: StraboSpot updates the spot (same
 * checkin_id and spot_id) and its photos in place. Photos that failed are
 * remembered by id and resynced on their own, without resending the rest.
 */
export function StrabospotCheckins({
  isStrabospotSynced,
  isCheckingLink,
  personId,
  linkControl,
  onLink,
}: {
  isStrabospotSynced: boolean;
  /** Still finding out whether StraboSpot is linked */
  isCheckingLink: boolean;
  personId: number | null;
  /** The StraboSpot logo and Link to Strabospot button, shown here until
   * linked (the page shows it by the account once linked) */
  linkControl: ReactNode;
  /** Starts linking StraboSpot, from the prompt on tabs that need it */
  onLink: () => void;
}) {
  const [status, setStatus] = useStatusTab();
  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Map<number, Checkin>>(new Map());
  const [localSentIds, setLocalSentIds] = useState<Set<number>>(new Set());
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [lastSentCount, setLastSentCount] = useState<number | null>(null);
  // Where the last send went, when not to Rockd's own dataset
  const [lastDatasetId, setLastDatasetId] = useState<number | undefined>();
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [lastImageFailedIds, setLastImageFailedIds] = useState<number[]>([]);
  const [lastFailedCheckins, setLastFailedCheckins] = useState<
    Array<{ checkinId: number; message: string }>
  >([]);
  // The photos that didn't make it, by checkin; kept across reloads, so the
  // page can still offer to resync them
  const [photoFailures, setPhotoFailures] = useState<PhotoFailures>(() =>
    getStoredPhotoFailures()
  );
  const [resyncingIds, setResyncingIds] = useState<Set<number>>(new Set());
  // Each synced checkin's `updated` just after its sync, to spot later edits
  const [syncedAt, setSyncedAt] = useState<Record<string, string>>(() =>
    getStoredSyncedAt()
  );
  // Every checkin the tab lists, as Select all last read them
  const [tabIds, setTabIds] = useState<{
    status: SyncStatus | null;
    ids: number[];
  } | null>(null);
  const [isSelectingAll, setIsSelectingAll] = useState(false);
  // Bumped after each send, so the Resync tab drops what was just resynced
  const [syncVersion, setSyncVersion] = useState(0);

  /** In StraboSpot, but edited in Rockd since its last sync from this
   * browser, or some of its photos never made it */
  // Select all's box: checked while all of the tab's checkins are selected
  let allSelected = false;
  if (tabIds?.status === status && tabIds.ids.length > 0) {
    allSelected = tabIds.ids.every((id) => selected.has(id));
  }

  function needsResync(checkin: Checkin): boolean {
    if (!isSent(checkin, localSentIds)) return false;
    const id = checkin.checkin_id;
    return (
      editedSinceSync(checkin, syncedAt[String(id)]) || photoFailures.has(id)
    );
  }

  const { createProvider: statusProvider, allMatching } = useStatusProvider(
    status,
    { sentIds: localSentIds, needsResync }
  );

  function updatePhotoFailures(change: (next: PhotoFailures) => void) {
    setPhotoFailures((prev) => {
      const next = new Map(prev);
      change(next);
      saveStoredPhotoFailures(next);
      return next;
    });
  }

  if (personId == null) {
    return null;
  }

  /** Sends checkins to StraboSpot (new or again), then shows which went
   * through, which lost photos on the way, and which didn't go at all. */
  async function send(checkins: Checkin[]) {
    const result = await syncCheckins(checkins);
    setLastSentCount(result.sentIds.length);
    setLastImageFailedIds(result.imageFailedIds);
    setLastFailedCheckins(result.failedCheckins);
    setLastDatasetId(result.datasetId);
    setLocalSentIds((prev) => new Set([...prev, ...result.sentIds]));
    // The sync recorded both in this browser's storage
    setPhotoFailures(getStoredPhotoFailures());
    setSyncedAt(getStoredSyncedAt());
    setShowSuccessDialog(true);
    setSyncVersion((v) => v + 1);
  }

  /** Uploads only the photos of these checkins that didn't reach StraboSpot,
   * leaving their spots and the photos already there alone. A photo that
   * fails again stays recorded for the next try. */
  async function resyncPhotos(checkinIds: number[]) {
    setSendError(null);
    setResyncingIds((prev) => new Set([...prev, ...checkinIds]));
    const errors: string[] = [];
    try {
      const rockdToken = getStoredRockdToken();
      if (!rockdToken) {
        throw new Error("Not logged in to Rockd. Please log in and try again.");
      }
      // One checkin at a time, as the sync itself goes
      for (const id of checkinIds) {
        try {
          const result = await resyncStrabospotPhotos(
            id,
            photoFailures.get(id) ?? null,
            rockdToken
          );
          const stillFailed = result.failed_photos.map((f) => f.photo_id);
          updatePhotoFailures((next) => {
            if (stillFailed.length === 0) next.delete(id);
            else next.set(id, stillFailed);
          });
          for (const f of result.failed_photos) {
            errors.push(`Checkin ${id}, photo ${f.photo_id}: ${f.message}`);
          }
        } catch (err: any) {
          errors.push(`Checkin ${id}: ${err?.message ?? "resync failed"}`);
        }
      }
    } catch (err: any) {
      errors.push(err?.message ?? "Failed to resync photos.");
    } finally {
      setResyncingIds((prev) => {
        const next = new Set(prev);
        for (const id of checkinIds) next.delete(id);
        return next;
      });
    }
    if (errors.length > 0) setSendError(errors.join("\n"));
  }

  function toggle(checkin: Checkin) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(checkin.checkin_id)) {
        next.delete(checkin.checkin_id);
      } else {
        next.set(checkin.checkin_id, checkin);
      }
      return next;
    });
  }

  /** Select all: every checkin the tab lists, read to the end of the list
   * (not only the cards loaded so far); unchecked, none */
  async function toggleSelectAll() {
    setSendError(null);
    if (allSelected) {
      setSelected(new Map());
      return;
    }
    setIsSelectingAll(true);
    try {
      const rows = await allMatching();
      setTabIds({ status, ids: rows.map((row) => row.checkin_id) });
      setSelected(new Map(rows.map((row) => [row.checkin_id, row])));
    } catch (err: any) {
      setSendError(err?.message ?? "Couldn't load the checkins to select.");
    } finally {
      setIsSelectingAll(false);
    }
  }

  function startSelectionMode() {
    setSendError(null);
    setSelectionMode(true);
  }

  function cancelSelectionMode() {
    setSelectionMode(false);
    setSelected(new Map());
    setSendError(null);
  }

  /** Sends these checkins, showing progress and any error: new ones are
   * sent, already-sent ones resynced (a resync carries their edits and any
   * photos that didn't make it) */
  async function sendWithStatus(load: () => Promise<Checkin[]>) {
    setIsSending(true);
    setSendError(null);
    setLastSentCount(null);
    setLastImageFailedIds([]);
    setLastFailedCheckins([]);
    try {
      const checkins = await load();
      if (checkins.length === 0) return;
      await send(checkins);
      setSelected(new Map());
      setSelectionMode(false);
    } catch (err: any) {
      setSendError(err?.message ?? "Failed to send to StraboSpot.");
    } finally {
      setIsSending(false);
    }
  }

  // The selection
  function handleBulkSend() {
    return sendWithStatus(async () => [...selected.values()]);
  }

  // The Resync tab's Resync all: everything it lists, read to the list's end
  function resyncAll() {
    return sendWithStatus(allMatching);
  }

  let resyncCount = 0;
  for (const checkin of selected.values()) {
    if (isSent(checkin, localSentIds)) resyncCount += 1;
  }

  const photoFailedIds = [...photoFailures.keys()];
  // Offered once linked, and not while picking checkins to send
  let shownFailedIds: number[] = [];
  if (isStrabospotSynced && !selectionMode) shownFailedIds = photoFailedIds;

  const selection: StrabospotSelection = {
    isSynced: isStrabospotSynced,
    selectionMode,
    selected,
    sentIds: localSentIds,
    photoFailures,
    toggle,
    needsResync,
    isSending,
    resyncAll,
  };

  const tabs = h(StatusTabs, { status, onChange: setStatus });
  // Every tab but Not synced is about StraboSpot, so it waits for a link
  let list = h(LinkFirst, { tabs, isChecking: isCheckingLink, onLink });
  // Unlinked, the Link button sits in the prompt on those tabs, and in the
  // toolbar over Not synced's list; linked, the page shows it by the account
  let toolbarLink = null;
  if (isStrabospotSynced || status === "unsent") {
    if (!isStrabospotSynced && !isCheckingLink) toolbarLink = linkControl;
    // The Resync tab reloads after a send, dropping what's now in sync, and
    // has Resync all over its cards
    let scrollBody = CardMasonry;
    if (status === "resync") scrollBody = ResyncScrollBody;
    let providerKey = status ?? "";
    if (status === "resync") providerKey = `resync:${syncVersion}`;
    // The signed-in user's checkins only; see `CheckinFeedPanel`'s mine feed
    list = h(CheckinFeedPanel, {
      feed: {
        feedType: "mine",
        personId,
        token: getStoredRockdToken(),
      },
      // Each tab filters one shared read of the user's checkins
      createProvider: statusProvider,
      providerKey,
      itemComponent: StrabospotCheckinCard,
      scrollBody,
      contentFooter: h(ListFooter),
      // The list is the page, so a search is a link
      syncURL: true,
      className: "list-panel",
      toolbarEnd: tabs,
    });
  }

  // Once linked (or while that's checked): Select checkins, then the
  // StraboSpot logo and Linked, in a row over the list's right edge
  // While selecting, Not synced and Resync can select everything they list
  let selectAll = null;
  if (status === "resync" || status === "unsent") {
    selectAll = {
      checked: allSelected,
      indeterminate: selected.size > 0 && !allSelected,
      loading: isSelectingAll,
      onChange: toggleSelectAll,
    };
  }
  let accountRow = null;
  if (isStrabospotSynced || isCheckingLink) {
    accountRow = h(
      "div.account-row",
      { key: "account" },
      h("div.account-row-content", [
        h.if(isStrabospotSynced)(SelectionControls, {
          selectionMode,
          selectedCount: selected.size,
          resyncCount,
          isSending,
          onStart: startSelectionMode,
          selectAll,
          onSend: handleBulkSend,
          onCancel: cancelSelectionMode,
        }),
        h("div.link-control", { key: "link" }, linkControl),
      ])
    );
  }

  return h(SelectionContext.Provider, { value: selection }, [
    accountRow,
    h.if(toolbarLink != null)("div.toolbar", { key: "toolbar" }, toolbarLink),
    h(Notices, {
      key: "notices",
      photoFailedIds: shownFailedIds,
      sendError,
      isResyncingFailures: resyncingIds.size > 0,
      onResyncFailures: () => resyncPhotos(photoFailedIds),
    }),
    h("div.list", { key: "list" }, list),
    h(SendResultsDialog, {
      key: "dialog",
      isOpen: showSuccessDialog,
      onClose: () => setShowSuccessDialog(false),
      sentCount: lastSentCount,
      imageFailedIds: lastImageFailedIds,
      failedCheckins: lastFailedCheckins,
      datasetId: lastDatasetId,
    }),
  ]);
}

/** A tab that needs StraboSpot linked, before it is: the tabs, so Not synced is
 * still a click away, and a prompt under the StraboSpot logo with a large
 * Link button (a spinner while the link is checked) */
function LinkFirst({
  tabs,
  isChecking,
  onLink,
}: {
  tabs: ReactNode;
  isChecking: boolean;
  onLink: () => void;
}) {
  let body = h(NonIdealState, {
    icon: h("img.link-first-logo", { src: STRABOSPOT_LOGO_URL, alt: "" }),
    title: "Link to StraboSpot first",
    description:
      "Link your StraboSpot account to see these checkins and their StraboSpot status. Not synced shows the checkins you haven't sent yet.",
    action: h(
      Button,
      {
        className: "link-first-button",
        icon: h(Icon, { icon: "link", size: 20 }),
        size: "large",
        outlined: true,
        onClick: onLink,
      },
      "Link to Strabospot"
    ),
  });
  if (isChecking) {
    body = h(Spinner, { size: 30 });
  }
  return h("div.link-first", [
    h("div.link-first-tabs", tabs),
    h("div.link-first-body", body),
  ]);
}

/** Every checkin, or those of one sync status. The site's outlined grey
 * buttons, small to match Sort beside them, as /dev/feed's tabs are */
function StatusTabs({
  status,
  onChange,
}: {
  status: SyncStatus | null;
  onChange: (status: SyncStatus | null) => void;
}) {
  return h(
    ButtonGroup,
    { outlined: true },
    STATUS_TABS.map((tab) =>
      h(
        Button,
        {
          key: tab.label,
          active: tab.status === status,
          outlined: true,
          small: true,
          onClick: () => onChange(tab.status),
        },
        tab.label
      )
    )
  );
}

/** The end of the list: its load state, then the site footer */
function ListFooter() {
  return h("div.list-footer", [
    h(FeedLoadProgress),
    h(Footer, { className: "page-footer" }),
  ]);
}

/** A checkin in the list. Outside selection mode a click opens the checkin;
 * in it, a click selects the checkin — to send it, or to send an edited one
 * again. Its sync status sits in a row under the byline, across from its
 * organization, so every card lines the two up the same way. */
function StrabospotCheckinContent({ data }: { data: Checkin }) {
  const selection = useSelection();
  const id = data.checkin_id;
  const sent = isSent(data, selection.sentIds);
  const selectable = selection.selectionMode;
  const isSelected = selectable && selection.selected.has(id);

  let onActivate = () => window.location.assign(`/checkin/${id}`);
  if (selectable) {
    onActivate = () => selection.toggle(data);
  }

  // Its StraboSpot mark, once linked, at the header's end: ⚠ when it needs
  // resyncing (the Resync tab lists those), a green ✓ when it's in StraboSpot
  // and current. Its links are on the checkin's own page.
  let status = null;
  if (selection.isSynced && selection.needsResync(data)) {
    status = h(SyncMark, {
      kind: "resync",
      title: resyncReason(data.checkin_id, selection.photoFailures),
    });
  } else if (selection.isSynced && sent) {
    let title = "Sent to StraboSpot";
    if (data.origin === "Strabospot") title = "Created in StraboSpot";
    status = h(SyncMark, { kind: "synced", title });
  }

  // The photo's "View checkin" hover, except while a click selects the card
  let photoHover = true;
  if (selectable) photoHover = false;

  return h(
    CheckinCardBody,
    { data, onActivate, summary: { status, photoHover } },
    [h.if(isSelected)("div", { key: "selected", style: selectedOverlayStyle })]
  );
}

const StrabospotCheckinCard = createCheckinCard(StrabospotCheckinContent);

/** The Resync tab's cards, under a row of their own with Resync all, which
 * sends every checkin the tab lists (not only those loaded so far). In the
 * list's scroll, so it lines up with the cards and scrolls away with them. */
function ResyncScrollBody(props: any) {
  const { isSending, selectionMode, resyncAll } = useSelection();
  return h([
    h("div.resync-all-row", { key: "resync-all" }, [
      h(
        "span.resync-all-note",
        "Edited since their last sync, or missing photos in StraboSpot"
      ),
      h(
        Button,
        {
          icon: "refresh",
          intent: "warning",
          loading: isSending,
          disabled: selectionMode,
          onClick: resyncAll,
        },
        "Resync all"
      ),
    ]),
    h(CardMasonry, { key: "cards", ...props }),
  ]);
}

/** Select checkins, or while selecting: how many, Send and Cancel */
interface SelectAllProps {
  checked: boolean;
  indeterminate: boolean;
  /** Reading the rest of the list to select it */
  loading: boolean;
  onChange: () => void;
}

function SelectionControls({
  selectionMode,
  selectedCount,
  resyncCount,
  isSending,
  onStart,
  selectAll,
  onSend,
  onCancel,
}: {
  selectionMode: boolean;
  selectedCount: number;
  resyncCount: number;
  isSending: boolean;
  onStart: () => void;
  /** On tabs that can select all they list */
  selectAll: SelectAllProps | null;
  onSend: () => void;
  onCancel: () => void;
}) {
  if (!selectionMode) {
    return h("div.selection", [
      h(
        Button,
        { key: "start", icon: "multi-select", onClick: onStart },
        "Select checkins"
      ),
    ]);
  }

  let selectedLabel = `${selectedCount} selected`;
  if (resyncCount > 0) {
    selectedLabel += ` (${resyncCount} already sent, to update)`;
  }

  let selectAllBox = null;
  if (selectAll != null) {
    selectAllBox = h(Checkbox, {
      key: "all",
      className: "select-all",
      label: "Select all",
      checked: selectAll.checked,
      indeterminate: selectAll.indeterminate,
      disabled: isSending || selectAll.loading,
      onChange: selectAll.onChange,
    });
  }

  return h("div.selection", [
    selectAllBox,
    h("span.subtle", { key: "count" }, selectedLabel),
    h(
      Button,
      {
        key: "send",
        intent: "primary",
        icon: "send-message",
        disabled: selectedCount === 0 || isSending,
        loading: isSending,
        onClick: onSend,
      },
      "Send to Strabospot"
    ),
    h(
      Button,
      { key: "cancel", minimal: true, disabled: isSending, onClick: onCancel },
      "Cancel"
    ),
  ]);
}

/** Under the toolbar: photos that didn't sync (remembered across reloads,
 * with one button to send them again), and why the last send failed */
function Notices({
  photoFailedIds,
  sendError,
  isResyncingFailures,
  onResyncFailures,
}: {
  photoFailedIds: number[];
  sendError: string | null;
  isResyncingFailures: boolean;
  onResyncFailures: () => void;
}) {
  if (photoFailedIds.length === 0 && sendError == null) return null;

  let failuresLabel = `${photoFailedIds.length} checkins have photos that didn't sync to StraboSpot.`;
  if (photoFailedIds.length === 1) {
    failuresLabel = "1 checkin has photos that didn't sync to StraboSpot.";
  }

  return h("div.notices", [
    h.if(photoFailedIds.length > 0)(
      Callout,
      { key: "photos", intent: "warning", icon: "warning-sign", compact: true },
      h("div.notice-row", [
        h("span", failuresLabel),
        h(
          Button,
          {
            small: true,
            icon: "refresh",
            loading: isResyncingFailures,
            onClick: onResyncFailures,
          },
          "Resync them"
        ),
      ])
    ),
    h.if(sendError != null)(
      Callout,
      { key: "error", intent: "danger", title: "Send failed" },
      h("pre.send-error", sendError)
    ),
  ]);
}

/** What a send did: how many went, any photos or checkins that didn't, and a
 * link to the StraboSpot dataset they went to. Blueprint's own dialog, card
 * and callouts, so it follows the theme like the site's other dialogs. */
function SendResultsDialog({
  isOpen,
  onClose,
  sentCount,
  imageFailedIds,
  failedCheckins,
  datasetId,
}) {
  let summary = `${sentCount ?? 0} checkins sent`;
  if (sentCount === 1) summary = "1 checkin sent";

  let text =
    "Your selected checkins were synced to StraboSpot and are now in your field data.";
  if (failedCheckins.length > 0 || imageFailedIds.length > 0) {
    text =
      "Some of your selected checkins didn't sync completely. See the details below.";
  }

  return h(
    Dialog,
    {
      isOpen,
      onClose,
      title: "Checkins sent to StraboSpot",
      // The logo alone, without the icon file's empty margin
      icon: s(
        "span.dialog-logo",
        s("img", { src: "/rockd-icon-256.png", alt: "Rockd" })
      ),
      canOutsideClickClose: true,
    },
    [
      h(
        DialogBody,
        s("div.results-body", [
          s("p.results-summary", summary),
          s("p.results-text", text),
          h.if(imageFailedIds.length > 0)(
            Callout,
            {
              intent: "warning",
              icon: "warning-sign",
              title: "Some photos didn't upload",
            },
            [
              h(
                "p",
                `The spot was saved, but photos failed for checkin ${imageFailedIds.join(
                  ", "
                )}.`
              ),
              "They're marked with an amber ! in the list; Resync sends just the photos that failed.",
            ]
          ),
          h.if(failedCheckins.length > 0)(
            Callout,
            {
              intent: "danger",
              icon: "error",
              title: "Some checkins didn't sync",
            },
            s(
              "ul.results-list",
              failedCheckins.map((item) =>
                h(
                  "li",
                  { key: item.checkinId },
                  `Checkin ${item.checkinId}: ${item.message}`
                )
              )
            )
          ),
          h(Card, { compact: true }, [
            s("div.next-step-label", "Next step"),
            s("div.next-step", [
              s("img.strabospot-logo", {
                src: STRABOSPOT_LOGO_URL,
                alt: "StraboSpot",
              }),
              h(
                AnchorButton,
                {
                  href: getStrabospotFieldDataURL(datasetId),
                  target: "_blank",
                  rel: "noopener noreferrer",
                  minimal: true,
                  rightIcon: "share",
                  intent: "primary",
                },
                "Open my field data"
              ),
            ]),
          ]),
        ])
      ),
      h(DialogFooter, {
        actions: h(Button, { intent: "primary", onClick: onClose }, "Done"),
      }),
    ]
  );
}
