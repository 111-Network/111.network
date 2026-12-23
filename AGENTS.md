# 111 Network website

The website of 111 Network, a global mesh messaging network: https://111.network. A static site built with **Astro**, served by a **Cloudflare Worker** that only serves files. This repository is public.

| Address | Source |
|---|---|
| `/` | `src/pages/index.astro`: hero, Layers 0 to 9, terminal, footer |
| `/demo` | `src/pages/demo.astro`: a simulated node dashboard, one React island, routes in the hash |
| `/terms`, 404 | `src/pages/terms.astro`, `src/pages/404.astro` |
| `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest` | `src/pages/*.ts` |

## Rules for code

- **Static first.** A component that needs no browser is an `.astro` file and ships no JavaScript. React (`.tsx`) is only for parts that react to the visitor.
- **Small islands, late.** Each interactive part is its own island. Below the first screen use `client:visible={NEAR}` (`src/lib/islands.ts`). `client:load` is only for `/demo`.
- **Islands have no React tree in common.** State they share lives in a store (`src/lib/device-store.ts`, `sections/layer-1/boot-store.ts`), never in a context around the page.
- **An island's first render must match its built HTML.** Read the browser (storage, media queries, URL) through `useSyncExternalStore` or in an effect.
- `src/components/demo/**` imports neither `lucide-react` nor a motion package; motion there is CSS only.
- Facts and copy have one source: `src/lib/site.ts`, `src/lib/layers.ts`, `src/components/demo/copy/`. What the site may say is checked by `scripts/copy-denylist.json`.
- Design rules: [docs/DESIGN.md](docs/DESIGN.md). No visual change without the owner's decision.
- Loops stop off screen, in hidden tabs and under `prefers-reduced-motion`.

## Commands

Node from `.nvmrc`, pnpm from `packageManager` (`corepack enable`).

```sh
pnpm install
pnpm dev        # http://localhost:4321
pnpm check      # types, lint, unit tests, build, copy, JS budget, install URL, deploy dry run
pnpm build && pnpm e2e   # the built site in a browser, phone and desktop
pnpm start      # serve dist/ with Cloudflare's address and header rules
```

Never weaken, skip or delete a check to get it green. Deploying: [docs/deploy.md](docs/deploy.md). Security: [SECURITY.md](SECURITY.md).

[docs/REDESIGN-PLAN.md](docs/REDESIGN-PLAN.md) and [docs/VERIFY-2026-11-08.md](docs/VERIFY-2026-11-08.md) are records from the time the site ran on Next.js. Comments that say "plan §…" point to the first; its product decisions hold, its file names and framework details do not.
