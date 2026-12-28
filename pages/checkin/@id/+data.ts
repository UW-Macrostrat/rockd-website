import { redirect, render } from "vike/abort";
import fetch from "cross-fetch";
import {
  checkinPath,
  isLegacyId,
  isShortId,
  isUuid,
} from "~/checkin-links";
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
  if (!isLegacyId(id) && !isShortId(id) && !isUuid(id)) {
    throw render(404, "Checkin not found.");
  }

  const [checkin] = await fetchRows(`/protected/checkins?checkin_id=${id}`);
  if (checkin == null) {
    throw render(404, "Checkin not found.");
  }
  // Integer and uuid links, and short ids typed in another case, go to one address.
  const canonical = checkinPath(checkin);
  if (checkin.short_id != null && canonical !== `/checkin/${id}`) {
    throw redirect(canonical, 301);
  }

  const comments = await fetchRows(
    `/protected/comments?checkin_id=${checkin.checkin_id}`
  );
  return { checkin, comments };
}
