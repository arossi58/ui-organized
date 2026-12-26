import { Overlay } from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import {
  ApplicationRef,
  Component,
  ComponentRef,
  DOCUMENT,
  Directive,
  ElementRef,
  Injectable,
  Injector,
  OnDestroy,
  OnInit,
  type Provider,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from "@angular/core";
import { FOCUS_MODALITY_ATTRIBUTE, trackFocusModality } from "@ui-organized/core/focus-modality";
import { UioPart, stateFlag } from "../part.js";
import { nextMachineId } from "../part-ids.js";
import { AnchoredSurface } from "../overlay/anchored.js";
import { anchoredPositions, type OverlayAlign, type OverlaySide } from "../overlay/anchor.js";
import { pushLayer, removeLayer, type DismissibleLayer } from "../overlay/dismiss.js";
import { flushNow } from "../overlay/flush.js";
import { applySurfaceStacking, raiseSurface, setSurfaceInteractive } from "../overlay/surface.js";
import { claimTooltip, releaseTooltip, subscribeTooltips, visibleTooltip } from "./tooltip-store.js";

/**
 * Shared open/close delays for every tooltip below a provider.
 *
 * Ark has no app-level delay provider — its delays are per-Root props — and the
 * React facade preserves the older API with a React context. This is that
 * context in Angular's spelling; {@link provideTooltipDelays} is how an app
 * sets it, and a `delay` on an individual tooltip still wins.
 */
@Injectable()
export class UioTooltipDelays {
  delay?: number;
  closeDelay?: number;
}

/**
 * ```ts
 * bootstrapApplication(App, { providers: [provideTooltipDelays({ delay: 400 })] });
 * ```
 */
export function provideTooltipDelays(delays: {
  delay?: number;
  closeDelay?: number;
}): Provider {
  return { provide: UioTooltipDelays, useValue: Object.assign(new UioTooltipDelays(), delays) };
}

/**
 * The state the portalled surface reads.
 *
 * The tooltip is a **directive**, because its host is whatever element the
 * caller decorated — very often a `button[uioButton]`, and two components
 * cannot share one element. A directive has no template, so the surface is a
 * component of its own, attached as a component portal and handed this state
 * through an injector rather than through inputs: `ComponentRef.setInput` on an
 * initializer-based input does nothing under the JIT compiler, and this
 * package's specs are JIT-compiled.
 */
export interface TooltipSurfaceState {
  partId(part: string): string;
  open(): boolean;
  content(): string | undefined;
  /** The placement the surface *ended up* at, which is what Ark reflects. */
  placement(): string | null;
  resolvedSide(): string | null;
  /** zag's `data-instant`: this content is part of a switch between triggers. */
  instant(): boolean;
}

@Component({
  selector: "uio-tooltip-surface",
  standalone: true,
  // Transparent to layout: the CDK pane is a flex container, and this host is
  // scaffolding that the other three libraries do not render at all.
  host: { style: "display: contents" },
  template: `
    <div
      class="tooltip__positioner"
      data-scope="tooltip"
      data-part="positioner"
      [id]="tooltip.partId('popper')"
    >
      <div
        class="tooltip__popup text-default-body-small"
        data-scope="tooltip"
        data-part="content"
        role="tooltip"
        [id]="tooltip.partId('content')"
        [attr.data-state]="tooltip.open() ? 'open' : 'closed'"
        [attr.hidden]="tooltip.open() ? null : ''"
        [attr.data-placement]="tooltip.placement()"
        [attr.data-side]="tooltip.resolvedSide()"
        [attr.data-instant]="tooltip.instant() ? '' : null"
      >{{ tooltip.content() }}</div>
    </div>
  `,
})
export class UioTooltipSurface {
  protected readonly tooltip: TooltipSurfaceState = inject(UioTooltip);
}

/**
 * Where the tooltip is in zag's machine.
 *
 * `opening` and `closing` are the two delays. The popup shows in `open` and
 * `closing`, so a tooltip in its close delay is still on screen and a pointer
 * coming back to the trigger keeps it there.
 */
type TooltipPhase = "closed" | "opening" | "open" | "closing";

/**
 * A small label that appears beside a control on hover or focus.
 *
 * ```html
 * <button uioButton uioTooltip="Copy" icon="copy"></button>
 * ```
 *
 * ── Why the content is a string ─────────────────────────────────────────────
 *
 * Every library in this system takes it as one. A tooltip's whole contract is
 * that it is a short label — `role="tooltip"` names a control, it does not hold
 * interactive content — and taking projected content would invite a popover to
 * be built out of it, which has different focus and dismissal rules.
 *
 * ── The trigger class ───────────────────────────────────────────────────────
 *
 * `tooltip__trigger` is on the host by default. React renders its own button
 * when the child is not an element and adds the class there; here the caller's
 * element always *is* the trigger, so the class applies unless `triggerClass`
 * is turned off. It is `display: inline-flex` and nothing else.
 *
 * ── The behaviour is zag's ──────────────────────────────────────────────────
 *
 * The other three libraries run zag's tooltip machine (1.49.2) through Ark, and
 * this is a port of it rather than an approximation:
 *
 * - **Hover** waits `delay` (400ms) to open and `closeDelay` (150ms) to close.
 *   It is driven by `pointermove`, not `pointerenter`, and never by touch: a tap
 *   is a press, and a tooltip opening under the finger hides what it pressed.
 * - **Focus** opens at once, but only *visible* focus. A mouse press focuses a
 *   button too, and a tooltip that opened on that focus would reappear over the
 *   result of the click it had just closed for.
 * - **A press, a click, Escape, a scroll** of anything that contains the
 *   trigger, and a pointer-lock change all close it at once. After a press it
 *   stays closed until the pointer leaves and comes back.
 * - **One at a time, and instant between triggers.** See `tooltip-store.ts`.
 */
@Directive({
  selector: "[uioTooltip]",
  standalone: true,
  exportAs: "uioTooltip",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[class.tooltip__trigger]": "triggerClass()",
    "[id]": "partId('trigger')",
    "[attr.data-ownedby]": "machine",
    "[attr.data-expanded]": "flag(open())",
    "[attr.aria-describedby]": "open() ? partId('content') : null",
    "(pointermove)": "onPointerMove($event)",
    "(pointerover)": "onPointerMove($event)",
    "(pointerleave)": "onPointerLeave()",
    "(pointercancel)": "onPointerLeave()",
    "(focus)": "onFocus($event)",
    "(blur)": "onBlur($event)",
    "(pointerdown)": "onPointerDown($event)",
    "(click)": "onClick($event)",
  },
})
export class UioTooltip extends UioPart implements OnInit, OnDestroy, TooltipSurfaceState {
  readonly scope = "tooltip";
  readonly part = "trigger";

