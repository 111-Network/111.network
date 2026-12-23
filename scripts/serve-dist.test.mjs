import fs from "node:fs"
import { createServer } from "node:http"
import os from "node:os"
import path from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createHandler, headersFor, parseHeaders } from "./serve-dist.mjs"

const HEADERS = "# comment\n/*\n  X-Frame-Options: DENY\n\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n"

describe("_headers", () => {
  it("applies every matching rule and joins values of the same header", () => {
    const rules = parseHeaders(`${HEADERS}\n/_astro/a.js\n  X-Frame-Options: SAMEORIGIN\n`)
    expect(headersFor(rules, "/")).toEqual({ "x-frame-options": "DENY" })
    expect(headersFor(rules, "/_astro/a.js")).toEqual({
      "x-frame-options": "DENY, SAMEORIGIN",
      "cache-control": "public, max-age=31536000, immutable",
    })
  })
})

/** The real file: SECURITY.md promises these on every response. */
describe("public/_headers", () => {
  const rules = parseHeaders(fs.readFileSync(new URL("../public/_headers", import.meta.url), "utf8"))

  it("sets the security headers everywhere, and a cache time under /_astro/ only", () => {
    const security = {
      "strict-transport-security": "max-age=63072000",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "content-security-policy": "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
    }
    for (const page of ["/", "/demo", "/terms", "/nowhere", "/nowhere.txt"]) expect(headersFor(rules, page)).toEqual(security)
    for (const file of ["/llms.txt", "/robots.txt", "/.well-known/security.txt"]) {
      expect(headersFor(rules, file)).toEqual({ ...security, "content-type": "text/plain; charset=utf-8" })
    }
    expect(headersFor(rules, "/_astro/x.js")).toEqual({ ...security, "cache-control": "public, max-age=31536000, immutable" })
  })

  it("keeps copies on workers.dev out of search engines, and never the site itself", () => {
    const robots = (host) => headersFor(rules, "/demo", host)["x-robots-tag"]
    expect(robots("111-network.example.workers.dev")).toBe("noindex")
    expect(robots("abc123-111-network.example.workers.dev")).toBe("noindex")
    for (const host of ["111.network", "www.111.network", "localhost", "a.workers.dev.111.network"]) {
      expect(robots(host), host).toBeUndefined()
    }
  })
})

describe("server", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "serve-"))
  let server
  let base

  beforeAll(async () => {
    fs.mkdirSync(path.join(root, "_astro"))
    for (const [file, text] of Object.entries({
      _headers: HEADERS,
      "index.html": "home",
      "demo.html": "demo",
      "404.html": "not found",
      "llms.txt": "text",
      "_astro/a.js": "js",
    })) fs.writeFileSync(path.join(root, file), text)
    server = createServer(await createHandler(root))
    await new Promise((resolve) => server.listen(0, resolve))
    base = `http://localhost:${server.address().port}`
  })
  afterAll(() => new Promise((resolve) => server.close(resolve)))

  const get = async (url) => {
    const res = await fetch(base + url, { redirect: "manual" })
    return { status: res.status, headers: res.headers, body: await res.text() }
  }

  it("serves clean addresses and redirects the other spellings", async () => {
    expect(await get("/")).toMatchObject({ status: 200, body: "home" })
    expect(await get("/demo?x=1")).toMatchObject({ status: 200, body: "demo" })
    for (const [from, to] of [["/demo/", "/demo"], ["/demo.html?x=1", "/demo?x=1"], ["/index.html", "/"]]) {
      const res = await get(from)
      expect([res.status, res.headers.get("location")]).toEqual([307, to])
    }
  })

  it("answers unknown addresses with the 404 page, and never serves _headers or files outside dist", async () => {
    for (const url of ["/nowhere", "/nowhere/", "/_headers", "/..%2f..%2fetc%2fpasswd"]) {
      expect(await get(url)).toMatchObject({ status: 404, body: "not found" })
    }
  })

  it("sets types, rules and the default cache header", async () => {
    const text = (await get("/llms.txt")).headers
    expect(text.get("content-type")).toBe("text/plain; charset=utf-8")
    expect(text.get("cache-control")).toBe("public, max-age=0, must-revalidate")
    expect(text.get("x-frame-options")).toBe("DENY")
    expect((await get("/_astro/a.js")).headers.get("cache-control")).toBe("public, max-age=31536000, immutable")
  })
})
