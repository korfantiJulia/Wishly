/**
 * Only allow redirects to paths on our own site. Otherwise
 * /login?callbackUrl=https://evil.example would be an open redirect.
 */
export function safeCallbackUrl(value: unknown, fallback = "/lists"): string {
  if (typeof value !== "string") return fallback;
  // "/path" is fine; "//evil.example" and "/\evil.example" are not.
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return fallback;
  }
  return value;
}
