import { defineConfig } from "@playwright/test"

// Browser smoke tests for the built site (e2e/). They run against ./dist,
// served the way Cloudflare serves it (scripts/serve-dist.mjs), so build first:
// `pnpm build && pnpm e2e`. Kept out of `pnpm check` on purpose; vitest only
// collects src/ and scripts/, so it never picks these up.

const PORT = 3100
const BASE_URL = `http://localhost:${PORT}`

// Optional: run against a Chromium already on the machine (CI images, dev
// containers) instead of the build Playwright downloads for its own version.
// `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome pnpm e2e`. Unset: the default.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
const launchOptions = executablePath ? { executablePath } : {}

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  expect: { timeout: 7_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    launchOptions,
  },
  projects: [
    {
      name: "mobile",
      use: {
        browserName: "chromium",
        viewport: { width: 375, height: 812 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "desktop",
      use: {
        browserName: "chromium",
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: {
    command: `pnpm start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    stdout: "ignore",
    stderr: "pipe",
  },
})
