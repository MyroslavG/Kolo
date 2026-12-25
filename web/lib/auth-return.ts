// Accept only same-site routes, including their search parameters and anchors.
export function authReturnPath(value: unknown, fallback = "/") {
  if (typeof value !== "string" || !value.startsWith("/") || /^\/[\/\\]|[\u0000-\u001f\u007f]/.test(value)) {
    return fallback;
  }

  try {
    const url = new URL(value, "https://kolo.invalid");
    if (url.origin !== "https://kolo.invalid" || url.pathname.startsWith("//") || url.pathname.startsWith("/auth/")) {
      return fallback;
    }
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
