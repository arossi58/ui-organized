import type { ConnectedPosition, FlexibleConnectedPositionStrategy } from "@angular/cdk/overlay";

/**
 * Where an anchored surface sits relative to its trigger, in the two spellings
 * the system uses.
 *
 * ── Two vocabularies, and why both are here ─────────────────────────────────
 *
 * The facade takes `side` + `align` — the pair Base UI used and the one every
 * component in this design system still exposes. Zag takes a single
 * *placement* (`"bottom-start"`), and Ark reflects the **resolved** one back
 * onto the trigger and the content as `data-placement` / `data-side`. Those two
 * attributes are part of the rendered contract the parity gate compares, so
 * Angular has to produce them from whatever the CDK actually chose.
 *
 * The CDK speaks a third vocabulary — four corner keywords per position — and
 * has no name for the result at all. It reports the `ConnectedPosition` object
 * it settled on, by identity. So each candidate is built here *paired with* the
 * placement name it stands for, and the resolved name is recovered by finding
 * the object in the list. Nothing is inferred from geometry, which is the only
 * way this stays correct when the CDK flips a surface for lack of room.
 */

/**
 * How close an anchored surface may come to the window's edge: zag's
 * `overflowPadding`, which every Ark popup uses unchanged (#288). Set it with
 * `withEvenMargin`, never `withViewportMargin` alone.
 */
export const VIEWPORT_MARGIN = 8;

/**
 * Keep `VIEWPORT_MARGIN` on all four sides, both when the strategy pushes a
 * surface back on screen and when it tests whether a position fits.
 *
 * The push already does, as floating-ui's `shift()` does. The fit test does
 * not: `_getOverlayFit` measures from the window's left and top edges and
 * against the width and height less both margins, so it counts the margin twice
 * at the right and bottom and not at all at the left and top. floating-ui's
 * `flip()` pads every side alike. The difference decides placements: a Select
 * list a little wider than a full-width field overflows by the same amount at
 * either alignment, so floating-ui keeps the first, `bottom-start`, while the
 * CDK took `bottom-end` for overflowing less; and a surface near the right
 * edge flipped 8px before an Ark one would.
 *
 * Moving the point it tests by the start margin centres that box. The method is
 * private, so it is wrapped only if it is there; the parity gate's placement
 * checks are what would notice a CDK that renamed it.
 */
export function withEvenMargin(
  strategy: FlexibleConnectedPositionStrategy,
): FlexibleConnectedPositionStrategy {
  type Point = { x: number; y: number };
  const internals = strategy as unknown as {
    _getOverlayFit?: (point: Point, ...rest: unknown[]) => unknown;
  };
  const fit = internals._getOverlayFit;
  if (typeof fit === "function") {
    internals._getOverlayFit = (point, ...rest) =>
      fit.call(strategy, { x: point.x - VIEWPORT_MARGIN, y: point.y - VIEWPORT_MARGIN }, ...rest);
  }
  return strategy.withViewportMargin(VIEWPORT_MARGIN);
}

export type OverlaySide = "top" | "right" | "bottom" | "left";
export type OverlayAlign = "start" | "center" | "end";
/** Zag's spelling: a bare side means centre-aligned. */
export type OverlayPlacement = OverlaySide | `${OverlaySide}-start` | `${OverlaySide}-end`;

export function toPlacement(side: OverlaySide, align: OverlayAlign): OverlayPlacement {
  return align === "center" ? side : (`${side}-${align}` as OverlayPlacement);
}

export function sideOf(placement: OverlayPlacement): OverlaySide {
  return placement.split("-")[0] as OverlaySide;
}

const OPPOSITE: Record<OverlaySide, OverlaySide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/** A CDK position and the placement name it stands for. */
export interface AnchoredPosition {
  placement: OverlayPlacement;
  position: ConnectedPosition;
}

const isVertical = (side: OverlaySide) => side === "top" || side === "bottom";

/**
 * One candidate position.
 *
 * `sideOffset` is the gap along the axis the surface is on — zag calls it
 * `gutter` — and it flips sign with the side, because "8px below" and "8px
 * above" are opposite directions in the CDK's single offset. `alignOffset` runs
 * along the *cross* axis, so which of `offsetX`/`offsetY` it lands in swaps with
 * the orientation.
 */
