// @ts-check
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"
import preloadIslands from "./scripts/preload-islands.mjs"

// The browsers the site supports. Vite would otherwise target only the newest
// ones, and the CSS minifier would drop the prefixes older Safari still needs.
const BROWSERS = ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"]
// Older for CSS: Safari before 16.4 does not know `@media (width>=64rem)`, the
// form the minifier writes for newer browsers, and would show the phone layout.
const CSS_BROWSERS = ["chrome111", "edge111", "firefox114", "safari15", "ios15"]

// A static site: `astro build` writes plain files to dist/, and a Worker that
// only serves files puts them online (cloudflare.config.ts, docs/deploy.md).
export default defineConfig({
  output: "static",
  site: "https://111.network",
  // /demo is dist/demo.html, so the address has no trailing slash and no redirect.
  build: { format: "file" },
  trailingSlash: "never",
  devToolbar: { enabled: false },
  integrations: [react(), preloadIslands()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      target: BROWSERS,
      cssTarget: CSS_BROWSERS,
      // Fonts are always files: one inlined into the page could not be cached.
      assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
    },
  },
})
