import { ANCHORS } from "@/lib/site"
import { scrollToAnchor } from "@/lib/scroll"

// The INSTALL and MENU buttons are in the HTML before their island has loaded.
// A press in that short time is noted on the button (`data-pressed`), and the
// island opens as soon as it starts (hooks/use-overlay.ts). If its code cannot
// load at all, INSTALL still works: it goes to the hero's install box.

const WAITING = "button[data-overlay]:not([data-live])"

function goToInstall(): void {
  if (!scrollToAnchor(ANCHORS.install)) window.location.href = `/#${ANCHORS.install}`
}

document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest<HTMLElement>(WAITING) : null
  if (!button) return
  if (button.dataset.overlay === "install" && button.closest("astro-island[data-failed]")) goToInstall()
  else button.dataset.pressed = ""
})

document.addEventListener("astro:hydration-error", (event) => {
  if (!(event.target instanceof HTMLElement)) return
  event.target.dataset.failed = ""
  if (event.target.querySelector('[data-overlay="install"][data-pressed]')) goToInstall()
})
