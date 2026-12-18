// For full vike-react integration, we need to remove +onRenderClient.ts and +onRenderHTML.ts
import vikeReact from "vike-react/config";
import vikePhoton from "vike-photon/config";
import type { Config } from "vike/types";

// Default config (can be overridden by pages)
export default {
  title: "Rockd",
  description:
    "A platform for geological data exploration, integration, and analysis.",
  extends: [vikeReact, vikePhoton],
  passToClient: [
    "pageProps",
    "routeParams",
    "description",
    "title",
    "environment",
    "scripts",
  ],
  clientRouting: true,
  // The policies moved under /docs; the apps and old links still use these
  redirects: {
    "/terms": "/docs/terms",
    "/privacy": "/docs/privacy",
  },
  meta: {
    scripts: {
      env: {
        client: false,
        server: true,
      },
    },
    description: {
      env: {
        client: true,
        server: true,
      },
    },
    environment: {
      env: {
        client: true,
        server: true,
      },
    },
    pageStyle: {
      env: {
        client: true,
        server: true,
      },
    },
    // Header controls a page or subtree hands to `SitePageHeader`.
    headerActions: {
      env: {
        client: true,
        server: true,
      },
    },
  },
} satisfies Config;
