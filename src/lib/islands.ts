/**
 * `client:visible` options for the islands of the home page's sections: an
 * island's code loads, and the island starts, once it is within this distance
 * of the viewport. Until then its server-rendered HTML is on the page, so the
 * margin only has to be wide enough that a control is live before a visitor
 * can reach it.
 */
export const NEAR = { rootMargin: "800px 0px" }
