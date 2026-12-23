import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { BUDGETS, gzipSize, measureRoute, pageScripts, staticImports } from "./check-budget.mjs"

const island = (client, component) =>
  `<astro-island uid="x" component-url="/_astro/${component}.js" renderer-url="/_astro/client.js" props="{&quot;a&quot;:[0,&quot;x>y&quot;]}" ssr client="${client}" opts="{}">`

const HTML = [
  '<link rel="modulepreload" href="/_astro/pre.js">',
  '<script type="application/ld+json">{"not":"code"}</script>',
  "<script>inline()</script>",
  '<script type="module" src="/_astro/nav.js"></script>',
  '<script type="module">import"/_astro/anchor.js";</script>',
  island("load", "app"),
  island("media", "menu"),
  island("idle", "hero"),
  island("visible", "below"),
].join("")

describe("pageScripts", () => {
  const scripts = pageScripts(HTML)

  it("puts scripts and the islands of the first screen in the first load, and lower islands in later", () => {
    expect(scripts.first.toSorted()).toEqual(
      ["anchor", "app", "client", "hero", "menu", "nav", "pre"].map((name) => `/_astro/${name}.js`),
    )
    expect(scripts.later).toEqual(["/_astro/below.js", "/_astro/client.js"])
  })

  it("counts inline scripts, but not structured data", () => {
    expect(scripts.inline).toContain("inline()")
    expect(scripts.inline).not.toContain("not")
  })
})

describe("staticImports", () => {
  it("follows static imports and re-exports, not dynamic ones", () => {
    const code = 'import{a}from"./a.js";import"./b.js";export{c}from"/_astro/c.js";const d=()=>import("./d.js")'
    expect(staticImports(code, "/_astro/x.js")).toEqual(["/_astro/a.js", "/_astro/b.js", "/_astro/c.js"])
  })
})

describe("measureRoute", () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "budget-"))
  fs.mkdirSync(path.join(dist, "_astro"))
  const write = (name, code) => fs.writeFileSync(path.join(dist, "_astro", `${name}.js`), code)
  for (const name of ["pre", "nav", "anchor", "app", "menu", "hero", "client", "shared"]) write(name, `/* ${name} */`)
  write("below", 'import"./shared.js";import"./hero.js";')
  fs.writeFileSync(path.join(dist, "index.html"), HTML)
  const entry = { route: "/", html: "index.html", firstKB: 10, allKB: 10 }

  it("counts every file once, with what it imports", () => {
    const r = measureRoute(dist, entry)
    expect(r.firstChunks.size).toBe(7)
    expect(r.allChunks.size).toBe(9)
    expect(r.all).toBeGreaterThan(r.first)
    expect(r).toMatchObject({ over: false, missing: [] })
  })

  it("is over when either budget is exceeded", () => {
    expect(measureRoute(dist, { ...entry, firstKB: 0 }).over).toBe(true)
    expect(measureRoute(dist, { ...entry, allKB: 0 }).over).toBe(true)
  })

  it("reports a script that is not in the build, and a page that was not built", () => {
    fs.writeFileSync(path.join(dist, "broken.html"), '<script type="module" src="/_astro/gone.js"></script>')
    expect(measureRoute(dist, { ...entry, html: "broken.html" }).missing).toEqual(["/_astro/gone.js"])
    expect(measureRoute(dist, { ...entry, html: "gone.html" })).toMatchObject({ notBuilt: true })
  })
})

describe("budgets", () => {
  it("has one entry per page, each with an html file and positive budgets", () => {
    const routes = BUDGETS.map((b) => b.route)
    expect(new Set(routes).size).toBe(routes.length)
    for (const route of ["/", "/demo"]) expect(routes).toContain(route)
    for (const b of BUDGETS) {
      expect(b.html).toMatch(/\.html$/)
      expect(b.firstKB).toBeGreaterThan(0)
      expect(b.allKB).toBeGreaterThanOrEqual(b.firstKB)
    }
  })

  it("measures gzip size", () => {
    expect(gzipSize(Buffer.from("a".repeat(10000)))).toBeLessThan(100)
  })
})
