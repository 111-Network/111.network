/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config"

// Unit tests only: plain TS modules (stores, reducers, parsers, copy), the
// server HTML of whole sections (src/lib/render-astro.ts) and the build
// scripts. No DOM environment; behaviour is tested in the browser (e2e/).
// getViteConfig loads astro.config.mjs, so .astro files and "@/" work here.
export default getViteConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"],
    passWithNoTests: true,
  },
})
