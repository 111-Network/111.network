import { useEffect, useState, type ComponentType } from "react"

/** Static stand-in of the same size, shown until the window's code has loaded (no motion), or if it cannot load. */
function WindowPlaceholder() {
  return (
    <div className="flex h-full">
      <div aria-hidden="true" className="w-14 shrink-0 border-r border-border" />
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-6">
        <p className="font-pixel-line text-lg text-foreground">Overview</p>
        <p className="font-mono text-xs text-muted-foreground">Opening your node…</p>
      </div>
    </div>
  )
}

/**
 * The real /demo dashboard shell with its own store (memory router, 56 px
 * rail), fully clickable, nothing autoplays. Its engine is a separate download
 * that starts when this island does, so the rest of the page never waits for it.
 */
export function DashboardTeaser() {
  const [DemoWindow, setDemoWindow] = useState<ComponentType | null>(null)

  useEffect(() => {
    import("@/components/demo/demo-window").then(
      (module) => setDemoWindow(() => module.DemoWindow),
      () => {}, // Offline or blocked: the stand-in stays.
    )
  }, [])

  return DemoWindow ? <DemoWindow /> : <WindowPlaceholder />
}
