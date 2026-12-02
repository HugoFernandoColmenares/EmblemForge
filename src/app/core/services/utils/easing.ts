export const easeOutCubic = (value: number): number => 1 - (1 - value) ** 3;

export const easeInCubic = (value: number): number => value ** 3;

export const easeOutBack = (value: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (value - 1) ** 3 + c1 * (value - 1) ** 2;
};

export const easeInOutQuad = (value: number): number =>
  value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2;

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
