import { useEffect, useRef, useState, type RefObject } from "react"
import { DESKTOP_QUERY } from "@/components/frame/nav-model"

/** Open state and trigger ref of one nav overlay. */
export interface Overlay {
  open: boolean
  setOpen: (open: boolean) => void
  triggerRef: RefObject<HTMLButtonElement | null>
}

/**
 * State of a nav overlay (the INSTALL popover, the MENU sheet). It opens at
 * once when its button was pressed before the island started
 * (scripts/early-press.ts), and closes when the window crosses the desktop
 * breakpoint, because that hides its button.
 */
export function useOverlay(): Overlay {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const trigger = triggerRef.current
    if (trigger) {
      trigger.dataset.live = ""
      if (trigger.dataset.pressed !== undefined) setOpen(true)
    }
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const close = () => setOpen(false)
    desktop.addEventListener("change", close)
    return () => desktop.removeEventListener("change", close)
  }, [])

  return { open, setOpen, triggerRef }
}
