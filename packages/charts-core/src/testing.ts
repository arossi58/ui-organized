/**
 * What Unovis needs from a document that jsdom does not provide.
 *
 * Unovis measures text and paths as it lays out axes and lines. jsdom has no
 * layout, so in a bare jsdom the axis throws on its first `getBBox`. With these
 * stand-ins a chart mounts and draws its marks, which is enough for unit tests
 * and the smoke gate to count paths and read the readout. Every measurement is
 * a constant, so nothing about geometry can be asserted here; that is the
 * browser gates' job.
 *
 * Published as `@ui-organized/charts-core/testing` so each adapter's tests use
 * the same set. Call it once, before mounting.
 */
export function installChartTestDom(win: Window & typeof globalThis = window): void {
  const svg = win.SVGElement?.prototype as unknown as Record<string, unknown> | undefined;
  if (svg) {
    svg.getBBox ??= () => ({ x: 0, y: 0, width: 40, height: 12 });
    svg.getComputedTextLength ??= () => 40;
    svg.getTotalLength ??= () => 100;
    svg.getPointAtLength ??= () => ({ x: 0, y: 0 });
  }
  const w = win as unknown as Record<string, unknown>;
  w.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  // Reports reduced motion, so every chart redraws in zero time. jsdom has no
  // SVGTransformList, and d3's transform interpolation reads
  // `transform.baseVal` mid-transition; with no transitions nothing reaches
  // it, and a test sees the end state as soon as an update returns.
  w.matchMedia ??= (query: string) => ({
    matches: /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  });
  // Unovis measures label widths on a canvas. Returning nothing makes it fall
  // back to its character-count estimate, instead of jsdom logging "not
  // implemented" for every label.
  const canvas = win.HTMLCanvasElement?.prototype as unknown as
    | { getContext?: unknown }
    | undefined;
  if (canvas) canvas.getContext = () => null;
}
