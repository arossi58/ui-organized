/**
 * A beeswarm: dots placed along one axis at their values, and moved across it
 * only as far as they must to stop overlapping.
 *
 * Dots are placed in order along the axis, each at the free offset nearest the
 * axis line; ties in value go in the order given and offsets above before
 * below, so the same data always comes out the same way. It works in pixels,
 * on positions the axis' scale has already placed, since what overlaps depends
 * on the dots' size on screen. O(n × neighbours): fine for the few hundred
 * dots a beeswarm can show before it should be a violin.
 */
export interface DodgeOptions {
  /** Each dot's radius, in pixels. */
  radius: number;
  /** The gap left between two dots. Default 0. */
  padding?: number;
  /** `both` grows the swarm either side of the line, `positive` to one side. Default `both`. */
  side?: "both" | "positive";
}

/** Each position's offset across the axis, in the input's order. NaN for a position that isn't a number. */
export function dodge(positions: readonly number[], options: DodgeOptions): number[] {
  const { radius, padding = 0, side = "both" } = options;
  const diameter = 2 * radius + padding;
  const reach = diameter * diameter;
  const offsets = positions.map(() => NaN);
  const order = positions
    .map((_, i) => i)
    .filter((i) => Number.isFinite(positions[i]))
    .sort((a, b) => positions[a]! - positions[b]! || a - b);
  const placed: Array<{ x: number; y: number }> = [];
  for (const i of order) {
    const x = positions[i]!;
    const near: Array<{ x: number; y: number }> = [];
    for (let k = placed.length - 1; k >= 0 && x - placed[k]!.x < diameter; k--)
      near.push(placed[k]!);
    const candidates = [0];
    for (const p of near) {
      const dy = Math.sqrt(reach - (x - p.x) ** 2);
      candidates.push(p.y + dy, p.y - dy);
    }
    const y = candidates
      .filter((c) => side === "both" || c >= 0)
      .sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)
      .find((c) => near.every((p) => (x - p.x) ** 2 + (c - p.y) ** 2 >= reach - 1e-6))!;
    offsets[i] = y;
    placed.push({ x, y });
  }
  return offsets;
}
