import * as Popover from "@radix-ui/react-popover"
import { useOverlay } from "@/hooks/use-overlay"
import { SITE_VERSION } from "@/lib/site"
import { cn } from "@/lib/utils"
import { InstallTerminal } from "./install-terminal"
import { FOCUS, INSTALL_TRIGGER_CLASS } from "./nav-styles"

/**
 * The desktop INSTALL button (inverted) and its popover holding the same
 * install terminal as the hero (plan §4.1). Focus moves into the popover on
 * open; Escape or an outside click closes it and focus returns to the button.
 * Zero radius, like everything else.
 */
export function NavInstallPopover() {
  const { open, setOpen, triggerRef } = useOverlay()

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger ref={triggerRef} data-overlay="install" className={INSTALL_TRIGGER_CLASS}>
        INSTALL
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label="Install"
          align="end"
          sideOffset={12}
          collisionPadding={16}
          className="z-[60] max-h-[var(--radix-popover-content-available-height)] w-[min(36rem,calc(100vw_-_2rem))] overflow-y-auto rounded-none border border-foreground bg-background outline-none"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
            <span className="border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              {SITE_VERSION}
            </span>
            <Popover.Close
              className={cn(
                "inline-flex h-7 items-center border border-border px-2 font-mono text-[10px] tracking-widest text-muted-foreground transition-colors duration-200 hover:border-foreground hover:text-foreground",
                FOCUS,
              )}
            >
              CLOSE
              <span className="sr-only"> install</span>
            </Popover.Close>
          </div>
          <InstallTerminal label="Install from the menu bar" framed={false} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
