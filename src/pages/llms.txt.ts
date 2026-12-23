import { renderLlmsTxt } from "@/lib/llms-txt"

// /llms.txt (plan §4.6), written at build time from site.ts and layers.ts.
export function GET(): Response {
  return new Response(renderLlmsTxt())
}
