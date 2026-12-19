export const parts = ['Left', 'Right', 'Case'] as const;
export type Part = (typeof parts)[number];
export function identify(label: string): Part | undefined {
  const words = label.toLowerCase().split(/[^a-z]+/);
  const found = parts.filter((p) => words.includes(p.toLowerCase()));
  return found.length === 1 ? found[0] : undefined;
}
export function difference(left?: number, right?: number) {
  return left == null || right == null ? null : Math.abs(left - right);
}
