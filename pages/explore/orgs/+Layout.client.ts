// pages/explore/orgs/+Layout.client.ts
// Applied automatically by Vike to every page under pages/explore/orgs/
//
// Gated like the rest of the organizations feature (/orgs, /dev/feed/orgs):
// it isn't launched yet. Remove these guards together with those.

import React from "react";
import { DevGuard } from "~/components/dev-guard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return React.createElement(DevGuard, null, children);
}
