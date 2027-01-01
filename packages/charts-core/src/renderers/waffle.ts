/**
 * Waffle charts: parts of one whole as a 10 × 10 grid of squares, each one
 * hundredth of it, coloured by the part it counts.
 *
 * Each row of the data is a part, named by `index` and sized by `value`, as a
 * donut's slices are, and folded as a donut folds them: past eight, the
 * smallest go into one "Other" in the other grey (`donutCategories`). Each
 * part's share is rounded to whole squares by the largest remainder, so the
 * squares always number 100: every part takes its share's whole squares, and
 * those left over go to the parts with the largest fractions, ties to the
 * earlier part.
 *
 * `total` sets what the whole grid stands for, for one share against its
 * whole: 73 of 100 members renewed. Squares past the parts are left unfilled,
 * an outline in the gridline grey, as a heatmap's missing cell is. Without it
 * the whole is the parts' sum, and hiding a part from the legend shares the
 * grid among the rest, as a donut's slices share the ring.
 *
 * The squares fill row by row from the top left, part by part in the data's
 * order, drawn by our own grid (`custom/cells.ts`) with square cells and no
 * axes. The pointer reads the part under it; the keyboard steps through the
 * parts in table order.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";

import { GridCells, type GridCell } from "../custom/cells.js";
import { chartLocale, formatValue } from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { donutCategories, paletteSlots, type DonutCategory } from "../series.js";
import { readChartTheme } from "../theme.js";
import { CHART_CLASS } from "../frame.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { muteAllBut } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

export interface WaffleChartSpec extends ChartSpecBase {
  kind: "waffle";
  /** The field naming each part. */
  index: string;
  /** The field holding each part's size. */
  value: string;
  hidden?: readonly string[];
  /** What the whole grid stands for. Default: the shown parts' sum; a total below it is ignored. */
  total?: number;
  otherLabel?: string;
}

/** The grid's side: 10 squares across and 10 down, a hundred in all. */
export const WAFFLE_SIDE = 10;
const SQUARES = WAFFLE_SIDE * WAFFLE_SIDE;

/** The class each square takes besides `chart__cell`, for the waffle's own rules (`styles/custom.css`). */
export const WAFFLE_CELL_CLASS = "chart__waffle-cell";

/**
 * Whole counts in proportion to `values`, adding up to exactly `count`: each
 * takes the whole part of its share, and what is left goes one each to those
 * with the largest fractions, ties to the earlier. A negative value counts
 * as 0; with nothing to share, every count is 0.
 */
export function largestRemainder(values: readonly number[], count: number): number[] {
  const sizes = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const sum = sizes.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return sizes.map(() => 0);
  const exact = sizes.map((v) => (v / sum) * count);
  const counts = exact.map(Math.floor);
  const left = count - counts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((e, i) => ({ i, fraction: e - counts[i]! }))
    // Fractions within float noise of each other are ties, so ties go to the earlier.
    .sort((a, b) => {
      const d = b.fraction - a.fraction;
      return Math.abs(d) > 1e-9 ? d : a.i - b.i;
    });
  for (let k = 0; k < left; k++) counts[order[k]!.i]!++;
  return counts;
}

export interface WaffleLayout {
  categories: DonutCategory[];
  /** What the grid stands for: the total, or the shown parts' sum. */
  whole: number;
  /** Each category's squares, in `categories`' order; a hidden one has none. */
  counts: number[];
  /** The squares left unfilled, past the parts. */
  rest: number;
}

/** The parts, the whole and each part's squares, as the model's table reads them too. */
export function waffleLayout(
  spec: Pick<
    WaffleChartSpec,
    "data" | "index" | "value" | "hidden" | "total" | "otherLabel" | "palette"
  >,
): WaffleLayout {
  const categories = donutCategories(
    spec.data,
    spec.index,
    spec.value,
    spec.hidden,
    spec.otherLabel,
    paletteSlots(spec.palette),
  );
  const sizes = categories.map((c) => (c.hidden ? 0 : Math.max(0, c.value)));
  const sum = sizes.reduce((a, b) => a + b, 0);
  const total = spec.total !== undefined && Number.isFinite(spec.total) ? spec.total : 0;
  const whole = Math.max(sum, total);
  // The unfilled rest is a share like any other, so the squares still number 100.
  const all = largestRemainder([...sizes, whole - sum], SQUARES);
  const rest = whole > 0 ? all.pop()! : SQUARES;
  return { categories, whole, counts: whole > 0 ? all : sizes.map(() => 0), rest };
}

function waffleStructure(): string {
  return "waffle";
}

/** Draws `waffle` specs. */
export const waffleRenderer: ChartRenderer<WaffleChartSpec> = {
  structureOf: waffleStructure,
  create: createWaffle,
};

interface WaffleBuild {
  cells: GridCell[];
  /** The parts the keyboard steps through: the shown ones, in table order. */
  steps: DonutCategory[];
  marks: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  row(category: DonutCategory): ReadoutRow;
}

