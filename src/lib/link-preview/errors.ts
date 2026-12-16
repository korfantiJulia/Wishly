/** A problem we can explain to the user ("the shop took too long…"). */
export class LinkPreviewError extends Error {}

/** The shop refused an automated request (anti-bot protection). */
export class ShopBlockedError extends LinkPreviewError {}

/** Statuses anti-bot protection typically answers with. */
export const BLOCKED_STATUSES = new Set([401, 403, 429]);
