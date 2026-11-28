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
