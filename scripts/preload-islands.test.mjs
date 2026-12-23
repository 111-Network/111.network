import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { withPreloads } from "./preload-islands.mjs"

let dist
beforeAll(() => {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), "preload-"))
  fs.mkdirSync(path.join(dist, "_astro"))
  const files = { "app.js": 'import "./shared.js";import("./view.js")', "shared.js": "", "view.js": "", "below.js": "", "client.js": "" }
  for (const [name, code] of Object.entries(files)) fs.writeFileSync(path.join(dist, "_astro", name), code)
})
afterAll(() => fs.rmSync(dist, { recursive: true }))

const island = (client, component) =>
  `<astro-island component-url="/_astro/${component}.js" renderer-url="/_astro/client.js" ssr client="${client}"></astro-island>`

describe("withPreloads", () => {
  it("names every chunk a client:load island imports statically, and nothing it loads later", () => {
    const html = withPreloads(`<head></head><body>${island("load", "app")}${island("visible", "below")}</body>`, dist)
    const urls = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(([, url]) => url)
    expect(urls).toEqual(["/_astro/app.js", "/_astro/shared.js", "/_astro/client.js"])
    expect(html.indexOf("modulepreload")).toBeLessThan(html.indexOf("</head>"))
  })

  it("leaves a page alone whose islands all wait", () => {
    const page = `<head></head><body>${island("visible", "below")}${island("idle", "app")}</body>`
    expect(withPreloads(page, dist)).toBe(page)
  })
})
