export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smoothstep over 0..1. */
export const ease = (t: number) => t * t * (3 - 2 * t);
export const smooth = (from: number, to: number, x: number) => ease(clamp((x - from) / (to - from)));
/** Frame-rate independent approach of `a` towards `b`; `rate` is per second. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));

/**
 * Size of a box in units of the picture it shows, exactly like CSS object-fit, so a shader and the
 * <img> under it crop the same. Both arguments are aspect ratios (width / height).
 */
export function fitOf(box: number, picture: number, fit: string): [number, number] {
  return (box > picture) === (fit === 'contain') ? [box / picture, 1] : [1, picture / box];
}
