import { SITE_URL } from "@/lib/site"

export function GET(): Response {
  return new Response(`User-Agent: *\nAllow: /\n\nHost: ${SITE_URL}\nSitemap: ${SITE_URL}/sitemap.xml\n`)
}
