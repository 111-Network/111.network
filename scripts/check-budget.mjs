#!/usr/bin/env node
/**
 * JS budget per page (docs/REDESIGN-PLAN.md §8). It reads each built page in
 * dist/ and adds up, gzipped (level 9), what the page can make a browser load:
 *
 * - first load: inline scripts, module scripts, and the islands that start
 *   without scrolling (client:load, client:idle, client:media);
 * - all: the above plus every island further down (client:visible), i.e. a
 *   visitor who scrolls to the end.
 *
 * Each script counts with everything it imports statically, once per page.
 * Both client:media variants count, although a visitor gets only one, so the
 * first-load number is an upper bound. Dynamic imports (the demo's views, the
 * dashboard in the Layer 4 window) are not counted.
 *
 * A page that is missing from dist/ fails the check.
 *
 * Usage: node scripts/check-budget.mjs [--dist <dir>]
 * Exit:  0 within budget · 1 over budget, a script or a page missing · 2 no build output
 */
import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

/** kB = 1000 bytes of gzip. */
export const BUDGETS = [
  { route: "/", html: "index.html", firstKB: 142, allKB: 215 },
  { route: "/demo", html: "demo.html", firstKB: 200, allKB: 200 },
  { route: "/terms", html: "terms.html", firstKB: 2, allKB: 2 },
  { route: "404", html: "404.html", firstKB: 2, allKB: 2 },
]

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

/** Site paths a chunk imports statically ("/_astro/…"); `import("…")` is not one. */
export function staticImports(code, from) {
  const out = []
  for (const [, spec] of code.matchAll(/(?:\bfrom|\bimport)\s*["']([^"']+\.js)["']/g)) {
    out.push(spec.startsWith("/") ? spec : path.posix.join(path.posix.dirname(from), spec))
  }
  return out
}

/** The scripts that the islands of a page name themselves, for the islands whose client directive `wanted` accepts. */
export function islandUrls(html, wanted) {
  const urls = new Set()
  for (const [tag] of html.matchAll(/<astro-island\b(?:"[^"]*"|[^>"])*>/g)) {
    if (!wanted(attr(tag, "client"))) continue
    for (const name of ["component-url", "renderer-url", "before-hydration-url"]) {
      const url = attr(tag, name)
      if (url) urls.add(url)
    }
  }
  return [...urls]
}

/** What one HTML document loads: inline script text, and script paths for first load and for later. */
export function pageScripts(html) {
  const inline = []
  const first = new Set()
  const later = new Set()
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="(application\/ld\+json|speculationrules)"/.test(attrs)) continue
    const src = attr(attrs, "src")
    if (src) first.add(src)
    else {
      inline.push(body)
      for (const spec of staticImports(body, "/")) first.add(spec)
    }
  }
  for (const [tag] of html.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*>/g)) first.add(attr(tag, "href"))
  for (const url of islandUrls(html, (client) => client !== "visible")) first.add(url)
  for (const url of islandUrls(html, (client) => client === "visible")) later.add(url)
  return { inline: inline.join("\n"), first: [...first], later: [...later] }
}

export function gzipSize(buffer) {
  return zlib.gzipSync(buffer, { level: 9 }).length
}

/** Every chunk reachable from `entries` through static imports, as Map(path -> gzip bytes, or null when missing). */
export function reach(dist, entries, seen = new Map()) {
  for (const url of entries) {
    if (seen.has(url)) continue
    const file = path.join(dist, decodeURIComponent(url))
    if (!fs.existsSync(file)) {
      seen.set(url, null)
      continue
    }
    const buffer = fs.readFileSync(file)
    seen.set(url, gzipSize(buffer))
    reach(dist, staticImports(buffer.toString("utf8"), url), seen)
  }
  return seen
}

const sum = (chunks) => [...chunks.values()].reduce((total, size) => total + (size ?? 0), 0)

export function measureRoute(dist, entry) {
  const file = path.join(dist, entry.html)
  if (!fs.existsSync(file)) return { ...entry, notBuilt: true }
  const scripts = pageScripts(fs.readFileSync(file, "utf8"))
  const inline = scripts.inline ? gzipSize(Buffer.from(scripts.inline)) : 0
  const firstChunks = reach(dist, scripts.first)
  const allChunks = reach(dist, scripts.later, new Map(firstChunks))
  const first = inline + sum(firstChunks)
  const all = inline + sum(allChunks)
  return {
    ...entry,
    inline,
    first,
    all,
    firstChunks,
    allChunks,
    missing: [...allChunks].filter(([, size]) => size === null).map(([url]) => url),
    over: first > entry.firstKB * 1000 || all > entry.allKB * 1000,
  }
}

const kB = (bytes) => (bytes / 1000).toFixed(1)

function main() {
  const argv = process.argv.slice(2)
  const i = argv.indexOf("--dist")
  const dist = i === -1 ? path.join(ROOT, "dist") : path.resolve(argv[i + 1])
  if (!fs.existsSync(dist)) {
    console.error(`check-budget: no build output in ${dist}; run \`pnpm build\` first`)
    process.exitCode = 2
    return
  }
  let failed = false
  for (const entry of BUDGETS) {
    const r = measureRoute(dist, entry)
    if (r.notBuilt) {
      console.error(`check-budget: ${r.route} has no ${r.html} in ${dist}`)
      failed = true
      continue
    }
    for (const url of r.missing) console.error(`check-budget: ${r.route} loads ${url}, which is not in ${dist}`)
    if (r.missing.length || r.over) failed = true
    console.log(
      `check-budget: ${r.route} first load ${kB(r.first)} kB gzip (${r.firstChunks.size} files) / budget ${r.firstKB} kB` +
        ` · all ${kB(r.all)} kB (${r.allChunks.size} files) / budget ${r.allKB} kB${r.over ? " · OVER" : ""}`,
    )
    const biggest = [...r.allChunks].sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 8)
    for (const [url, size] of biggest) {
      console.log(`  ${kB(size ?? 0).padStart(7)} kB  ${url}${r.firstChunks.has(url) ? "" : " (later)"}`)
    }
  }
  console.log(failed ? "check-budget: FAILED" : "check-budget: OK")
  process.exitCode = failed ? 1 : 0
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main()
