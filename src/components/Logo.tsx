/**
 * Wishly's mark: a heart on a rose tile. The same shape is used for the
 * favicon (src/app/icon.svg) and the Apple touch icon (src/app/apple-icon.tsx).
 */
export const LOGO_HEART_PATH =
  "M16 23.5s-7.5-4.6-7.5-10.3a4.3 4.3 0 0 1 7.5-2.9 4.3 4.3 0 0 1 7.5 2.9c0 5.7-7.5 10.3-7.5 10.3z";
export const LOGO_COLOR = "#be123c"; // Tailwind rose-700

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill={LOGO_COLOR} />
      <path d={LOGO_HEART_PATH} fill="#fff" />
    </svg>
  );
}
