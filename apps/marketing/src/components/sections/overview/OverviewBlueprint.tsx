import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import "./overview-blueprint.css";

/** The hero's dot pitch (`--dot-grid-size`), so the lattice reads as the same grid. */
const PITCH = 44;

interface TypeGuides {
  cap: number;
  x: number;
  base: number;
}

interface Layout {
  width: number;
  height: number;
  /** The column the cards fill: their left and right edges. */
  left: number;
  right: number;
  /** Where lattice rows fall: on the heading's baseline, every PITCH. */
  rowOffset: number;
  type: TypeGuides | null;
}

const mod = (value: number, by: number) => ((value % by) + by) % by;

/** How far below the top of `ancestor` an element is laid out, ignoring any
 * transform on the way (the heading's Reveal slides it in). */
function layoutTop(el: HTMLElement, ancestor: HTMLElement): number | null {
  let top = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return node === ancestor ? top : null;
}

/** Cap height, x-height and baseline of the heading's first line, from the top
 * of the section. The text's own line box gives the top of the font's ascent. */
function measureType(title: HTMLElement, section: HTMLElement): TypeGuides | null {
  const range = document.createRange();
  range.selectNodeContents(title);
  const line = range.getClientRects()[0];
  const titleTop = layoutTop(title, section);
  const ctx = document.createElement("canvas").getContext("2d");
  if (!line || titleTop === null || !ctx) return null;
  const style = getComputedStyle(title);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const cap = ctx.measureText("H");
  const ex = ctx.measureText("x");
  // The line's offset within the heading is the same, slid in or not.
  const lineTop = titleTop + line.top - title.getBoundingClientRect().top;
  const base = lineTop + cap.fontBoundingBoxAscent;
  return {
    base: Math.round(base),
    cap: Math.round(base - cap.actualBoundingBoxAscent),
    x: Math.round(base - ex.actualBoundingBoxAscent),
  };
}

function measure(section: HTMLElement): Layout | null {
  const stack = section.querySelector(".overview__stack");
  if (!stack) return null;
  const box = section.getBoundingClientRect();
  const column = stack.getBoundingClientRect();
  const title = section.querySelector<HTMLElement>(".overview__head h2");
  const type = title ? measureType(title, section) : null;
  return {
    width: Math.round(box.width),
    height: Math.round(box.height),
    left: Math.round(column.left - box.left),
    right: Math.round(column.right - box.left),
    rowOffset: mod(type?.base ?? 0, PITCH),
    type,
  };
}

/** Short ticks along a guide at every lattice row, longer every fourth. */
function ticks({ height, left, right, rowOffset }: Layout): string {
  let d = "";
  for (let y = rowOffset, n = 0; y <= height; y += PITCH, n++) {
    const len = n % 4 === 0 ? 9 : 5;
    d += `M${left - 0.5} ${y}h${-len}M${right + 0.5} ${y}h${len}`;
  }
  return d;
}

/**
 * The overview's background, drawn like a blueprint: the hero's quiet dot
 * lattice with the section's construction showing through.
 *
 * - Column guides run down the cards' edges, ticked at every lattice row; the
 *   lattice is laid on the heading's baseline and the column's left edge, and
 *   the hero's lattice above is laid to meet it.
 * - The heading carries its typographic guides (cap height, x-height,
 *   baseline), and the column its width as a dimension line.
 * - The card on top of the stack shows as selected (OverviewPanel draws the
 *   box): this sets `data-selected` on it.
 *
 * Everything draws in once, when the section comes into view; under reduced
 * motion it is simply there. Decorative: hidden from assistive tech and
 * click-through.
 */
