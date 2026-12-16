/**
 * Delays for a staggered list entrance. Non-uniform (the gaps shrink) so it
 * reads as one wave, and capped so a long list is fully in after ~165ms:
 * items further down are below the fold anyway.
 */
const STAGGER_MS = [0, 50, 90, 120, 145, 165];

export function staggerStyle(index: number) {
  const delay = STAGGER_MS[Math.min(index, STAGGER_MS.length - 1)];
  return { "--delay": `${delay}ms` } as React.CSSProperties;
}
