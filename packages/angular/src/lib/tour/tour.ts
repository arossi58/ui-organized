import { Directionality } from "@angular/cdk/bidi";
import {
  Overlay,
  type FlexibleConnectedPositionStrategy,
  type OverlayRef,
  type PositionStrategy,
} from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import {
  ApplicationRef,
  Component,
  DOCUMENT,
  EmbeddedViewRef,
  OnDestroy,
  OnInit,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import type { Subscription } from "rxjs";
import {
  TOUR_GUTTER,
  defaultTourActions,
  growTourRect,
  logicalKey,
  scrollTourTargetIntoView,
  tourClipPath,
  tourStyles,
  type ControlSize,
  type TourRect,
  type TourVariants,
} from "@ui-organized/core";
import { injectDirection } from "../direction.js";
import { stateFlag } from "../part.js";
import { HostPresence } from "../host-presence.js";
import { UioButton } from "../button/button.js";
import { UioIcon } from "../icons/icon.js";
import { nextMachineId } from "../part-ids.js";
import { flushNow } from "../overlay/flush.js";
import { focusInside } from "../overlay/focus.js";
import { createSurface, raiseSurface, setSurfaceInteractive } from "../overlay/surface.js";
import {
  anchoredPositions,
  forDirection,
  sideOf,
  withEvenMargin,
  type AnchoredPosition,
  type OverlayAlign,
  type OverlayPlacement,
  type OverlaySide,
} from "../overlay/anchor.js";
import { glyph } from "../icons/glyph.js";

export type TourSize = ControlSize;
export type TourVariant = NonNullable<TourVariants["variant"]>;
export type TourStepType = "tooltip" | "dialog" | "wait" | "floating";
export type TourActionKind = "next" | "prev" | "dismiss" | "skip";

export interface TourStepAction {
  /** Button text. */
  label: string;
  /** What the button does. Defaults to `next`. */
  action?: TourActionKind;
}

export interface TourStep {
  /** Unique across the tour. This is what `stepId` names. */
  id: string;
  title: string;
  description: string;
  /** Returns the element to highlight. Omit for a centred, modal step. */
  target?: () => HTMLElement | null;
  /** Inferred from `target` when omitted — see `normalizeTourStep`. */
  type?: TourStepType;
  placement?: string;
  actions?: TourStepAction[];
  /** Dims the rest of the page. Defaulted by the normaliser, not here. */
  backdrop?: boolean;
  /** Points an arrow at the target. Defaulted by the normaliser. */
  arrow?: boolean;
}

const CLOSE_ICON_SIZE = 16;

/** zag's `arrowPadding`: how close the arrow may come to the card's corner. */
const ARROW_PADDING = 4;

const NO_RECT: TourRect = { x: 0, y: 0, width: 0, height: 0 };

function sameRect(a: TourRect | undefined, b: TourRect): boolean {
  return !!a && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

const SIDES: readonly OverlaySide[] = ["top", "right", "bottom", "left"];

/** A step's `placement`, split the way the CDK candidates want it. */
function parsePlacement(placement: string | undefined): { side: OverlaySide; align: OverlayAlign } {
  const [side, align] = (placement ?? "bottom").split("-");
  return {
    side: SIDES.includes(side as OverlaySide) ? (side as OverlaySide) : "bottom",
    align: align === "start" || align === "end" ? align : "center",
  };
}

/** zag's `isTooltipPlacement`: anything but `center` names a side. */
const isTooltipPlacement = (placement: string | null): placement is string =>
  placement != null && placement !== "center";

/** Rotates the arrow tip to point back at the target, as zag's popper does. */
const ARROW_TIP_ROTATION: Record<OverlaySide, string> = {
  bottom: "rotate(45deg)",
  left: "rotate(135deg)",
  top: "rotate(225deg)",
  right: "rotate(315deg)",
};

/**
 * Fill in a step's implied fields, exactly as zag's `normalizeStep` does.
 *
 * The order of the branches is the whole of it, and it is not intuitive: a step
 * with `type: "wait"` and **no target** falls into the *dialog* branch, because
 * `target == null` is tested before the type is — so it keeps its own `type` (the
 * spread comes last) while picking up `backdrop: true` from a branch it does not
 * belong to. Nothing shows it today, because zag 1.49 keeps the tour closed at
 * a waiting step with no target (see `open`), but the step's fields are still
 * what the machine holds, so they are reproduced exactly.
 *
 * Exported so `tour.spec.ts` can hold every branch against the values a running
 * `@ark-ui/react` Tour rendered.
 */
export function normalizeTourStep(step: TourStep): TourStep {
  if (step.type === "floating") {
    return { backdrop: false, arrow: false, placement: "bottom-end", ...step };
  }
  if (step.target == null || step.type === "dialog") {
    return { type: "dialog", placement: "center", backdrop: true, ...step };
  }
  if (!step.type || step.type === "tooltip") {
    return { type: "tooltip", arrow: true, backdrop: true, ...step };
  }
  return step;
}

/** A `wait` step is a pause for the app, not a card, so it is not counted. */
export const effectiveTourSteps = (steps: readonly TourStep[]): TourStep[] =>
  steps.filter((step) => step.type !== "wait");

/**
 * The "N of M" a tour reads out.
 *
 * Both halves come from the *effective* steps, so a waiting step reads "0 of 1"
 * rather than "1 of 2" — it is not one of the cards being counted, and its own
 * index among them is -1.
 */
export function tourProgressText(steps: readonly TourStep[], stepId: string | null): string {
  const effective = effectiveTourSteps(steps);
  const index = stepId == null ? -1 : effective.findIndex((step) => step.id === stepId);
  return `${index + 1} of ${effective.length}`;
}

/**
 * A guided walkthrough: a card per step, over a dimmed page.
 *
 * ```html
 * <uio-tour [steps]="steps" [(stepId)]="stepId" />
 * ```
 *
 * ── A `stepId` opens the tour, the first one included ──────────────────────
 *
 * A tour rendered with `stepId` naming a step opens at it, as the other three
 * do on zag 1.43 and later, whose START clears the step before setting it so the
 * machine's watch fires even for the id it was seeded with. (On zag 1.41 that
 * tour stayed closed, and so did this one.) An id that names no step leaves it
 * closed. Opening from an interaction is still the safer habit for a tooltip
 * step, whose target has to be in the page to be measured.
 *
 * ── Where the numbers come from ────────────────────────────────────────────
 *
 * `hasNextStep` and `hasPrevStep` — which decide the Back and Next buttons'
 * `disabled` — count **all** the steps, while the progress text counts only the
 * effective ones. The two disagree for a tour containing a `wait` step, and the
 * disagreement is zag's rather than a slip: a waiting step is a real place in the
 * sequence and not a card to be numbered.
 *
 * ── Two surfaces, in viewport coordinates ──────────────────────────────────
 *
 * The other three libraries run zag's machine, which measures in *document*
 * coordinates: an absolutely positioned backdrop as tall as the page, with the
 * target cut out of it, and a card placed by floating-ui. Angular has no machine
 * and the CDK shows its overlays in the browser's top layer, where everything is
 * placed against the window. So this draws the same picture in the window's
 * coordinates and keeps it current as the page scrolls:
 *
 * - the **scrim** — backdrop and spotlight — is one surface, the backdrop fixed
 *   over the window with the target's rect cut out of it (`tourClipPath`, zag's
 *   own path), and the spotlight fixed over the same rect;
 * - the **card** is a second surface, shown after the scrim so it paints over
 *   it. A tooltip step pins it to the target with the CDK's connected strategy,
 *   which flips and pushes it the way floating-ui does; any other step centres
 *   it, through the stylesheet.
 *
 * They are two because the connected strategy moves its pane with a
 * `transform`, and a transformed ancestor would turn the backdrop's `fixed`
 * into "fixed to the card".
 */
@Component({
  selector: "uio-tour",
  host: {
    // Rendered in the browser, not hydrated: see "Server rendering" in overlay/surface.ts.
    ngSkipHydration: "true",
  },
  standalone: true,
  exportAs: "uioTour",
  providers: [HostPresence],
  imports: [UioButton, UioIcon],
  template: `
    <!-- See the note in "UioPopover" for why the container is not on the host. -->
    <ng-container #anchor />
    <ng-template #scrim>
      <div
        class="tour__backdrop"
        data-scope="tour"
        data-part="backdrop"
        [id]="partId('backdrop')"
        [attr.hidden]="backdropHidden() ? '' : null"
        [attr.data-state]="state()"
        [attr.data-type]="step()?.type ?? null"
        [attr.data-instant]="flag(instant())"
        [attr.style]="backdropStyle()"
      ></div>

      <!--
        The cut-out over the highlighted element. Hidden until a step both is
        showing and has a target to point at, which is why a dialog step never
        shows one.
      -->
      <div
        class="tour__spotlight"
        data-scope="tour"
        data-part="spotlight"
        [attr.hidden]="spotlightHidden() ? '' : null"
        [attr.data-state]="state()"
        [attr.data-instant]="flag(instant())"
        [attr.style]="spotlightStyle()"
      ></div>
    </ng-template>

    <ng-template #card>
      <div
        class="tour__positioner"
        data-scope="tour"
        data-part="positioner"
        [id]="partId('positioner')"
        [attr.data-type]="step()?.type ?? null"
        [attr.data-placement]="placement()"
        [attr.data-side]="side()"
        [attr.data-instant]="flag(instant())"
        [attr.style]="positionerStyle()"
      >
        <div
          [class]="contentClass()"
          data-scope="tour"
          data-part="content"
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-atomic="true"
          tabindex="-1"
          [id]="partId('content')"
          [attr.hidden]="open() ? null : ''"
          [attr.data-state]="state()"
          [attr.data-type]="step()?.type ?? null"
          [attr.data-placement]="placement()"
          [attr.data-side]="side()"
          [attr.data-step]="step()?.id ?? null"
          [attr.aria-labelledby]="partId('title')"
          [attr.aria-describedby]="partId('desc')"
          (keydown)="onKeydown($event)"
        >
          <!--
            Placed along the card's edge by "positionArrow" once the card has
            been positioned; the size and the offsets are zag's popper styles.
          -->
          @if (step()?.arrow) {
            <div
              class="tour__arrow"
              data-scope="tour"
              data-part="arrow"
              [id]="partId('arrow')"
              style="position: absolute; width: var(--arrow-size); height: var(--arrow-size); --arrow-size-half: calc(var(--arrow-size) / 2); --arrow-offset: calc(var(--arrow-size-half) * -1);"
            >
              <div
                class="tour__arrow-tip"
                data-scope="tour"
                data-part="arrow-tip"
                style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: inherit; background: var(--arrow-background);"
                [style.transform]="arrowTipTransform()"
              ></div>
            </div>
          }

          <div class="tour__header">
            <h2
              class="tour__title text-strong-body-large"
              data-scope="tour"
              data-part="title"
              [id]="partId('title')"
              [attr.data-placement]="labelPlacement()"
              [attr.data-side]="labelSide()"
              >{{ step()?.title ?? "" }}</h2
            >
            <button
              class="tour__close"
              data-scope="tour"
              data-part="close-trigger"
              type="button"
              aria-label="End tour"
              [attr.data-type]="step()?.type ?? null"
              (click)="dismiss()"
            >
              <span uioIcon [name]="glyph('close')" [size]="CLOSE_ICON_SIZE"></span>
            </button>
          </div>

          <div
            class="tour__description text-default-body-medium"
            data-scope="tour"
            data-part="description"
            [id]="partId('desc')"
            [attr.data-placement]="labelPlacement()"
            [attr.data-side]="labelSide()"
            >{{ step()?.description ?? "" }}</div
          >

          <div class="tour__footer">
            @if (showProgress()) {
              <div class="tour__progress" data-scope="tour" data-part="progress-text">{{
                progressText()
              }}</div>
            }
            <div class="tour__actions">
              @for (action of actions(); track $index) {
                <button
                  uioButton
                  type="button"
                  data-scope="tour"
                  data-part="action-trigger"
                  [intent]="isPrimary(action) ? 'primary' : 'secondary'"
                  [size]="size()"
                  [attr.data-type]="actionType(action)"
                  [attr.aria-label]="action.label"
                  [disabled]="actionDisabled(action)"
                  [attr.data-disabled]="flag(actionDisabled(action))"
                  (click)="run(action)"
                >{{ action.label }}</button>
              }
            </div>
          </div>
        </div>
      </div>
    </ng-template>
  `,
})
export class UioTour implements OnInit, OnDestroy {
  protected readonly glyph = glyph;
  readonly steps = input<TourStep[]>([]);
  /**
   * The step to show, by id.
   *
   * Naming a step opens the tour there, on first render as well as after it;
   * see the class note.
   */
  readonly stepId = model<string | null>(null);
  readonly stepIdChange = output<string | null>();
  readonly size = input<TourSize>("md");
  readonly variant = input<TourVariant>("default");
  readonly showProgress = input(true, { transform: booleanAttribute });
  /**
   * The label of the button that ends the tour on its last step. Steps that
   * name no actions get Back and Next, and the last of them Back and this.
   */
  readonly doneLabel = input("Done");
  /** Corner radius of the spotlight cutout, in pixels. */
  readonly spotlightRadius = input(4);
  /** Blocks interaction with the page behind the tour. */
  readonly preventInteraction = input(false, { transform: booleanAttribute });
  /** Closes when clicking outside the card. */
  readonly closeOnInteractOutside = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });

  protected readonly CLOSE_ICON_SIZE = CLOSE_ICON_SIZE;
  protected readonly flag = stateFlag;

  private readonly machine = nextMachineId();
  /**
   * `tour-<part>-<machine>`, which is neither of the two shapes the rest of the
   * library uses. zag builds this component's ids that way and the parity gate
   * compares references rather than literals, so the spelling is reproduced to
   * keep a DOM diff between the four libraries readable.
   */
  protected partId(part: string): string {
    return `tour-${part}-${this.machine}`;
  }

  /** Whether the tour is under way, at a step, whether or not anything shows. */
  private readonly running = signal(false);

  /**
   * Whether the card is up, which is `running` except at a waiting step.
   *
   * zag 1.49 routes a `wait` step with no target to its `running.waiting`
   * state, which is tagged closed: the card, backdrop and spotlight all stay
   * hidden while the app does whatever the step waits for, and `next()` still
   * moves the tour on. A waiting step that does name a target is resolved and
   * shown like any other.
   */
  protected readonly open = computed(() => {
    if (!this.running()) return false;
    const step = this.step();
    return !(step?.type === "wait" && step.target == null);
  });
  protected readonly state = computed(() => (this.open() ? "open" : "closed"));

  protected readonly step = computed(() => {
    const id = this.stepId();
    if (id == null) return null;
    const found = this.steps().find((step) => step.id === id);
    return found ? normalizeTourStep(found) : null;
  });

  /** The index among *all* steps, which is what the two buttons are decided by. */
  private readonly stepIndex = computed(() => {
    const id = this.stepId();
    return id == null ? -1 : this.steps().findIndex((step) => step.id === id);
  });
  private readonly hasNextStep = computed(() => this.stepIndex() < this.steps().length - 1);
  private readonly hasPrevStep = computed(() => this.stepIndex() > 0);

  protected readonly progressText = computed(() =>
    tourProgressText(this.steps(), this.stepId()),
  );

  /**
   * Steps fill in a Back/Next row when they do not name their own, and the last
   * step a Back/Done one, so the tour can be finished from its own buttons.
   */
  protected readonly actions = computed((): TourStepAction[] => {
    const step = this.step();
    if (!step) return [];
    return step.actions ?? defaultTourActions(this.steps(), step.id, this.doneLabel());
  });
  /** Whether the row on show is the default one rather than the step's own. */
  private readonly defaulted = computed(() => this.step() != null && this.step()!.actions == null);

  protected readonly contentClass = computed(() =>
    tourStyles({ size: this.size(), variant: this.variant() }),
  );

  /**
   * The placement the card is showing at, zag's `currentPlacement`.
   *
   * `null` until a step has been shown, so a tour that has never opened carries
   * no `data-placement` in any library. Then the step's own placement — `center`
   * for a dialog step — and, for a tooltip step, the side the card actually
   * landed on once the CDK has flipped it for room. Sticky after the tour
   * closes, as zag's is.
   */
  private readonly currentPlacement = signal<string | null>(null);
  protected readonly placement = this.currentPlacement.asReadonly();
  protected readonly side = computed(() => {
    const placement = this.currentPlacement();
    return isTooltipPlacement(placement) ? sideOf(placement as OverlayPlacement) : null;
  });

  /**
   * The title and description read `center` unless the step has a target, in
   * zag's sense of the word: a `target` function that returns anything other
   * than `undefined`, `null` included.
   */
  private readonly hasTarget = computed(() => typeof this.step()?.target?.() !== "undefined");
  protected readonly labelPlacement = computed(() =>
    this.hasTarget() ? this.currentPlacement() : "center",
  );
  protected readonly labelSide = computed(() => (this.hasTarget() ? this.side() : null));

  /** Hidden while the tour is closed, and by a step that asks for no dimming. */
  protected readonly backdropHidden = computed(() => !this.open() || !this.step()?.backdrop);
  protected readonly spotlightHidden = computed(
    () => !this.open() || !this.step()?.target?.(),
  );

  /**
   * The target's rect grown by the spotlight's offset, in window coordinates,
   * and the window's size. Both are measured by `measure`, never derived, so
   * they are signals the scrim reads rather than computeds.
   */
  private readonly targetRect = signal<TourRect>(NO_RECT);
  private readonly viewport = signal({ width: 0, height: 0 });
  private readonly cutout = signal(false);

  protected readonly backdropStyle = computed(() => {
    const base = "--tour-layer: 0; position: fixed; inset: 0px;";
    if (!this.cutout()) return base;
    const path = tourClipPath({
      rootSize: this.viewport(),
      rect: this.targetRect(),
      radius: this.spotlightRadius(),
    });
    return `${base} clip-path: path("${path}"); will-change: clip-path;`;
  });

  /**
   * zag's `suppressSpotlightTransition`: set while the spotlight should jump
   * rather than glide, which is on opening, on every step that is not a tooltip
   * and on the first measurement of each tooltip step reached from no other.
   * Moving from one tooltip step to another is the one case that animates.
   */
  protected readonly instant = signal(true);
  private prevSpotlightStepId: string | undefined;
  private prevSpotlightRect: TourRect | undefined;

  protected readonly spotlightStyle = computed(() => {
    const { x, y, width, height } = this.targetRect();
    const still = this.instant() ? " transition-duration: 0ms; transition-delay: 0ms;" : "";
    return (
      `--tour-layer: 1; position: fixed; width: ${width}px; height: ${height}px; ` +
      `left: ${x}px; top: ${y}px; border-radius: ${this.spotlightRadius()}px; pointer-events: none;` +
      still
    );
  });

  /**
   * A tooltip step's positioner is the box the arrow is placed in, so it is
   * positioned; the CDK pane around it does the placing.
   */
  protected readonly positionerStyle = computed(() =>
    this.step()?.type === "tooltip"
      ? "--tour-layer: 2; position: relative; isolation: isolate;"
      : "--tour-layer: 2;",
  );

  protected readonly arrowTipTransform = computed(() => {
    const side = this.side();
    return side ? ARROW_TIP_ROTATION[side] : null;
  });

  /** What an action does, with the documented default filled in. */
  protected kind(action: TourStepAction): TourActionKind {
    return action.action ?? "next";
  }

  /** Next is the primary action, and the default Done takes its place. */
  protected isPrimary(action: TourStepAction): boolean {
    const kind = this.kind(action);
    return kind === "next" || (kind === "dismiss" && this.defaulted());
  }

  /** zag's `data-type` for each named action: dismiss is the one renamed. */
  protected actionType(action: TourStepAction): string {
    const kind = this.kind(action);
    return kind === "dismiss" ? "close" : kind;
  }

  /* An action button's `aria-label` repeats its visible label rather than
     zag's translations ("next step", "previous step", "close tour"), so a Start
     or Done button is announced, and found by voice control, as what it says
     (WCAG 2.5.3, label in name). The other three libraries override zag's to
     match. */

  protected actionDisabled(action: TourStepAction): boolean {
    const kind = this.kind(action);
    if (kind === "next") return !this.hasNextStep();
    if (kind === "prev") return !this.hasPrevStep();
    return false;
  }

  /** See `UioDialog` — decorator queries are the spelling both compilers register. */
  @ViewChild("scrim", { static: true }) private scrimTemplate!: TemplateRef<unknown>;
  @ViewChild("card", { static: true }) private cardTemplate!: TemplateRef<unknown>;
  @ViewChild("anchor", { read: ViewContainerRef, static: true }) private anchor!: ViewContainerRef;

  private readonly overlay = inject(Overlay);
  private readonly document = inject(DOCUMENT);
  private readonly presence = inject(HostPresence);
  private readonly appRef = inject(ApplicationRef);
  private readonly directionality = inject(Directionality);
  private readonly direction = injectDirection();

  private scrimRef?: OverlayRef;
  private cardRef?: OverlayRef;
  private scrimView?: EmbeddedViewRef<unknown>;
  private cardView?: EmbeddedViewRef<unknown>;
  private applied = false;
  /** The last `stepId` acted on, so a value the tour set itself is not re-applied. */
  private seenStepId: string | null | undefined = undefined;

  /** The step the surfaces were last laid out for, by identity. */
  private placedStep: TourStep | null = null;
  /** The element a tooltip step points at, while one is showing. */
  private target: HTMLElement | null = null;
  private connected?: FlexibleConnectedPositionStrategy;
  private candidates: AnchoredPosition[] = [];
  private positionChanges?: Subscription;
  private stopTracking?: () => void;
  private frame = 0;

  constructor() {
    effect(() => {
      const id = this.stepId();
      untracked(() => this.onStepId(id));
    });
    effect(() => {
      this.open();
      this.step();
      this.doneLabel();
      untracked(() => this.sync());
    });
  }

  ngOnInit(): void {
    // The scrim first, so the card, shown after it, paints over it.
    this.scrimRef = createSurface(this.overlay, {
      positionStrategy: this.overlay.position().global(),
      scrollStrategy: this.overlay.scrollStrategies.noop(),
    });
    this.cardRef = createSurface(this.overlay, {
      positionStrategy: this.overlay.position().global(),
      scrollStrategy: this.overlay.scrollStrategies.noop(),
      direction: this.directionality,
    });
    this.scrimView = this.scrimRef.attach(
      new TemplatePortal(this.scrimTemplate, this.anchor),
    ) as EmbeddedViewRef<unknown>;
    this.cardView = this.cardRef.attach(
      new TemplatePortal(this.cardTemplate, this.anchor),
    ) as EmbeddedViewRef<unknown>;
    setSurfaceInteractive(this.scrimRef, false);
    setSurfaceInteractive(this.cardRef, false);
    this.presence.hide();
    this.document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
  }

  ngOnDestroy(): void {
    this.document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    this.untrack();
    this.positionChanges?.unsubscribe();
    this.cardRef?.dispose();
    this.scrimRef?.dispose();
  }

  /** Open the tour at a step. The imperative half of `stepId`. */
  start(id: string): void {
    if (!this.isValidStep(id)) return;
    this.seenStepId = id;
    this.stepId.set(id);
    this.stepIdChange.emit(id);
    this.running.set(true);
    flushNow(this.appRef);
  }

  isValidStep(id: string): boolean {
    return this.steps().some((step) => step.id === id);
  }

  next(): void {
    this.goto(this.stepIndex() + 1);
  }

  previous(): void {
    this.goto(this.stepIndex() - 1);
  }

  /** Ends the tour and reports it as `stepId: null`, the way React's does. */
  dismiss(): void {
    this.running.set(false);
    this.seenStepId = null;
    this.stepId.set(null);
    this.stepIdChange.emit(null);
    flushNow(this.appRef);
  }

  private goto(index: number): void {
    const step = this.steps()[index];
    if (!step) return;
    this.seenStepId = step.id;
    this.stepId.set(step.id);
    this.stepIdChange.emit(step.id);
    flushNow(this.appRef);
  }

  private onStepId(id: string | null): void {
    if (id === this.seenStepId) return;
    this.seenStepId = id;
    if (id != null && this.isValidStep(id)) this.running.set(true);
  }

  private contentElement(): HTMLElement | null {
    return (
      this.cardRef?.overlayElement.querySelector<HTMLElement>('[data-part="content"]') ?? null
    );
  }

  private sync(): void {
    const open = this.open();
    this.scrimView?.detectChanges();
    this.cardView?.detectChanges();
    const scrim = this.scrimRef;
    const card = this.cardRef;
    if (!scrim || !card) return;
    /**
     * The scrim takes clicks exactly when the backdrop is painted.
     *
     * The other three libraries portal the backdrop straight into `document.body`
     * where it blocks the page on its own; Angular's sits inside a CDK pane, and
     * `.cdk-overlay-pane` is what actually receives the pointer. So the two have
     * to be kept in step by hand, on the *backdrop's* condition: an open step
     * that asks for no dimming leaves the page usable. (Before zag 1.49 a closed
     * tour whose step asked for dimming still painted the backdrop; it no longer
     * does.) The cutout over a tooltip step's target is clipped out of the
     * backdrop, so the target still takes clicks through it.
     */
    setSurfaceInteractive(scrim, !this.backdropHidden());
    setSurfaceInteractive(card, open);
    this.layout(open ? this.step() : null);
    if (open === this.applied) return;
    this.applied = open;
    if (!open) return;
    raiseSurface(scrim);
    raiseSurface(card);
    // zag's focus trap starts on the first tabbable control, which is the
    // close button, and falls back to the card only when it has none. Focusing
    // the card itself painted the browser's outline round all of it (#291).
    const content = this.contentElement();
    if (content) focusInside(content);
  }

  /**
   * Lay the surfaces out for the step on show, or for none.
   *
   * A tooltip step scrolls its target into view with room for the spotlight
   * (what the other three pass zag as `scrollToTargetFn`), pins the card to it
   * and follows it from then on. Any other step drops the pin, which leaves the
   * card to the stylesheet.
   */
  private layout(step: TourStep | null): void {
    if (step === this.placedStep) {
      this.measure();
      return;
    }
    this.placedStep = step;
    this.untrack();
    this.positionChanges?.unsubscribe();
    this.positionChanges = undefined;
    this.connected = undefined;

    if (step) this.currentPlacement.set(step.placement ?? "bottom");
    if (step?.type !== "tooltip") {
      this.prevSpotlightStepId = undefined;
      this.prevSpotlightRect = undefined;
      this.instant.set(true);
    }
    const target = step?.type === "tooltip" ? (step.target?.() ?? null) : null;
    this.target = target;

    if (target && step) {
      scrollTourTargetIntoView(target);
      this.cardRef?.updatePositionStrategy(this.pinTo(step));
      this.track(target);
    } else {
      this.cardRef?.updatePositionStrategy(this.overlay.position().global());
    }
    this.measure();
  }

  /**
   * The connected strategy for a tooltip step, which is floating-ui's
   * placement as zag configures it: the card `gutter` past the spotlight, plus
   * half the arrow, so the arrow's tip, not the card's edge, sits there.
   *
   * Only the step's side and its opposite are candidates, because zag runs
   * floating-ui's `flip()` with its default fallback, which tries exactly
   * those two, and then `shift()`, which is the CDK's push. A target near the
   * window's left edge keeps its card below it, slid right; with the
   * perpendicular sides on the list the CDK took the first one that fitted
   * whole and put the card beside it instead.
   */
  private pinTo(step: TourStep): PositionStrategy {
    const { side, align } = parsePlacement(step.placement);
    const arrow = this.cardRef?.overlayElement.querySelector<HTMLElement>('[data-part="arrow"]');
    const arrowHalf = (arrow?.clientHeight ?? 0) / 2;
    this.candidates = forDirection(
      anchoredPositions(side, align, TOUR_GUTTER + arrowHalf).slice(0, 2),
      this.directionality.value,
    );
    const strategy = withEvenMargin(
      this.overlay
        .position()
        .flexibleConnectedTo(this.targetRect())
        .withPositions(this.candidates.map((candidate) => candidate.position))
        .withFlexibleDimensions(false)
        .withPush(true),
    );
    this.positionChanges = strategy.positionChanges.subscribe((change) => {
      const match = this.candidates.find(
        (candidate) => candidate.position === change.connectionPair,
      );
      if (match) this.currentPlacement.set(match.placement);
    });
    this.connected = strategy;
    return strategy;
  }

  /** Follow the target through scrolling (of any element), resizing and reflow. */
  private track(target: HTMLElement): void {
    const view = this.document.defaultView;
    if (!view) return;
    const schedule = () => {
      if (this.frame) return;
      this.frame = view.requestAnimationFrame(() => {
        this.frame = 0;
        this.measure();
      });
    };
    view.addEventListener("scroll", schedule, { capture: true, passive: true });
    view.addEventListener("resize", schedule);
    const observer =
      typeof view.ResizeObserver === "function" ? new view.ResizeObserver(schedule) : null;
    observer?.observe(target);
    this.stopTracking = () => {
      view.removeEventListener("scroll", schedule, { capture: true });
      view.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (this.frame) view.cancelAnimationFrame(this.frame);
      this.frame = 0;
    };
  }

  private untrack(): void {
    this.stopTracking?.();
    this.stopTracking = undefined;
  }

  /**
   * Read the target's rect and redraw the scrim and the card around it.
   *
   * Synchronous from end to end — measure, render the scrim, re-place the card,
   * then the arrow against where the card landed — so the three never paint a
   * frame apart.
   */
  private measure(): void {
    const view = this.document.defaultView;
    const target = this.target;
    if (!target || !view) {
      this.cutout.set(false);
      this.targetRect.set(NO_RECT);
      this.scrimView?.detectChanges();
      return;
    }
    const box = target.getBoundingClientRect();
    const rect = growTourRect({ x: box.left, y: box.top, width: box.width, height: box.height });
    const stepId = this.stepId() ?? undefined;
    if (!sameRect(this.prevSpotlightRect, rect)) {
      const prev = this.prevSpotlightStepId;
      this.instant.set(prev == null || prev === stepId);
    }
    this.prevSpotlightStepId = stepId;
    this.prevSpotlightRect = rect;
    this.targetRect.set(rect);
    this.viewport.set({ width: view.innerWidth, height: view.innerHeight });
    this.cutout.set(true);
    this.scrimView?.detectChanges();
    this.connected?.setOrigin(rect);
    this.cardRef?.updatePosition();
    this.cardView?.detectChanges();
    this.positionArrow(rect);
  }

  /**
   * Put the arrow on the card's edge nearest the target, centred on the target
   * and kept clear of the card's corners: floating-ui's `arrow` middleware and
   * zag's `shiftArrow`, which the other three run.
   */
  private positionArrow(rect: TourRect): void {
    const pane = this.cardRef?.overlayElement;
    const arrow = pane?.querySelector<HTMLElement>('[data-part="arrow"]');
    const positioner = pane?.querySelector<HTMLElement>('[data-part="positioner"]');
    const side = this.side();
    if (!arrow || !positioner || !side) return;
    const box = positioner.getBoundingClientRect();
    const size = arrow.offsetWidth;
    const clamp = (value: number, max: number) =>
      Math.min(Math.max(value, ARROW_PADDING), Math.max(ARROW_PADDING, max - size - ARROW_PADDING));
    const vertical = side === "top" || side === "bottom";
    Object.assign(arrow.style, {
      left: vertical ? `${clamp(rect.x + rect.width / 2 - box.left - size / 2, box.width)}px` : "",
      top: vertical ? "" : `${clamp(rect.y + rect.height / 2 - box.top - size / 2, box.height)}px`,
      right: "",
      bottom: "",
    });
    arrow.style.setProperty(side, "calc(100% + var(--arrow-offset))");
  }

  protected run(action: TourStepAction): void {
    switch (this.kind(action)) {
      case "next":
        this.next();
        break;
      case "prev":
        this.previous();
        break;
      default:
        // `dismiss` and `skip` both end the tour; the difference is which
        // callback zag invokes, and this component reports both as `null`.
        this.dismiss();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || !this.open()) return;
    if (event.key === "Escape") {
      if (this.closeOnEscape()) this.dismiss();
      return;
    }
    // Under rtl the steps read right to left, so ArrowLeft is next.
    const key = logicalKey(event.key, this.direction());
    if (key === "ArrowRight" && this.hasNextStep()) this.next();
    else if (key === "ArrowLeft" && this.hasPrevStep()) this.previous();
  }

  /**
   * A press outside the card ends the tour, except on the step's target or
   * inside the spotlight around it, which is the part of the page the step is
   * about. zag excludes both the same way.
   */
  private readonly onDocumentPointerDown = (event: PointerEvent): void => {
    if (!this.open() || !this.closeOnInteractOutside()) return;
    const content = this.contentElement();
    const target = event.target;
    if (!content || (target instanceof Node && content.contains(target))) return;
    if (target instanceof Node && this.target?.contains(target)) return;
    if (this.target) {
      const { x, y, width, height } = this.targetRect();
      const within =
        event.clientX >= x &&
        event.clientX <= x + width &&
        event.clientY >= y &&
        event.clientY <= y + height;
      if (within) return;
    }
    this.dismiss();
  };
}
