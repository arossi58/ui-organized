/**
 * Points counted into hexagons, for a scatter with too many points to see one
 * by one. Pointy-topped hexagons tile the plot in pixel space (as d3-hexbin
 * lays them), so a hexagon is the same size on screen whatever the scales.
 */
export interface HexBin {
  /** The hexagon's centre, in pixels. */
  x: number;
  y: number;
  count: number;
  /** The input points inside it, by index. */
  indexes: number[];
}

/** Hexagons with at least one point, row by row from the top, left to right. */
export function hexbin(points: readonly (readonly [number, number])[], radius: number): HexBin[] {
  const dx = radius * 2 * Math.sin(Math.PI / 3);
  const dy = radius * 1.5;
  const bins = new Map<string, HexBin & { row: number; col: number }>();
  points.forEach(([x, y], index) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const py = y / dy;
    let row = Math.round(py);
    const px = x / dx - (row & 1) / 2;
    let col = Math.round(px);
    const py1 = py - row;
    // Near a row boundary the nearest centre may be in the next row: compare
    // the two in pixels. (d3-hexbin compares them in grid units, which stretch
    // x by dx and y by dy, and so puts some points near a corner in the wrong
    // hexagon.)
    if (Math.abs(py1) * 3 > 1) {
      const px1 = px - col;
      const col2 = col + (px < col ? -1 : 1) / 2;
      const row2 = row + (py < row ? -1 : 1);
      const px2 = px - col2;
      const py2 = py - row2;
      if ((px1 * dx) ** 2 + (py1 * dy) ** 2 > (px2 * dx) ** 2 + (py2 * dy) ** 2) {
        col = col2 + (row & 1 ? 1 : -1) / 2;
        row = row2;
      }
    }
    const id = `${col},${row}`;
    let bin = bins.get(id);
    if (!bin) {
      bin = { x: (col + (row & 1) / 2) * dx, y: row * dy, count: 0, indexes: [], row, col };
      bins.set(id, bin);
    }
    bin.count++;
    bin.indexes.push(index);
  });
  return [...bins.values()]
    .sort((a, b) => a.row - b.row || a.col - b.col)
    .map(({ x, y, count, indexes }) => ({ x, y, count, indexes }));
}

/** A hexagon of `radius` around 0,0, as an SVG path: translate it to a bin's centre. */
export function hexagonPath(radius: number): string {
  const corners = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3;
    const x = Math.sin(angle) * radius;
    const y = -Math.cos(angle) * radius;
    return `${+x.toFixed(3)},${+y.toFixed(3)}`;
  });
  return `M${corners.join("L")}Z`;
}
