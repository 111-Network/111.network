import { useCallback, useEffect, useState, type RefObject } from "react"
import { usePageVisible } from "@/hooks/use-page-visible"
import { observeInView, type InViewPlayOptions } from "@/lib/in-view"

interface Seen {
  el: Element | null
  inView: boolean
}

const NOTHING_SEEN: Seen = { el: null, inView: false }

/**
 * True while `ref`'s element intersects the viewport AND the page is visible.
 * False on the server and until the first observation. Reduced motion is NOT
 * included: combine it yourself.
 *
 * The element is read once per mount (and when the options change), so put the
 * ref on an ALWAYS-MOUNTED wrapper (the section, the window frame). If the
 * observed element is swapped or rendered conditionally, use useInViewPlayRef.
 */
export function useInViewPlay(ref: RefObject<Element | null>, { rootMargin = "0px", threshold = 0 }: InViewPlayOptions = {}): boolean {
  const [seen, setSeen] = useState<Seen>(NOTHING_SEEN)
  const visible = usePageVisible()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    return observeInView(el, (inView) => setSeen({ el, inView }), { rootMargin, threshold })
  }, [ref, rootMargin, threshold])

  return seen.inView && visible
}

/**
 * Callback-ref form of useInViewPlay, for an element that mounts later, is
 * swapped, or is rendered conditionally: `const [ref, play] = useInViewPlayRef()`
 * then `<div ref={ref}>`. Re-observes whenever the element changes and reads
 * false while no element is attached.
 */
export function useInViewPlayRef<T extends Element = HTMLElement>({ rootMargin = "0px", threshold = 0 }: InViewPlayOptions = {}): [
  (node: T | null) => void,
  boolean,
] {
  const [node, setNode] = useState<T | null>(null)
  const [seen, setSeen] = useState<Seen>(NOTHING_SEEN)
  const visible = usePageVisible()
  const ref = useCallback((next: T | null) => setNode(next), [])

  useEffect(() => {
    if (!node) return
    return observeInView(node, (inView) => setSeen({ el: node, inView }), { rootMargin, threshold })
  }, [node, rootMargin, threshold])

  // A reading from a previous element never leaks onto the next one.
  const inView = node !== null && seen.el === node && seen.inView
  return [ref, inView && visible]
}
