// Minimal tracking facade. No analytics provider exists in the app yet (to confirm),
// so events go to a pluggable handler; by default they are logged in dev only.
let handler = (name, props) => {
  if (import.meta.env?.DEV) console.debug("[track]", name, props);
};

export function setTrackingHandler(fn) {
  handler = fn;
}

export function track(name, props = {}) {
  handler(name, props);
}

export const EVENTS = {
  SEARCH: "menu_search_submitted",
  FILTER: "menu_filter_applied",
  NO_RESULTS: "menu_no_results_shown",
  RESET: "menu_filters_reset",
};
