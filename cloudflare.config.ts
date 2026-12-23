import { defineConfig } from "cf/config"

// The Worker that serves the site: no code, only the files in dist/
// (`pnpm cf deploy ./dist`, see docs/deploy.md). Response headers live in
// public/_headers.
//
// There is no `domains` entry on purpose: a deploy applies it, so adding one
// here moves the live domain. That step is done by hand, once.
export default defineConfig({
  accountId: "5b65685dcd28ce5fb3c29c6993a69cdf",
  worker: {
    name: "111-network",
    compatibilityDate: "2026-12-08",
    workersDev: false,
    previewUrls: true,
    assets: {
      // dist/demo.html answers /demo; /demo/ and /demo.html redirect to it.
      htmlHandling: "drop-trailing-slash",
      // Unknown addresses get dist/404.html with status 404.
      notFoundHandling: "404-page",
    },
  },
})
