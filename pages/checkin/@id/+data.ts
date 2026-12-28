import { redirect, render } from "vike/abort";
import fetch from "cross-fetch";
import { checkinPath, isUuid } from "~/checkin-links";
import { rockdApiURL } from "~/settings";

async function fetchRows(route: string) {
  const response = await fetch(`${rockdApiURL}${route}`);
  if (response.status === 404) {
    throw render(404, "Checkin not found.");
  }
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const body = await response.json();
  return body.success.data;
}

export async function data(pageContext) {
  const id = pageContext.urlParsed.pathname.split("/")[2];
  const isLegacyId = /^\d+$/.test(id);
  if (!isLegacyId && !isUuid(id)) {
    throw render(404, "Checkin not found.");
  }

  const [checkin] = await fetchRows(`/protected/checkins?checkin_id=${id}`);
  if (checkin == null) {
    throw render(404, "Checkin not found.");
  }
  // Integer links predate uuids; send them to the address that can't be counted.
  if (isLegacyId && checkin.uuid != null) {
    throw redirect(checkinPath(checkin), 301);
  }

  const comments = await fetchRows(
    `/protected/comments?checkin_id=${checkin.checkin_id}`
  );
  return { checkin, comments };
}