  readonly content = input<string | undefined>(undefined, { alias: "uioTooltip" });
  readonly open = model(false);
  readonly side = input<OverlaySide>("top");
  readonly align = input<OverlayAlign>("center");
  readonly sideOffset = input(6);
  /**
   * Whether the host carries `tooltip__trigger`, which lays it out as
   * `inline-flex`. On by default. Turn it off on a host that is already a
   * control with a layout of its own, or that should carry no trigger styling:
   * what React renders when its Tooltip wraps an element.
   *
   * ```html
   * <a uioButton href="/profile" uioTooltip="Profile" [triggerClass]="false">…</a>
   * ```
   */
  readonly triggerClass = input(true, { transform: booleanAttribute });
  /**
   * No tooltip is attached and nothing opens.
   *
   * It follows the input both ways, as the other three libraries do: a tooltip
   * enabled later attaches then, and one disabled while showing closes and
   * detaches, taking its `aria-describedby` with it.
   *
   * The trigger keeps its part identity, where React's `disabled` returns the
   * child untouched and renders no trigger at all. Angular cannot un-declare the
   * element the caller decorated, and a `data-scope` on a control that shows
   * nothing is inert — where dropping the attributes would mean a control whose
   * identity appeared and disappeared with a boolean.
   */
  override readonly disabled = input(false, { transform: booleanAttribute });

  /** Zag's own defaults (400 and 150), so a tooltip feels the same in all four libraries. */
  readonly delay = input<number | undefined>(undefined);
  readonly closeDelay = input<number | undefined>(undefined);

  private readonly shared = inject(UioTooltipDelays, { optional: true });
  private readonly openDelay = computed(() => this.delay() ?? this.shared?.delay ?? 400);
  private readonly hideDelay = computed(() => this.closeDelay() ?? this.shared?.closeDelay ?? 150);

  override readonly state = computed(() => (this.open() ? "open" : "closed"));
  protected readonly flag = stateFlag;
  protected readonly machine = nextMachineId();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(Injector);
  private readonly anchored = new AnchoredSurface(inject(Overlay));

  private readonly phase = signal<TooltipPhase>("closed");
  private readonly instantFlag = signal(false);
  /**
   * zag's `hasPointerMoveOpened`: the pointer opened this tooltip and has not
   * left the trigger since. While it is set, moving the pointer does not open
   * it again, which is what keeps a tooltip closed after a press.
   */
  private pointerOpened = false;
  private timer?: ReturnType<typeof setTimeout>;
  private untrack?: () => void;
  private readonly unsubscribe = subscribeTooltips(() => this.onStoreChange());
  private surfaceRef?: ComponentRef<UioTooltipSurface>;
  private initialised = false;
  private applied = false;

