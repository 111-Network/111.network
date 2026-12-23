import { isPlainClick } from "@/components/frame/nav-model"
import { scrollToAnchor, scrollToTop } from "@/lib/scroll"

// In-page links of the static parts of the home page, by one listener.
//
// - `<a href="#id" data-anchor>`: reduced-motion aware, lands below the nav,
//   writes the hash with replaceState and moves focus to the target;
// - `data-top` (the logo): back to the top of the page, dropping the hash;
//   `data-top="focus"` (the footer's button) also moves focus to <main>.
//
// Without script, or on a modified click, the links do what their href says.
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || !isPlainClick(event)) return
  const control = event.target.closest<HTMLElement>("a[data-anchor], [data-top]")
  if (!control) return
  if (control.dataset.top !== undefined) {
    event.preventDefault()
    scrollToTop({ focus: control.dataset.top === "focus" })
  } else if (scrollToAnchor(control.getAttribute("href") ?? "")) {
    event.preventDefault()
  }
})
