/**
 * Absolute site URL, needed for share links and Open Graph images
 * (messengers require absolute image URLs).
 *
 * APP_URL wins; on Vercel the production domain is provided automatically.
 */
export function getBaseUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}