  private readonly layer: DismissibleLayer = {
    // A tooltip is never pointed at, so nothing is "inside" it for dismissal
    // purposes — an outside click closes it, and so does Escape.
    surface: () => null,
    trigger: () => this.host.nativeElement,
    dismiss: () => this.close(),
  };

  /**
   * Text fields match `:focus-visible` on a mouse press too, so the focus check
   * also asks which modality the user last drove with. The same tracker draws
   * the fields' quieter pointer-focus ring.
   */
  protected readonly focusModalityTracker = afterNextRender(() => trackFocusModality());

  constructor() {
    super();
    effect(() => {
      const open = this.open();
      untracked(() => this.followOpen(open));
    });
    effect(() => {
      const candidates = anchoredPositions(this.side(), this.align(), this.sideOffset());
      untracked(() => this.anchored.setCandidates(candidates));
    });
    effect(() => {
      const disabled = this.disabled();
      untracked(() => {
        if (disabled) {
          this.close();
          this.detach();
        } else {
          this.attach();
        }
      });
    });
  }

  partId(part: string): string {
    return `tooltip:${this.machine}:${part}`;
  }
  placement(): string | null {
    return this.anchored.placement();
  }
  /**
   * The side the surface ended up on, which is not the `side` input: that is the
   * request, and a tooltip asked for `top` at the top of the viewport comes out
   * `bottom` in every library.
   */
  resolvedSide(): string | null {
    return this.anchored.side();
  }
  instant(): boolean {
    return this.instantFlag();
  }

  /**
   * `ngOnInit`, not `ngAfterViewInit`, for the reason the other four surfaces
   * give: `ngAfterViewInit` runs bottom-up, so a tooltip inside a dialog would
   * put its surface into the shared overlay container before the dialog's, and
   * the container would not read in the order the other three libraries' body
   * children do.
   */
  ngOnInit(): void {
    this.initialised = true;
    this.attach();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.untrack?.();
    this.unsubscribe();
    releaseTooltip(this);
    removeLayer(this.layer);
    this.anchored.dispose();
  }

  // ── Events, as zag's connect sends them ────────────────────────────────────

  protected onPointerMove(event: PointerEvent): void {
    if (event.defaultPrevented || this.disabled() || event.pointerType === "touch") return;
    const phase = this.phase();
    if (phase === "closed") {
      if (this.pointerOpened) return;
      // A tooltip already on screen means the user is reading along a row of
      // controls: skip the delay.
      if (visibleTooltip().id === null) {
        this.go("opening");
      } else {
        this.pointerOpened = true;
        this.go("open");
      }
    } else if (phase === "closing") {
      this.pointerOpened = true;
      this.go("open");
    }
  }

  protected onPointerLeave(): void {
    this.pointerOpened = false;
    if (this.disabled()) return;
    const phase = this.phase();
    if (phase === "opening") this.go("closed");
    else if (phase === "open") this.go(visibleTooltip().id === this ? "closing" : "closed");
  }

  protected onFocus(event: FocusEvent): void {
    if (event.defaultPrevented || this.disabled() || !this.keyboardFocused()) return;
    const phase = this.phase();
    if (phase === "closed" || phase === "opening") this.go("open");
  }

