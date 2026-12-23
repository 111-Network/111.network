/**
 * Astro integration: preload the code of islands that start right away.
 *
 * A browser finds the chunks of an island one import at a time, which costs a
 * round trip per level. For `client:load` islands (the dashboard on /demo) the
 * built page therefore names all of them as `<link rel="modulepreload">`.
 * Islands that wait for scrolling or idle time stay as they are: preloading
 * them would compete with what the first screen needs.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { islandUrls, reach } from "./check-budget.mjs"

export function withPreloads(html, dist) {
  const entries = islandUrls(html, (client) => client === "load")
  const links = [...reach(dist, entries).keys()].map((url) => `<link rel="modulepreload" href="${url}">`)
  return html.replace("</head>", `${links.join("")}</head>`)
}

export default function preloadIslands() {
  return {
    name: "preload-islands",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const dist = fileURLToPath(dir)
        for (const name of fs.readdirSync(dist).filter((file) => file.endsWith(".html"))) {
          const file = path.join(dist, name)
          fs.writeFileSync(file, withPreloads(fs.readFileSync(file, "utf8"), dist))
        }
      },
    },
  }
}
