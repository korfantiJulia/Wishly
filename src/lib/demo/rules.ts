/** Demo accounts use a reserved domain (.invalid), so they never collide. */
export const DEMO_EMAIL_DOMAIN = "demo.wishly.invalid";
export const DEMO_TTL_HOURS = 24;

export function isDemoEmail(email: string | null | undefined): boolean {
  return !!email?.endsWith(`@${DEMO_EMAIL_DOMAIN}`);
}

/** "Try the demo" sign-in: a fresh account with sample data, no sign-up. */
export const isDemoLoginEnabled = process.env.AUTH_DEMO_LOGIN === "true";