  protected onBlur(event: FocusEvent): void {
    if (event.defaultPrevented || this.disabled()) return;
    if (visibleTooltip().id !== this) return;
    this.close();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.defaultPrevented || this.disabled() || event.button !== 0) return;
    // Ark closes on press: a tooltip hanging over the thing the user just
    // pressed is in the way of the result.
    if (visibleTooltip().id === this) this.close();
  }

  protected onClick(event: MouseEvent): void {
    if (event.defaultPrevented || this.disabled()) return;
    // A click also cancels a pending open, and covers Enter and Space, which
    // press a focused button without a pointer.
    this.close();
  }

  // ── The machine ────────────────────────────────────────────────────────────

  private close(): void {
    if (this.phase() !== "closed") this.go("closed");
  }

  private go(next: TooltipPhase): void {
    if (this.phase() === next) return;
    clearTimeout(this.timer);
    this.untrack?.();
    this.untrack = undefined;
    this.phase.set(next);

    if (next === "opening") {
      this.timer = setTimeout(() => {
        this.pointerOpened = true;
        this.go("open");
      }, this.openDelay());
    } else if (next === "closing") {
      this.timer = setTimeout(() => this.go("closed"), this.hideDelay());
    }
    if (next === "opening" || next === "open") this.trackDismissals();
    if (next === "open") claimTooltip(this);
    else if (next === "closed") releaseTooltip(this);

    this.refreshInstant();
    this.setOpen(next === "open" || next === "closing");
  }

  /**
   * A write to `open` from outside, which zag calls a controlled open or close.
   * Its own writes arrive here too, already agreeing with the phase.
   */
  private followOpen(open: boolean): void {
    const phase = this.phase();
    const showing = phase === "open" || phase === "closing";
    if (open !== showing) this.go(open ? "open" : "closed");
    this.sync();
  }

  /** zag's `trackStore`: another tooltip claiming the screen closes this one. */
  private onStoreChange(): void {
    if (visibleTooltip().id !== this) this.close();
    this.refreshInstant();
  }

  private refreshInstant(): void {
    const { id, prevId, instant } = visibleTooltip();
    const phase = this.phase();
    const showing = phase === "open" || phase === "closing";
    this.instantFlag.set(instant && ((showing && id === this) || prevId === this));
  }

  /**
   * zag's `trackScroll` and `trackPointerlockChange`, while opening or open.
   *
   * zag listens on the trigger's scrolling ancestors. Scroll events do not
   * bubble but are captured on the way down, so one capturing listener on the
   * document hears them all, and the target says whether it holds the trigger.
   * This is what closes a tooltip in WebKit, which sends no `pointerleave` when
   * the page scrolls out from under a pointer that is standing still.
   */
  private trackDismissals(): void {
    const doc = this.document;
    const trigger = this.host.nativeElement;
    const onScroll = (event: Event) => {
      const target = event.target as Node | Window | null;
      if (target === doc || target === doc.defaultView || (target as Node | null)?.contains?.(trigger)) {
        this.close();
      }
    };
    const onPointerLock = () => this.close();
    doc.addEventListener("scroll", onScroll, { capture: true, passive: true });
    doc.addEventListener("pointerlockchange", onPointerLock);
    this.untrack = () => {
      doc.removeEventListener("scroll", onScroll, { capture: true });
      doc.removeEventListener("pointerlockchange", onPointerLock);
    };
  }

  /**
   * zag's `isFocusVisible`: keyboard focus, not the focus a press gives.
   *
   * `:focus-visible` is asked of the browser, as `UioInteractionState` does,
   * and the modality covers the text fields it always matches.
   */
  private keyboardFocused(): boolean {
    const modality = this.document.documentElement.getAttribute(FOCUS_MODALITY_ATTRIBUTE);
    if (modality === "pointer") return false;
    try {
      return this.host.nativeElement.matches(":focus-visible");
    } catch {
      return true;
    }
  }

  private setOpen(next: boolean): void {
    if (this.open() === next) return;
    this.open.set(next);
    if (next) pushLayer(this.document, this.layer);
    else removeLayer(this.layer);
    flushNow(this.appRef);
  }

  // ── The surface ────────────────────────────────────────────────────────────

  private attach(): void {
    if (!this.initialised || this.surfaceRef || this.disabled()) return;
    const ref = this.anchored.create(
      this.host.nativeElement,
      anchoredPositions(this.side(), this.align(), this.sideOffset()),
    );
    this.surfaceRef = ref.attach(
      new ComponentPortal(
        UioTooltipSurface,
        // No view container, deliberately: the CDK then creates the component
        // against the ApplicationRef, and the surface belongs to no container in
        // the caller's tree that a projection could re-home. See `UioPopover`.
        null,
        Injector.create({ providers: [{ provide: UioTooltip, useValue: this }], parent: this.injector }),
      ),
    );
    applySurfaceStacking(ref);
    setSurfaceInteractive(ref, false);
    this.applied = false;
    this.sync();
  }

  /** What the other three render for a disabled tooltip: none at all. */
  private detach(): void {
    if (!this.surfaceRef) return;
    this.anchored.dispose();
    this.surfaceRef = undefined;
    this.applied = false;
  }

  private sync(): void {
    const open = this.open();
    if (open === this.applied) return;
    this.applied = open;
    const ref = this.anchored.overlayRef;
    if (!ref) return;
    if (open) {
      /**
       * Refresh the surface before measuring it.
       *
       * The popup is `hidden` while closed, so it has no height — and the CDK
       * chooses a placement by asking which candidate fits. A zero-height popup
       * fits *above* a trigger sitting at the top of the viewport, so the
       * tooltip would report `data-placement="top"` where every other library
       * flips it to `bottom`. Its view belongs to the ApplicationRef and is
       * refreshed after this effect, so it is refreshed by hand here.
       */
      this.surfaceRef?.changeDetectorRef.detectChanges();
      this.anchored.reposition();
      raiseSurface(ref);
    }
    // The popup never takes pointer events even when open — the shared
    // stylesheet's `.tooltip__popup` is decoration, and zag writes
    // `pointer-events: none` on it for the same reason: a tooltip that swallowed
    // the pointer would close itself the moment it appeared.
    setSurfaceInteractive(ref, false);
  }
}
