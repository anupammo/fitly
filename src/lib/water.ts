// Water is counted in glasses (easy to tap) and shown in millilitres and litres too.
export const GLASS_ML = 250;

/** 3 -> "750 ml", 8 -> "2 L", 9 -> "2.25 L". */
export function waterVolume(glasses: number): string {
  const ml = Math.max(0, Math.round(glasses * GLASS_ML));
  if (ml < 1000) return `${ml} ml`;
  return `${Number((ml / 1000).toFixed(2))} L`;
}

/** "750 ml of 2 L" for a progress line. */
export const waterProgress = (done: number, target: number) => `${waterVolume(done)} / ${waterVolume(target)}`;
