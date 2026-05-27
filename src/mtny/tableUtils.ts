export function sum(a: number[]): number {
  return a.reduce((x, y) => x + y, 0);
}

export function colLineLeft(columnWidths: number[], i: number): number {
  let s = 0;
  for (let k = 0; k <= i; k++) s += columnWidths[k]!;
  return s;
}

export function rowLineTop(rowHeights: number[], i: number): number {
  let s = 0;
  for (let k = 0; k <= i; k++) s += rowHeights[k]!;
  return s;
}

export function scaleArrayToTotal(
  values: number[],
  targetTotal: number,
  minUnit: number,
): number[] {
  const n = values.length;
  const floor = n * minUnit;
  const t = Math.max(targetTotal, floor);
  const cur = sum(values);
  if (cur < 1) return Array.from({ length: n }, () => t / n);
  let next = values.map((w) => (w / cur) * t);
  next = next.map((w) => Math.max(minUnit, w));
  let s = sum(next);
  if (s > t) {
    let over = s - t;
    for (let i = n - 1; i >= 0 && over > 0; i--) {
      const take = Math.min(over, next[i]! - minUnit);
      next[i]! -= take;
      over -= take;
    }
  } else if (s < t) {
    next[n - 1]! += t - s;
  }
  return next;
}
