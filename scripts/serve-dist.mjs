/**
 * Serves ./dist on this machine the way Cloudflare serves it in production, so
 * `pnpm start` and the browser tests see the real headers, addresses and 404s
 * without an account or a key:
 *
 * - clean addresses (cloudflare.config.ts, htmlHandling "drop-trailing-slash"):
 *   /demo serves demo.html; /demo.html and /demo/ redirect to /demo;
 * - unknown addresses serve 404.html with status 404;
 * - public/_headers: all matching rules apply, values of the same header are
 *   joined, and a file has `Cache-Control: public, max-age=0, must-revalidate`
 *   unless a rule sets another;
 * - gzip for text files.
 *
 * Usage: node scripts/serve-dist.mjs [-p port]   (default 3000)
 */
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { gzip } from "node:zlib"

const compress = promisify(gzip)

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
}
const TEXT = /^text\/|json|xml/
const DEFAULT_CACHE = "public, max-age=0, must-revalidate"

/** "*" matches anything, ":name" anything up to the next dot or slash. */
function matcher(source) {
  const escaped = source.replace(/[.+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`^${escaped.replaceAll("*", ".*").replace(/:[a-z]\w*/gi, "[^/.]+")}$`)
}

/**
 * Parse a _headers file into [{ host, pattern, headers: [[name, value]] }].
 * Supports `*`, and rules for one host only ("https://:name.example.com/*",
 * where `:name` is any text without a dot or slash).
 */
export function parseHeaders(text) {
  const rules = []
  for (const line of text.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    if (/^\S/.test(line)) {
      const [, host, address] = trimmed.match(/^(?:https:\/\/([^/]+))?(\/.*)$/) ?? []
      if (!address) throw new Error(`_headers: cannot read "${trimmed}"`)
      rules.push({ host: host && matcher(host), pattern: matcher(address), headers: [] })
      continue
    }
    const colon = trimmed.indexOf(":")
    if (colon < 1 || rules.length === 0) throw new Error(`_headers: cannot read "${trimmed}"`)
    rules.at(-1).headers.push([trimmed.slice(0, colon).toLowerCase(), trimmed.slice(colon + 1).trim()])
  }
  return rules
}

/** The headers the rules set for a path on a host, as { name: value }; matching rules are joined with a comma. */
export function headersFor(rules, pathname, hostname = "localhost") {
  const out = {}
  for (const { host, pattern, headers } of rules) {
    if (!pattern.test(pathname) || (host && !host.test(hostname))) continue
    for (const [name, value] of headers) out[name] = out[name] === undefined ? value : `${out[name]}, ${value}`
  }
  return out
}

/** What a path leads to: { redirect } or { files }, the files to try in order. */
export function route(pathname) {
  if (pathname === "/") return { files: ["/index.html"] }
  if (pathname === "/index" || pathname === "/index.html") return { redirect: "/" }
  if (pathname.endsWith("/")) return { redirect: pathname.replace(/\/+$/, "") || "/" }
  if (pathname.endsWith(".html")) return { redirect: pathname.slice(0, -".html".length) }
  return { files: [pathname, `${pathname}.html`] }
}

/** The request handler for a built site in `root`. */
export async function createHandler(root) {
  const rules = parseHeaders(await readFile(path.join(root, "_headers"), "utf8"))
  const bodies = new Map()

  async function load(file) {
    const full = path.join(root, file)
    if (!full.startsWith(root + path.sep) || file === "/_headers") return null
    let found = bodies.get(full)
    if (!found) {
      const body = await readFile(full).catch(() => null)
      if (!body) return null
      const type = TYPES[path.extname(file)] ?? "application/octet-stream"
      found = { type, body, gzipped: TEXT.test(type) ? await compress(body) : null }
      bodies.set(full, found)
    }
    return found
  }

  async function first(files) {
    for (const file of files) {
      const found = await load(file)
      if (found) return found
    }
    return null
  }

  return async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    let pathname
    try {
      pathname = decodeURIComponent(url.pathname)
    } catch {
      res.writeHead(400).end()
      return
    }
    const target = route(pathname)
    if (target.redirect && (await first(route(target.redirect).files))) {
      res.writeHead(307, { location: `${target.redirect}${url.search}`, ...headersFor(rules, pathname) }).end()
      return
    }
    const page = target.redirect ? null : await first(target.files)
    const found = page ?? (await load("/404.html"))
    const headers = { "cache-control": DEFAULT_CACHE, "content-type": found.type, ...headersFor(rules, pathname), vary: "accept-encoding" }
    const zip = found.gzipped && /\bgzip\b/.test(String(req.headers["accept-encoding"]))
    if (zip) headers["content-encoding"] = "gzip"
    const body = zip ? found.gzipped : found.body
    res.writeHead(page ? 200 : 404, { ...headers, "content-length": body.length })
    res.end(req.method === "HEAD" ? undefined : body)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), "dist")
  const flag = process.argv.indexOf("-p")
  const port = flag > 0 ? Number(process.argv[flag + 1]) : 3000
  const handler = await createHandler(root).catch(() => {
    console.error("No built site in ./dist. Run `pnpm build` first.")
    process.exit(1)
  })
  createServer(handler).listen(port, () => console.log(`Serving ./dist on http://localhost:${port}`))
}