function positionFor(
  side: OverlaySide,
  align: OverlayAlign,
  sideOffset: number,
  alignOffset: number,
): ConnectedPosition {
  if (isVertical(side)) {
    const x = align === "center" ? "center" : align;
    return {
      originX: x,
      originY: side === "bottom" ? "bottom" : "top",
      overlayX: x,
      overlayY: side === "bottom" ? "top" : "bottom",
      offsetY: side === "bottom" ? sideOffset : -sideOffset,
      offsetX: alignOffset,
    };
  }
  const y = align === "center" ? "center" : align === "start" ? "top" : "bottom";
  return {
    originX: side === "right" ? "end" : "start",
    originY: y,
    overlayX: side === "right" ? "start" : "end",
    overlayY: y,
    offsetX: side === "right" ? sideOffset : -sideOffset,
    offsetY: alignOffset,
  };
}

/**
 * The candidate list the CDK picks from, best first.
 *
 * The preferred placement, then the same alignment on the opposite side, then
 * the two perpendicular sides. That is floating-ui's `flip()` followed by its
 * fallback axis, which is what Ark runs — and it is not academic: the parity
 * harness renders its trigger at the top of the viewport, so a tooltip asking
 * for `top` has nowhere to go and Ark reports `data-placement="bottom"`. Without
 * a fallback here the CDK would leave the surface off-screen and Angular would
 * report a placement it never used.
 */
export function anchoredPositions(
  side: OverlaySide,
  align: OverlayAlign,
  sideOffset: number,
  alignOffset = 0,
  { flipAlignment = false }: AnchoredPositionsOptions = {},
): AnchoredPosition[] {
  const perpendicular: OverlaySide[] = isVertical(side) ? ["right", "left"] : ["bottom", "top"];
  const candidate = (s: OverlaySide, a: OverlayAlign): AnchoredPosition => ({
    placement: toPlacement(s, a),
    position: positionFor(s, a, sideOffset, alignOffset),
  });
  if (!flipAlignment || align === "center") {
    return [side, OPPOSITE[side], ...perpendicular].map((s) => candidate(s, align));
  }
  // floating-ui's `flip()` with `flipAlignment` (its default, and Ark's): the
  // other alignment on the same side, then the opposite side with each.
  const other: OverlayAlign = align === "start" ? "end" : "start";
  return [
    candidate(side, align),
    candidate(side, other),
    candidate(OPPOSITE[side], align),
    candidate(OPPOSITE[side], other),
    ...perpendicular.map((s) => candidate(s, align)),
  ];
}

export interface AnchoredPositionsOptions {
  /**
   * Also try the opposite alignment before changing side, so a `bottom-start`
   * surface under a trigger at the viewport's end lands `bottom-end`, as Ark's
   * Select does. Off by default: the other surfaces were matched to Ark
   * without it.
   */
  flipAlignment?: boolean;
}

/**
 * The candidates as the CDK has to be told them under `dir`.
 *
 * The CDK's `start` and `end` follow the overlay's direction. For a top or
 * bottom surface that is what Ark does too: floating-ui lines `bottom-start` up
 * with the trigger's right edge under rtl, and turns an align offset round. A
 * `left` or `right` side, though, is physical in floating-ui, so under rtl its
 * CDK ends are swapped back. Identity matters (see `AnchoredSurface`), so a
 * left-to-right list comes back as the same objects.
 */
export function forDirection(
  candidates: AnchoredPosition[],
  dir: "ltr" | "rtl",
): AnchoredPosition[] {
  if (dir !== "rtl") return candidates;
  const swap = (x: "start" | "center" | "end") =>
    x === "start" ? "end" : x === "end" ? "start" : x;
  return candidates.map(({ placement, position }) => ({
    placement,
    position: isVertical(sideOf(placement))
      ? { ...position, offsetX: position.offsetX ? -position.offsetX : position.offsetX }
      : { ...position, originX: swap(position.originX), overlayX: swap(position.overlayX) },
  }));
}
