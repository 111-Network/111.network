// One shared helper gates every JS-driven loop (plan §7 motion budget):
// a loop may run only while its element is on screen AND the tab is visible.
// Observers are pooled per (rootMargin, threshold), so many sections share one.
//
// React-free, for the plain scripts of the .astro components; React components
// use the hooks in "@/hooks/use-in-view-play".

type Callback = (intersecting: boolean) => void

interface Pool {
  observer: IntersectionObserver
  callbacks: Map<Element, Set<Callback>>
  /** Last isIntersecting seen per element, replayed to callbacks that join later. */
  last: Map<Element, boolean>
}

const pools = new Map<string, Pool>()

function getPool(rootMargin: string, threshold: number): Pool {
  const key = `${rootMargin}|${threshold}`
  let pool = pools.get(key)
  if (!pool) {
    const callbacks = new Map<Element, Set<Callback>>()
    const last = new Map<Element, boolean>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const set = callbacks.get(entry.target)
          if (!set) continue
          last.set(entry.target, entry.isIntersecting)
          for (const cb of set) cb(entry.isIntersecting)
        }
      },
      { rootMargin, threshold },
    )
    pool = { observer, callbacks, last }
    pools.set(key, pool)
  }
  return pool
}

/** Options for observeInView, playInView and the useInViewPlay hooks. */
export interface InViewPlayOptions {
  /** IntersectionObserver rootMargin, e.g. "200px 0px" to start a little early. Default "0px". */
  rootMargin?: string
  /** IntersectionObserver threshold. Default 0. */
  threshold?: number
}

/**
 * Observe `el`; `cb` gets the current state (asynchronously, like a real
 * observer) and then every intersection change. Several callbacks may share
 * one element: one that joins later still receives the element's last known
 * state. Returns the cleanup.
 */
export function observeInView(el: Element, cb: Callback, { rootMargin = "0px", threshold = 0 }: InViewPlayOptions = {}): () => void {
  if (typeof IntersectionObserver === "undefined") {
    // Very old browser: treat as always in view, asynchronously like a real observer.
    const id = setTimeout(() => cb(true), 0)
    return () => clearTimeout(id)
  }
  const pool = getPool(rootMargin, threshold)
  let set = pool.callbacks.get(el)
  let active = true
  if (!set) {
    set = new Set()
    pool.callbacks.set(el, set)
    set.add(cb)
    // The observer delivers the initial entry to every callback in the set.
    pool.observer.observe(el)
  } else {
    set.add(cb)
    // The element is already observed, so no initial entry is coming: replay the
    // last one. If it has not arrived yet, the pending first entry reaches cb too.
    queueMicrotask(() => {
      const known = pool.last.get(el)
      if (active && known !== undefined) cb(known)
    })
  }
  return () => {
    active = false
    const current = pool.callbacks.get(el)
    if (!current) return
    current.delete(cb)
    if (current.size === 0) {
      pool.callbacks.delete(el)
      pool.last.delete(el)
      pool.observer.unobserve(el)
    }
  }
}

/**
 * Call `cb` with true while `el` is on screen AND the tab is visible, and with
 * false otherwise; only real changes are reported. Starts as false. Reduced
 * motion is NOT included: combine it yourself.
 */
export function playInView(el: Element, cb: (play: boolean) => void, options?: InViewPlayOptions): void {
  let inView = false
  let playing = false
  const update = () => {
    const next = inView && document.visibilityState === "visible"
    if (next === playing) return
    playing = next
    cb(next)
  }
  observeInView(
    el,
    (value) => {
      inView = value
      update()
    },
    options,
  )
  document.addEventListener("visibilitychange", update)
}
