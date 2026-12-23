import { DEMO_PATH, SITE_URL } from "@/lib/site"

const PAGES = [
  { path: "/", priority: 1 },
  { path: DEMO_PATH, priority: 0.8 },
]

export function GET(): Response {
  const lastmod = new Date().toISOString()
  const urls = PAGES.map(
    ({ path, priority }) => `<url>
<loc>${SITE_URL}${path}</loc>
<lastmod>${lastmod}</lastmod>
<changefreq>weekly</changefreq>
<priority>${priority}</priority>
</url>`,
  )
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`,
  )
}
