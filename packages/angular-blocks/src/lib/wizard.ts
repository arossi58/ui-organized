import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  afterRenderEffect,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioButton, UioSectionHeaderActions, UioSteps, type StepItem } from "@ui-organized/angular";
import {
  blockWizardStyles,
  wizardCanGoTo,
  wizardIndex,
  wizardNext,
  wizardPrevious,
  wizardStepLabel,
  type BlockAlign,
  type BlockWizardDirection,
  type BlockWizardLayout,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import { asTemplate, asText } from "./block-content";
import type { BlockHeadingLevel, WizardStep, WizardStepContext } from "./types";

/** Wizard's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioWizardActions]", standalone: true })
export class UioWizardActions {}

/** Beside the buttons at the foot of every step, such as a "Save and exit" link. */
@Directive({ selector: "[uioWizardFooter]", standalone: true })
export class UioWizardFooter {}

/**
 * The current step's fields: an `ng-template` inside the wizard, given the
 * step as `let-step` and its place as `let-index="index"`. Only the current
 * step is rendered, in a view of its own, so two steps never share a field.
 * Without one, each step's own `content` is drawn, as React draws it.
 *
 * ```html
 * <ng-template uioWizardStepContent let-step>
 *   @switch (step.id) {
 *     @case ("account") { <div uioInput label="Email" name="email"></div> }
 *   }
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioWizardStepContent]", standalone: true })
export class UioWizardStepContent {
  readonly template = inject<TemplateRef<WizardStepContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioWizardStepContent,
    context: unknown,
  ): context is WizardStepContext {
    return true;
  }
}

/**
 * A form split into steps: an indicator of where the reader is, the current
 * step's fields under its title, and buttons to go back and forwards.
 *
 * The content is a real form, so Enter in a field is the forward button. Only
 * the current step is rendered. After each change focus moves to the new
 * step's title, and a polite live region says which step it is. In a `linear`
 * wizard the indicator's steps ahead are `aria-disabled`, and go nowhere. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * `step` is two-way: unbound, the block keeps it, starting from
 * `defaultStep`; `[(step)]` keeps it in yours. `validateStep` is a function,
 * not an event, because it answers: whether the current step may be left.
 *
 * ```html
 * <section
 *   uioWizard
 *   title="Set up your account"
 *   [steps]="steps"
 *   backLabel="Back"
 *   nextLabel="Continue"
 *   completeLabel="Finish"
 *   [validateStep]="check"
 *   (wizardComplete)="save()"
 * >
 *   <ng-template uioWizardStepContent let-step>…</ng-template>
 * </section>
 * ```
 */
@Component({
  selector: "[uioWizard]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [BlockHeading, NgTemplateOutlet, UioButton, UioSectionHeaderActions, UioSteps],
  template: `
    <div [class]="innerClass()">
      <div class="block-wizard__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioWizardActions]" /></div>
            }
          </div>
        }
        @if (current(); as now) {
          <div class="block-wizard__body">
            <div #indicator class="block-wizard__steps">
              <!-- Never Steps' own "linear", which makes every trigger inert, back included. -->
              <div
                uioSteps
                [steps]="indicatorSteps()"
                [step]="index()"
                (stepChange)="jump($event)"
                [showContent]="false"
              ></div>
            </div>
            <form class="block-wizard__form" novalidate (submit)="submit($event)">
              <div class="block-wizard__step">
                @switch (stepLevel()) {
                  @case (1) {
                    <h1
                      #heading
                      tabindex="-1"
                      class="block-wizard__step-title text-strong-heading-small"
                    >
                      {{ now.title }}
                    </h1>
                  }
                  @case (2) {
                    <h2
                      #heading
                      tabindex="-1"
                      class="block-wizard__step-title text-strong-heading-small"
                    >
                      {{ now.title }}
                    </h2>
                  }
                  @case (4) {
                    <h4
                      #heading
                      tabindex="-1"
                      class="block-wizard__step-title text-strong-heading-small"
                    >
                      {{ now.title }}
                    </h4>
                  }
                  @case (5) {
                    <h5
                      #heading
                      tabindex="-1"
                      class="block-wizard__step-title text-strong-heading-small"
                    >
                      {{ now.title }}
                    </h5>
                  }
                  @case (6) {
                    <h6
                      #heading
                      tabindex="-1"
                      class="block-wizard__step-title text-strong-heading-small"
                    >
                      {{ now.title }}
                    </h6>
                  }
                  @default {
                    <h3
                      #heading
                      tabindex="-1"
                      class="block-wizard__step-title text-strong-heading-small"
                    >
                      {{ now.title }}
                    </h3>
                  }
                }
                @if (now.description != null) {
                  <p class="block-wizard__step-description text-default-body-medium">
                    {{ now.description }}
                  </p>
                }
              </div>
              <!-- A view of its own for each step, so two steps never share a field. -->
              @for (step of [now]; track step.id) {
                <div class="block-wizard__content">
                  @if (stepContent(); as content) {
                    <ng-container
                      [ngTemplateOutlet]="content.template"
                      [ngTemplateOutletContext]="{ $implicit: step, index: index() }"
                    />
                  } @else if (asTemplate(step.content); as template) {
                    <ng-container [ngTemplateOutlet]="template" />
                  } @else {
                    {{ asText(step.content) }}
                  }
                </div>
              }
              <div class="block-wizard__footer">
                @if (footer()) {
                  <div class="block-wizard__extra"><ng-content select="[uioWizardFooter]" /></div>
                }
                <div class="block-wizard__buttons">
                  @if (previous() != null) {
                    <button
                      uioButton
                      [type]="'button'"
                      [intent]="'secondary'"
                      [disabled]="busy()"
                      (click)="back()"
                    >
                      {{ backLabel() }}
                    </button>
                  }
                  <button uioButton [type]="'submit'" [intent]="'primary'" [loading]="busy()">
                    {{ next() != null ? nextLabel() : completeLabel() }}
                  </button>
                </div>
              </div>
            </form>
            <!-- Empty at first, and said after each change of step. -->
            <p class="block-wizard__status" role="status">{{ announcement() }}</p>
          </div>
        }
      </div>
    </div>
  `,
})
export class UioWizard extends TitledBlockSection {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a step's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each step's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * The steps, in order. Their titles must be unique. The current step's
   * fields are the wizard's `ng-template[uioWizardStepContent]`.
   */
  readonly steps = input<readonly WizardStep[]>([]);
  /**
   * `stacked` sets the indicator over the form. `sidebar` sets it down the
   * side from the `md` breakpoint. Defaults to `stacked`.
   */
  readonly layout = input<BlockWizardLayout>("stacked");
  /** Whether the heading and the form centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /**
   * The current step's id. Two-way: unbound, the block keeps it, starting
   * from `defaultStep`; `[(step)]` keeps it in yours. An id no step has shows
   * the first step.
   */
  readonly step = model<string | undefined>(undefined);
  /** The step shown at first while `step` is unset. Defaults to the first step. */
  readonly defaultStep = input<string | undefined>(undefined);
  /**
   * Whether the current step may be left: called with its id and the
   * direction (`next` or `complete`, never for going back), and answering
   * true, false, or a promise of either. While a promise is out the forward
   * button is loading and nothing moves. A function and not an event, because
   * it answers.
   */
  readonly validateStep = input<
    ((id: string, direction: BlockWizardDirection) => boolean | Promise<boolean>) | undefined
  >(undefined);
  /** Shows the forward button loading and holds the wizard still, while the caller saves. Defaults to false. */
  readonly completing = input(false);
  /** The back button's text. */
  readonly backLabel = input.required<string>();
  /** The forward button's text on every step but the last. */
  readonly nextLabel = input.required<string>();
  /** The forward button's text on the last step. */
  readonly completeLabel = input.required<string>();
  /**
   * Whether the steps are taken in order: the indicator then only goes back.
   * False lets it jump ahead too, past `validateStep`. Defaults to true.
   */
  readonly linear = input(true);
  /**
   * What the live region says before a step's title, with `{current}` and
   * `{total}` standing for the numbers. Defaults to "Step {current} of {total}".
   */
  readonly stepLabel = input("Step {current} of {total}");
  /** The line under an optional step's title in the indicator. Defaults to "Optional". */
  readonly optionalLabel = input("Optional");

  /** The last step passed `validateStep`: save what was entered. The wizard stays where it is. */
  readonly wizardComplete = output<void>();

  protected readonly actions = contentChild(UioWizardActions);
  protected readonly footer = contentChild(UioWizardFooter);
  protected readonly stepContent = contentChild(UioWizardStepContent);
  protected readonly asTemplate = asTemplate;
  protected readonly asText = asText;

  private readonly indicator = viewChild<unknown, ElementRef<HTMLElement>>("indicator", {
    read: ElementRef,
  });
  private readonly heading = viewChild<unknown, ElementRef<HTMLElement>>("heading", {
    read: ElementRef,
  });
  private readonly indicatorSteps$ = viewChild(UioSteps);

  protected readonly index = computed(() =>
    wizardIndex(this.steps(), this.step() ?? this.defaultStep()),
  );
  protected readonly current = computed<WizardStep | undefined>(() => this.steps()[this.index()]);
  private readonly currentId = computed(() => this.current()?.id);
  protected readonly previous = computed(() => wizardPrevious(this.steps(), this.currentId()));
  protected readonly next = computed(() => wizardNext(this.steps(), this.currentId()));

  /** One level under the section's title, or the section's own level without one. */
  protected readonly stepLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );
  protected readonly indicatorSteps = computed<StepItem[]>(() => {
    const optional = this.optionalLabel();
    return this.steps().map((entry) => ({
      title: entry.title,
      description: entry.optional ? optional : undefined,
    }));
  });

  /** A `validateStep` promise that hasn't answered yet. */
  private readonly pending = signal(false);
  protected readonly busy = computed(() => this.pending() || this.completing());

  /** What the live region says: nothing until the step has changed. */
  protected readonly announcement = signal("");
  /** The step last rendered: `null` until the first render. */
  private lastStep: string | undefined | null = null;
  private destroyed = false;

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));

    // Said, and focused, after a change, never on the first render: the region
    // starts empty, so a server render and the first client render agree.
    afterRenderEffect(() => {
      const id = this.currentId();
      const title = this.current()?.title;
      const position = this.index() + 1;
      const total = this.steps().length;
      const label = this.stepLabel();
      const heading = this.heading()?.nativeElement;
      untracked(() => {
        const last = this.lastStep;
        if (last === id) return;
        this.lastStep = id;
        if (last === null || title === undefined) return;
        this.announcement.set(`${wizardStepLabel(label, position, total)}: ${title}`);
        heading?.focus();
      });
    });

    // Steps has no way to say a step can't be reached, so the indicator's
    // steps that go nowhere are marked here: in a linear wizard, every step
    // ahead. After mount only, so the server's markup has none.
    afterRenderEffect(() => {
      const linear = this.linear();
      const index = this.index();
      this.steps();
      const triggers = this.indicator()?.nativeElement.querySelectorAll(".steps__trigger") ?? [];
      triggers.forEach((trigger, at) => {
        if (linear && at > index) trigger.setAttribute("aria-disabled", "true");
        else trigger.removeAttribute("aria-disabled");
      });
    });
  }

  private goTo(id: string): void {
    if (id === this.currentId()) return;
    this.step.set(id);
  }

  /** Ask `validateStep` whether the current step may be left, then run `then`. */
  private leave(direction: "next" | "complete", then: () => void): void {
    const asked = this.currentId();
    if (this.busy() || asked === undefined) return;
    const validate = this.validateStep();
    const answer = validate ? validate(asked, direction) : true;
    if (typeof answer === "boolean") {
      if (answer) then();
      return;
    }
    this.pending.set(true);
    answer
      .catch(() => false)
      .then((ok) => {
        if (this.destroyed) return;
        this.pending.set(false);
        // A bound `step` may have moved meanwhile: the answer was about another step.
        if (ok && this.currentId() === asked) then();
      });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const next = this.next();
    if (next != null) this.leave("next", () => this.goTo(next));
    else this.leave("complete", () => this.wizardComplete.emit());
  }

  protected back(): void {
    const previous = this.previous();
    if (!this.busy() && previous != null) this.goTo(previous);
  }

  /** A click on the indicator: back at once, forwards only past `validateStep`. */
  protected jump(to: number): void {
    this.move(to);
    // Steps moves itself on a click and tells us after. Where the wizard
    // didn't follow (a step ahead in a linear one, a refusal, an answer still
    // to come), put it back on the step the wizard is on.
    this.indicatorSteps$()?.step.set(this.index());
  }

  private move(to: number): void {
    const steps = this.steps();
    const target = steps[to]?.id;
    if (
      this.busy() ||
      target === undefined ||
      !wizardCanGoTo(steps, this.currentId(), target, this.linear())
    ) {
      return;
    }
    if (to < this.index()) this.goTo(target);
    else this.leave("next", () => this.goTo(target));
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockWizardStyles({
      layout: this.layout(),
      align: this.align(),
      linear: this.linear(),
    });
  }
}
