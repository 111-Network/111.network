import { getContainerRenderer } from "@astrojs/react/container-renderer"
import { experimental_AstroContainer as AstroContainer } from "astro/container"
import { loadRenderers } from "astro:container"

type AstroComponent = Parameters<AstroContainer["renderToString"]>[0]

/**
 * For tests: the HTML of an .astro component as the built page holds it, with
 * its islands rendered inside. Astro's island and slot wrapper tags are taken
 * out, and quotes are escaped the way React escapes them, so one assertion fits
 * static parts and islands alike.
 */
export async function renderAstro(component: AstroComponent): Promise<string> {
  const container = await AstroContainer.create({ renderers: await loadRenderers([getContainerRenderer()]) })
  const html = await container.renderToString(component)
  return html
    .replace(/<\/?astro-(?:island|slot)\b(?:"[^"]*"|[^>"])*>/g, "")
    .replaceAll("&#39;", "&#x27;")
    .replaceAll("&#34;", "&quot;")
}
