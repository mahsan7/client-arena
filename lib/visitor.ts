const HISTORY_VERSION_KEY = "ca_history_v";

/** Call whenever this browser creates or updates a stored session, so the History list isn't served stale. */
export function markHistoryChanged() {
  try {
    localStorage.setItem(HISTORY_VERSION_KEY, String(Date.now()));
  } catch {
    /* storage unavailable */
  }
}

/**
 * Cache-buster for the (CDN-cached) history list. Stable until this browser changes something, so the first
 * request after a session misses the cache and later ones are still cached. Empty if nothing changed here.
 */
export function historyVersion(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(HISTORY_VERSION_KEY) ?? "";
  } catch {
    return "";
  }
}

export function visitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem("ca_visitor");
    if (!id) {
      id = `v_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
      localStorage.setItem("ca_visitor", id);
    }
    return id;
  } catch {
    return "";
  }
}
