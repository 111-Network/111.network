# Deploying

The site is a folder of files. `pnpm build` writes it to `dist/`, and the Cloudflare Worker `111-network` serves it. The Worker has no code of its own.

| Push to | Result |
|---|---|
| `main` | production, https://111.network |
| any other branch | a preview with its own address |

> **Not yet, as of 2026-12-23:** this GitHub organization isn't connected to Cloudflare, so a push does not deploy by itself. Until it is, the maintainer publishes each finished build by hand, and a revert has to be published too.

Cloudflare builds each push: `pnpm build`, then `pnpm cf deploy ./dist` on `main` or `pnpm cf previews deploy ./dist` on other branches. The build installs from the lockfile and fails if the copy check fails.

## Where things are set

- `cloudflare.config.ts`: account, Worker name, how addresses map to files. There is no Wrangler file.
- `public/_headers`: security headers and caching. When several rules match an address their values are joined, so never set `Cache-Control` on `/*`.
- `.nvmrc`, `packageManager` in `package.json`: the Node and pnpm versions.
- The domain is connected in the Cloudflare dashboard, **not** in `cloudflare.config.ts`: a `domains` entry there would be applied by the next deploy.

The site needs no environment variables and no secrets. The Cloudflare key belongs to the build in Cloudflare, never in this repository.

The Cloudflare Web Analytics script must stay off for this domain, including its automatic setup: the Terms say there is no analytics script, and SECURITY.md that no script comes from another domain. Cloudflare's own request counts need no script.

## Check before a push

```sh
pnpm check          # ends with a deploy dry run, which needs no key
pnpm start          # http://localhost:3000, same address and header rules as Cloudflare
```

## Undo a deploy

Revert the commit on `main` and push. If it cannot wait for a build, choose an earlier version in the Cloudflare dashboard: Workers, `111-network`, Deployments.
