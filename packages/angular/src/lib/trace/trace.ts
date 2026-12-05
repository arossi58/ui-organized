import {
  ApplicationRef,
  Component,
  Directive,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  type OnInit,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { clsx } from "clsx";
import {
  TRACE_ICON_SIZE,
  TRACE_STEP_STATUS_LABELS,
  TRACE_TEXT_CLASS,
  traceStepOpen,
  traceStepStyles,
  type TraceStepStatus,
} from "@ui-organized/core";
import { UioCollapsibleContext } from "../collapsible/collapsible-context.js";
import { UioCollapsibleContent, UioCollapsibleTrigger } from "../collapsible/collapsible.js";
import { flushNow } from "../overlay/flush.js";
import { UioIcon, type IconName } from "../icons/icon.js";
import { glyph, type IconGlyph } from "../icons/glyph.js";
import { UioSpinner } from "../spinner/spinner.js";

export type { TraceStepStatus };

const CHECK = glyph("check");
const ERROR = glyph("alert-circle");
const CHEVRON = glyph("chevron-down");

/**
 * The steps an assistant took on its way to a reply, in order.
 *
 * ```html
 * <ol uioTrace aria-label="How Jordan checked">
 *   <li uioTraceStep title="Looked up order #10471"></li>
 *   <li uioTraceStep title="Checked delivery" status="running">
 *     <ng-template uioTraceStepDetails>Out for delivery, arriving by 8 PM.</ng-template>
 *   </li>
 * </ol>
 * ```
 */
@Directive({
  selector: "ol[uioTrace]",
  standalone: true,
  host: { class: "trace" },
})
export class UioTrace {}

/**
 * A step's details, which its title opens and closes.
 *
 * A template rather than projected content, for two reasons: the step has to
 * know whether there are details before it renders, to draw its title as a
 * trigger or as plain text, and a template adds no element of its own, so the
 * panel holds exactly what the other three libraries' does.
 */
@Directive({
  selector: "ng-template[uioTraceStepDetails]",
  standalone: true,
})
export class UioTraceStepDetails {
  readonly template = inject(TemplateRef);
}

/**
 * One step in a Trace. With details, its title is a Collapsible trigger, and a
 * running step opens on its own until the reader takes over.
 *
 * With details, the step is the collapsible's root, as Ark's Root is on an
 * `li` in the other three libraries: it provides `UioCollapsibleContext`, and
 * the trigger and panel are `UioCollapsibleTrigger` and `UioCollapsibleContent`.
 * Without them it reports nothing of the collapsible's, as theirs report
 * nothing on a plain `li`.
 *
 * `open` is a `model()`: unbound, a press writes the reader's choice into it,
 * and from then on it holds whatever the status does next.
 */
@Component({
  selector: "li[uioTraceStep]",
  standalone: true,
  providers: [UioCollapsibleContext],
  imports: [NgTemplateOutlet, UioIcon, UioSpinner, UioCollapsibleTrigger, UioCollapsibleContent],
  template: `<span class="trace-step__marker" aria-hidden="true"
      ><span class="trace-step__glyph">
        @switch (glyphKind()) {
          @case ("spinner") {
            <span uioSpinner size="sm" decorative></span>
          }
          @case ("dot") {
            <span class="trace-step__dot"></span>
          }
          @default {
            <span uioIcon [name]="glyphName()" [size]="ICON_SIZE"></span>
          }
        }</span
    ></span>
    <div class="trace-step__body">
      @if (details()) {
        <button uioCollapsibleTrigger class="trace-step__header">
          <span [class]="titleClass"
            >{{ title() }}<span class="trace-step__sr">{{ said() }}</span></span
          ><span uioIcon class="trace-step__chevron" [name]="CHEVRON" [size]="ICON_SIZE"></span>
        </button>
      } @else {
        <div class="trace-step__header">
          <span [class]="titleClass"
            >{{ title() }}<span class="trace-step__sr">{{ said() }}</span></span
          >
        </div>
      }
      @if (description(); as text) {
        <p [class]="descriptionClass">{{ text }}</p>
      }
      @if (details(); as d) {
        <div uioCollapsibleContent class="trace-step__panel">
          <ng-container [ngTemplateOutlet]="d.template" />
        </div>
      }
    </div>`,
  host: {
    "[class]": "hostClass()",
    // `title` is an input, so it never becomes the step's tooltip as well.
    "[attr.title]": "null",
    "[attr.id]": "details() ? ctx.rootId : null",
    "[attr.data-scope]": "details() ? 'collapsible' : null",
    "[attr.data-part]": "details() ? 'root' : null",
    "[attr.data-state]": "details() ? ctx.state() : null",
  },
})
export class UioTraceStep implements OnInit {
  /** `pending`, `running`, `done` or `error`. A running step shows a spinner and its title shimmers. */
  readonly status = input<TraceStepStatus>("done");
  /** What the step does or did, such as "Looked up order #10471". */
  readonly title = input.required<string>();
  /** A line under the title: what it found, or why it failed. */
  readonly description = input<string | undefined>(undefined);
  /**
   * The glyph for a done or pending step, in place of the check or the empty
   * ring. A running step always shows a spinner and a failed one the error glyph.
   */
  readonly icon = input<IconName | IconGlyph | undefined>(undefined);
  /** The status in words, read after the title. Defaults to 'Pending', 'Running', 'Done' or 'Failed'. */
  readonly statusLabel = input<string | undefined>(undefined);
  /** Whether the details are open. Unbound, it starts empty and takes the reader's choice. */
  readonly open = model<boolean | undefined>(undefined);
  /** Whether the details start open. A running step opens either way. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });

  protected readonly details = contentChild(UioTraceStepDetails);
  protected readonly ctx = inject(UioCollapsibleContext);
  private readonly appRef = inject(ApplicationRef);

  protected readonly ICON_SIZE = TRACE_ICON_SIZE;
  protected readonly CHEVRON = CHEVRON;
  protected readonly titleClass = clsx("trace-step__title", TRACE_TEXT_CLASS.title);
  protected readonly descriptionClass = clsx(
    "trace-step__description",
    TRACE_TEXT_CLASS.description,
  );
  protected readonly hostClass = computed(() => traceStepStyles({ status: this.status() }));
  protected readonly said = computed(
    () => `, ${this.statusLabel() ?? TRACE_STEP_STATUS_LABELS[this.status()]}`,
  );
  protected readonly glyphKind = computed(() => {
    const status = this.status();
    if (status === "running") return "spinner";
    if (status === "error") return "error";
    if (this.icon()) return "icon";
    return status === "pending" ? "dot" : "check";
  });
  protected readonly glyphName = computed<IconName | IconGlyph>(() => {
    const kind = this.glyphKind();
    if (kind === "error") return ERROR;
    return (kind === "icon" && this.icon()) || CHECK;
  });

  private readonly resolved = computed(
    () => this.open() ?? traceStepOpen(this.status(), null, this.defaultOpen()),
  );
  /** What the panel was last told, so the effect can tell a change from its own write. */
  private lastOpen: boolean | null = null;

  constructor() {
    this.ctx.bind({ disabled: signal(false), request: (open) => this.request(open) });
    effect(() => {
      const open = this.resolved();
      if (this.lastOpen === null || open === this.lastOpen) return;
      this.lastOpen = open;
      untracked(() => this.ctx.setOpen(open));
    });
  }

  /** Seeded before the first render, so a step that starts open doesn't animate open on mount. */
  ngOnInit(): void {
    this.lastOpen = this.resolved();
    this.ctx.seed(this.lastOpen);
  }

  private request(open: boolean): void {
    if (open === this.resolved()) return;
    this.lastOpen = open;
    this.open.set(open);
    this.ctx.setOpen(open);
    flushNow(this.appRef);
  }
}
