import { Directionality } from "@angular/cdk/bidi";
import type { FlexibleConnectedPositionStrategy, Overlay, OverlayRef } from "@angular/cdk/overlay";
import { inject, signal, type WritableSignal } from "@angular/core";
import type { Subscription } from "rxjs";
import type { AnchoredPosition, OverlayPlacement } from "../overlay/anchor.js";
import { forDirection, sideOf, withEvenMargin } from "../overlay/anchor.js";
import { createSurface } from "../overlay/surface.js";

/**
 * Where a right-click landed, or the corner a menu opened without one hangs
 * from, in viewport coordinates.
 */
export interface AnchorPoint {
  x: number;
  y: number;
}

/**
 * `AnchoredSurface`'s sibling, for a surface pinned to a **cursor** rather than
 * to a trigger.
 *
 * ── Why this is not `AnchoredSurface` with a different argument ─────────────
 *
 * Two reasons, and the second is the one that shows up in a DOM diff.
 *
 * The CDK anchors a `FlexibleConnectedPositionStrategy` to an element *or* to a
 * point — `flexibleConnectedTo` takes both — but `AnchoredSurface` narrows the
 * type to `HTMLElement`, because every other overlay in this library hangs off
 * a trigger it can point at. A context menu has no such element: the trigger is
 * an area, and the menu appears where the pointer was.
 *
 * More importantly, the point is not always a pointer's. A menu opened
 * declaratively (`[open]="true"`, no right-click) hangs from the start corner
 * of its trigger area (#363), which the menu works out and hands in with
 * `byPointer: false`. The two differ in one thing a DOM diff sees: zag names
 * the content after the context trigger only once a pointer has given it an
 * `anchorPoint`, so `anchored` reports a pointer's placement alone, and is
 * forgotten on close, when zag clears its point. Placement is published either
 * way, once a point has been given: until then the CDK would report a side the
 * menu never used.
 *
 * Everything else — the candidate list, how a resolved placement is recovered
 * from the object the CDK chose rather than guessed from geometry — is the same
 * mechanism, imported from the same place.
 *
 * ── One difference, measured and deliberately not reproduced ────────────────
 *
 * Ark's context menu lands **4px to the left** of a right-click; this one lands
 * on it. The 4px is `@zag-js/popper`'s `arrowPadding`, and it applies even though
 * no arrow is rendered: `getArrowMiddleware` installs floating-ui's `arrow()`
 * unconditionally, handing it a throwaway `<div>` when there is none, and
 * against a zero-size anchor that padding pushes the surface a whole
 * `arrowPadding` along the cross axis. It is constant — four pixels whatever
 * `sideOffset` is — and it is an artefact of a middleware that is otherwise
 * doing nothing. The CDK has no arrow middleware to reproduce it with, and the
 * DOM contract compares attributes rather than geometry, so the two differ by
 * four pixels here and agree on everything the gate reads. A menu opened
 * without a pointer agrees to the pixel: the Ark libraries place that one with
 * `arrowPadding: 0`, so it sits exactly at its trigger area's corner.
 */
export class PointerSurface {
  /** `null` until the surface has actually been placed, by a pointer or at its area's corner. */
  readonly placement: WritableSignal<OverlayPlacement | null> = signal(null);

  private ref?: OverlayRef;
  private strategy?: FlexibleConnectedPositionStrategy;
  private candidates: AnchoredPosition[] = [];
  private changes?: Subscription;
  private latest: OverlayPlacement | null = null;
  private point: AnchorPoint | null = null;
  private byPointer = false;

  /** The component's direction, as in `AnchoredSurface`. */
  constructor(
    private readonly overlay: Overlay,
    private readonly directionality: Directionality = inject(Directionality),
  ) {}

  get overlayRef(): OverlayRef | undefined {
    return this.ref;
  }

  /**
   * Whether a right-click (or a long press) placed this surface since it was
   * last released: zag's `anchorPoint`, which it clears when the menu closes.
   */
  get anchored(): boolean {
    return this.byPointer;
  }

  /**
   * Where the surface was last placed, or `null`.
   *
   * Exposed because it is the only way to check *where* a context menu went
   * without a layout engine: jsdom measures every element as zero, so the CDK
   * has nothing to position against and a spec asserting coordinates would be
   * asserting zeroes. This is the input to that positioning, and it is what a
   * wrong pointer handler gets wrong.
   */
  get anchorPoint(): AnchorPoint | null {
    return this.point;
  }

  /** The side half of the resolved placement, which Ark emits separately. */
  side(): string | null {
    const placement = this.placement();
    return placement ? sideOf(placement) : null;
  }

  create(candidates: AnchoredPosition[]): OverlayRef {
    this.candidates = forDirection(candidates, this.directionality.value);
    this.strategy = withEvenMargin(
      this.overlay
        .position()
        // A zero-size origin: the cursor is a point, and giving it width would
      // offset the menu by half a phantom box. Replaced on every right-click.
      .flexibleConnectedTo({ x: 0, y: 0, width: 0, height: 0 })
      .withPositions(this.candidates.map((candidate) => candidate.position))
      // Push, but do not shrink — see `AnchoredSurface` for why narrowing a
      // menu to fit is the wrong kind of accommodation.
        .withFlexibleDimensions(false)
        .withPush(true)
        .withGrowAfterOpen(true),
    );

    this.changes = this.strategy.positionChanges.subscribe((change) => {
      const match = this.candidates.find((candidate) => candidate.position === change.connectionPair);
      if (!match) return;
      this.latest = match.placement;
      if (this.point) this.placement.set(this.latest);
    });

    this.ref = createSurface(this.overlay, {
      positionStrategy: this.strategy,
      // Reposition rather than block: the menu belongs to a point in the page,
      // and the page is still the user's to scroll.
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      direction: this.directionality,
    });
    return this.ref;
  }

  /** Called when `sideOffset` or `alignOffset` changes. */
  setCandidates(candidates: AnchoredPosition[]): void {
    this.candidates = forDirection(candidates, this.directionality.value);
    if (!this.strategy) return;
    this.strategy.withPositions(this.candidates.map((candidate) => candidate.position));
    if (this.point && this.ref?.hasAttached()) this.ref.updatePosition();
  }

  /**
   * Put the surface at `point`, and start reporting a placement.
   *
   * `byPointer: false` for a menu opened without a right-click, which hangs
   * from its trigger area's corner instead and is not `anchored`.
   *
   * Called after the popup has been refreshed for the open state, never before:
   * a `hidden` popup has no height, and the CDK picks a candidate by asking
   * which one fits.
   */
  placeAt(point: AnchorPoint, { byPointer = true }: { byPointer?: boolean } = {}): void {
    this.point = point;
    if (byPointer) this.byPointer = true;
    this.strategy?.setOrigin({ ...point, width: 0, height: 0 });
    this.ref?.updatePosition();
    // Published even when `updatePosition` had nothing to say: the CDK only
    // emits when the chosen position *changes*.
    this.placement.set(this.latest);
  }

  /** Forget the pointer, as zag does on close: the next open without one is not `anchored`. */
  release(): void {
    this.byPointer = false;
  }

  dispose(): void {
    this.changes?.unsubscribe();
    this.ref?.dispose();
  }
}