export function OverviewBlueprint() {
  const layerRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);

  // Measure from the page, and again whenever the section or the fonts change.
  useLayoutEffect(() => {
    const section = layerRef.current?.closest<HTMLElement>(".overview");
    if (!section) return;
    const update = () => {
      const next = measure(section);
      setLayout((prev) =>
        prev && next && JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
      );
    };
    update();
    const sizes = new ResizeObserver(update);
    sizes.observe(section);
    void document.fonts?.ready.then(update);
    return () => sizes.disconnect();
  }, []);

  // Publish the lattice's phase for the hero above, so its dots run on into
  // these without a break: the column offset, and the offset up from the seam
  // between the two sections (hero-showcase.css lays its lattice from there).
  useLayoutEffect(() => {
    const host = layerRef.current?.closest<HTMLElement>("main");
    if (!host || !layout) return;
    host.style.setProperty("--ov-dots-x", `${mod(layout.left - PITCH / 2, PITCH)}px`);
    host.style.setProperty("--ov-dots-b", `${mod(PITCH / 2 - layout.rowOffset, PITCH)}px`);
    return () => {
      host.style.removeProperty("--ov-dots-x");
      host.style.removeProperty("--ov-dots-b");
    };
  }, [layout]);

  // Draw in once the section is in view.
  useEffect(() => {
    const layer = layerRef.current;
    const section = layer?.closest<HTMLElement>(".overview");
    if (!layer || !section) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        layer.setAttribute("data-drawn", "");
        seen.disconnect();
      },
      { threshold: 0.12 },
    );
    seen.observe(section);
    return () => seen.disconnect();
  }, []);

  // The selected card follows the scroll: the top one of those stuck in the stack.
  useEffect(() => {
    const section = layerRef.current?.closest<HTMLElement>(".overview");
    if (!section || !layout) return;
    const cards = Array.from(section.querySelectorAll<HTMLElement>(".ov-panel"));
    let frame = 0;

    const update = () => {
      frame = 0;
      let selected = -1;
      cards.forEach((card, i) => {
        const style = getComputedStyle(card);
        if (style.position !== "sticky") return;
        if (Math.abs(card.getBoundingClientRect().top - parseFloat(style.top)) < 1) selected = i;
      });
      cards.forEach((card, i) => card.toggleAttribute("data-selected", i === selected));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      cards.forEach((card) => card.removeAttribute("data-selected"));
    };
  }, [layout]);

  const style = layout
    ? ({
        "--bp-x": `${mod(layout.left - PITCH / 2, PITCH)}px`,
        "--bp-y": `${mod(layout.rowOffset - PITCH / 2, PITCH)}px`,
      } as CSSProperties)
    : undefined;

  return (
    <div className="ov-bp" ref={layerRef} style={style} aria-hidden="true">
      <div className="ov-bp__dots" />
      {layout && (
        <svg
          className="ov-bp__drawing"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
        >
          {/* Column guides, ticked at every lattice row. */}
          <g className="ov-bp__columns">
            <line x1={layout.left - 0.5} y1={0} x2={layout.left - 0.5} y2={layout.height} />
            <line x1={layout.right + 0.5} y1={0} x2={layout.right + 0.5} y2={layout.height} />
            <path className="ov-bp__ticks" d={ticks(layout)} />
          </g>

          {layout.type && (
            <>
              {/* The column's width, as a dimension line above the heading. */}
              <g className="ov-bp__dimension" transform={`translate(0 ${layout.type.cap - 40})`}>
                <line x1={layout.left} y1={0} x2={layout.right} y2={0} />
                <path
                  className="ov-bp__dimension-ends"
                  d={`M${layout.left - 4} 4l8 -8M${layout.right - 4} 4l8 -8M${layout.left} -7v14M${layout.right} -7v14`}
                />
              </g>

              {/* The heading's typographic guides. */}
              <g className="ov-bp__type">
                {[layout.type.cap, layout.type.x, layout.type.base].map((y, i) => (
                  <line
                    key={i}
                    x1={layout.left - 24}
                    y1={y + 0.5}
                    x2={layout.right + 24}
                    y2={y + 0.5}
                    style={{ "--i": i } as CSSProperties}
                  />
                ))}
              </g>
            </>
          )}
        </svg>
      )}
    </div>
  );
}