function buildWaffle(element: HTMLElement, spec: WaffleChartSpec): WaffleBuild {
  const theme = readChartTheme(element);
  const layout = waffleLayout(spec);
  const share = new Intl.NumberFormat(chartLocale(spec.locale), {
    style: "percent",
    maximumFractionDigits: 1,
  });

  const cells: GridCell[] = [];
  const square = (colorVar?: string, group?: string) => {
    const i = cells.length;
    const cell: GridCell = {
      key: `${i}`,
      column: i % WAFFLE_SIDE,
      row: Math.floor(i / WAFFLE_SIDE),
    };
    if (colorVar) cell.colorVar = colorVar;
    if (group !== undefined) cell.group = group;
    cells.push(cell);
  };
  layout.categories.forEach((c, i) => {
    for (let k = 0; k < layout.counts[i]!; k++) square(c.colorVar, c.key);
  });
  for (let k = 0; k < layout.rest; k++) square();

  return {
    cells,
    steps: layout.categories.filter((c) => !c.hidden),
    marks: {
      gap: 2,
      radius: theme.donutRadius,
      square: true,
      cellClass: WAFFLE_CELL_CLASS,
    },
    container: {
      height: spec.height,
      duration: duration(),
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      // Rows read down from the top, as the squares fill.
      yDirection: "south",
      xDomain: [-0.5, WAFFLE_SIDE - 0.5],
      yDomain: [-0.5, WAFFLE_SIDE - 0.5],
    },
    tooltip: spec.tooltip ?? true,
    row: (c) => ({
      label: layout.whole > 0 ? `${c.label}, ${share.format(c.value / layout.whole)}` : c.label,
      value: formatValue(c.value, spec.valueFormat, spec.locale),
      colorVar: c.colorVar,
      shape: "rect",
    }),
  };
}

function createWaffle(
  element: HTMLElement,
  first: WaffleChartSpec,
): ChartInstance<WaffleChartSpec> {
  const doc = element.ownerDocument;
  let build = buildWaffle(element, first);
  const marks = new GridCells(build_(build.marks));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({ ...build.container, components: [part(marks)], tooltip });
  const container = holder(
    new XYContainer<GridCell>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.cells,
    ),
  );

  /** Mark every square of one part, and only those, so the stylesheet sets the others back. */
  const markPart = (key: string | null) => {
    for (const el of element.querySelectorAll(`.${WAFFLE_CELL_CLASS}`)) {
      el.classList.remove(CHART_CLASS.activeMark);
    }
    if (key !== null) {
      for (const el of marks.groupElements(key)) el.classList.add(CHART_CLASS.activeMark);
    }
  };

  // The part the keyboard or a pin is showing, which hover leaves alone, and
  // the part the pointer is reading: places in `build.steps`.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => readoutElement(doc, null, [build.row(build.steps[i]!)]);
  /** The square a part's readout points at: the one under the pointer, or its first. */
  const anchorOf = (i: number, cell?: number) =>
    (cell === undefined ? undefined : marks.cellElement(cell)) ??
    marks.groupElements(build.steps[i]!.key)[0];

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const cell = marks.cellAt(event.clientX, event.clientY);
    const group = cell === undefined ? undefined : build.cells[cell]?.group;
    const next = group === undefined ? undefined : build.steps.findIndex((c) => c.key === group);
    const step = next === undefined || next < 0 ? undefined : next;
    const el = step === undefined ? undefined : anchorOf(step, cell);
    if (step !== undefined && el) {
      // A part's readout follows the pointer from square to square.
      if (step !== hovered) tooltip.render(readout(step));
      tooltip.placeByElement(el);
    } else {
      tooltip.hide();
    }
    if (step !== hovered) markPart(step === undefined ? null : build.steps[step]!.key);
    hovered = step;
  };
  const onPointerLeave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    markPart(null);
  };
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerleave", onPointerLeave);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? build.steps.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const category = build.steps[i]!;
      const el = anchorOf(i);
      if (el) tooltip?.hold(readout(i), el);
      markPart(category.key);
      return readoutText(null, [build.row(category)]);
    },
    stepAt(_target, point) {
      // A click pins the part the pointer is reading. Read from the point: a
      // tap moves no pointer first.
      const cell = point && marks.cellAt(point.clientX, point.clientY);
      const group = cell == null ? undefined : build.cells[cell]?.group;
      const i = group === undefined ? -1 : build.steps.findIndex((c) => c.key === group);
      return i < 0 ? hovered : i;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markPart(null);
    },
  };

  return {
    structure: waffleStructure(),
    interaction,
    highlight(key) {
      const drawn = key !== null && build.steps.some((c) => c.key === key);
      muteAllBut(element, drawn ? key : null);
    },
    update(spec) {
      build = buildWaffle(element, spec);
      marks.setConfig(build_(build.marks));
      // A part shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.cells as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}
