import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioButton,
  UioCard,
  UioCheckbox,
  UioCollapsible,
  UioCollapsibleContent,
  UioCollapsibleTrigger,
  UioIcon,
  UioProgress,
  internalGlyph as glyph,
  nextMachineId,
} from "@ui-organized/angular";
import {
  ONBOARDING_CHECKLIST_LABELS,
  blockHeadingLevelBelow,
  blockOnboardingChecklistStyles,
  firstIncompleteTask,
  formatOnboardingProgress,
  onboardingComplete,
  onboardingOpenTask,
  onboardingProgress,
  type OnboardingOpenChoice,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { blockLabelledBy } from "./block-section";
import type {
  BlockHeadingLevel,
  OnboardingChecklistTask,
  OnboardingChecklistTaskCheckedChange,
} from "./types";

/** In place of the list once every task is done: a word of thanks, a next step. */
@Directive({ selector: "[uioOnboardingChecklistComplete]", standalone: true })
export class UioOnboardingChecklistComplete {}

/** Under the tasks: a link to the full guide, say. */
@Directive({ selector: "[uioOnboardingChecklistFooter]", standalone: true })
export class UioOnboardingChecklistFooter {}

/** A task, with what the template needs worked out once. */
interface TaskEntry {
  task: OnboardingChecklistTask;
  completed: boolean;
  hasDetail: boolean;
  intent: "primary" | "secondary";
  /** The action's link, when the task has an `href`. */
  link: BlockLinkEntry | undefined;
}

/**
 * The steps to get started, in a card: a title, a progress bar, and the tasks
 * in order, each ticked off by the page (or by the reader, for a `checkable`
 * one).
 *
 * The header folds the steps away (`collapsible`), and a close button reports
 * `(dismiss)` so the page can stop rendering it. By default only the first
 * unfinished task shows its description and action; the rest show their
 * titles, which open one at a time.
 *
 * It holds no progress of its own: every task's `completed` is the page's,
 * and a checkable task's box stays as `completed` says until the page answers
 * `(taskCheckedChange)`. The title names the section, unless `aria-label` or
 * `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioOnboardingChecklist title="Get started" [tasks]="tasks"
 *   progressLabel="{completed} of {total} done" (taskAction)="run($event)"></section>
 * ```
 */
@Component({
  selector: "[uioOnboardingChecklist]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioButton,
    UioCard,
    UioCheckbox,
    UioCollapsible,
    UioCollapsibleContent,
    UioCollapsibleTrigger,
    UioIcon,
    UioProgress,
  ],
  template: `
    <div uioCard [padding]="'none'" class="block-onboarding-checklist__card">
      @if (collapsible()) {
        <div
          uioCollapsible
          #checklist="uioCollapsible"
          class="block-onboarding-checklist__collapsible"
          [open]="open() ?? defaultOpen()"
          (openChange)="onOpenChange($event)"
        >
          <ng-container
            [ngTemplateOutlet]="header"
            [ngTemplateOutletContext]="{ $implicit: toggle }"
          />
          <ng-container [ngTemplateOutlet]="progressBar" />
          <div uioCollapsibleContent class="block-onboarding-checklist__panel">
            <ng-container [ngTemplateOutlet]="body" />
          </div>
          <ng-template #toggle>
            <button
              uioCollapsibleTrigger
              bare
              type="button"
              class="block-onboarding-checklist__toggle"
            >
              <ng-container [ngTemplateOutlet]="titleText" /><span
                class="block-onboarding-checklist__toggle-label"
                >{{ toggleLabel() }}</span
              ><span
                uioIcon
                class="block-onboarding-checklist__chevron"
                [name]="chevron"
                [size]="20"
              ></span>
            </button>
          </ng-template>
        </div>
      } @else {
        <ng-container
          [ngTemplateOutlet]="header"
          [ngTemplateOutletContext]="{ $implicit: titleText }"
        />
        <ng-container [ngTemplateOutlet]="progressBar" />
        <ng-container [ngTemplateOutlet]="body" />
      }
    </div>

    <ng-template #titleText>
      <span [id]="titleId" class="block-onboarding-checklist__title-text">{{ title() }}</span>
    </ng-template>

    <ng-template #header let-content>
      <div class="block-onboarding-checklist__header">
        <div class="block-onboarding-checklist__heading">
          <ng-container
            [ngTemplateOutlet]="heading"
            [ngTemplateOutletContext]="{
              $implicit: headingLevel(),
              className: titleClass,
              content,
            }"
          />
          @if (description() != null) {
            <div class="block-onboarding-checklist__description text-default-body-small">
              {{ description() }}
            </div>
          }
        </div>
        @if (dismissLabel() != null) {
          <button
            uioButton
            class="block-onboarding-checklist__dismiss"
            [intent]="'ghost'"
            [size]="'sm'"
            [icon]="close"
            [attr.aria-label]="dismissLabel()"
            (click)="dismiss.emit()"
          ></button>
        }
      </div>
    </ng-template>

    <ng-template #progressBar>
      <div class="block-onboarding-checklist__progress">
        <div
          uioProgress
          [size]="'sm'"
          [variant]="done() ? 'success' : 'default'"
          [value]="progress().percent"
          [label]="progressText()"
        ></div>
      </div>
    </ng-template>

    <ng-template #body>
      <div class="block-onboarding-checklist__body">
        @if (done() && complete()) {
          <div class="block-onboarding-checklist__complete">
            <ng-content select="[uioOnboardingChecklistComplete]" />
          </div>
        } @else if (entries().length > 0) {
          <ol class="block-onboarding-checklist__tasks">
            @for (entry of entries(); track entry.task.id) {
              <li
                class="block-onboarding-checklist__task"
                [attr.data-completed]="entry.completed ? '' : null"
              >
                @if (expandFirstIncomplete() && entry.hasDetail) {
                  <div
                    uioCollapsible
                    #inner="uioCollapsible"
                    class="block-onboarding-checklist__task-inner"
                    [open]="openTask() === entry.task.id"
                    (openChange)="chooseTask(entry.task.id, $event, inner)"
                  >
                    <ng-container
                      [ngTemplateOutlet]="marker"
                      [ngTemplateOutletContext]="{ $implicit: entry }"
                    />
                    <div class="block-onboarding-checklist__task-main">
                      <ng-container
                        [ngTemplateOutlet]="heading"
                        [ngTemplateOutletContext]="{
                          $implicit: taskLevel(),
                          className: taskTitleClass,
                          content: taskToggle,
                        }"
                      />
                      <div uioCollapsibleContent class="block-onboarding-checklist__task-panel">
                        <div class="block-onboarding-checklist__task-body">
                          <ng-container
                            [ngTemplateOutlet]="detail"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </div>
                      </div>
                    </div>
                    <ng-template #taskToggle>
                      <button
                        uioCollapsibleTrigger
                        bare
                        type="button"
                        class="block-onboarding-checklist__task-toggle"
                      >
                        {{ entry.task.title }}
                      </button>
                    </ng-template>
                  </div>
                } @else {
                  <div class="block-onboarding-checklist__task-inner">
                    <ng-container
                      [ngTemplateOutlet]="marker"
                      [ngTemplateOutletContext]="{ $implicit: entry }"
                    />
                    <div class="block-onboarding-checklist__task-main">
                      <ng-container
                        [ngTemplateOutlet]="heading"
                        [ngTemplateOutletContext]="{
                          $implicit: taskLevel(),
                          className: taskTitleClass,
                          content: taskTitle,
                        }"
                      />
                      @if (entry.hasDetail) {
                        <div class="block-onboarding-checklist__task-body">
                          <ng-container
                            [ngTemplateOutlet]="detail"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </div>
                      }
                    </div>
                    <ng-template #taskTitle>{{ entry.task.title }}</ng-template>
                  </div>
                }
              </li>
            }
          </ol>
        }
        @if (footer()) {
          <div class="block-onboarding-checklist__footer">
            <ng-content select="[uioOnboardingChecklistFooter]" />
          </div>
        }
      </div>
    </ng-template>

    <ng-template #marker let-entry>
      <div class="block-onboarding-checklist__marker">
        @if (entry.task.checkable) {
          <label
            uioCheckbox
            #box
            class="block-onboarding-checklist__checkbox"
            [checked]="entry.completed"
            [aria-label]="entry.task.title"
            (checkedChange)="check(entry.task.id, $event, box)"
          ></label>
        } @else {
          @if (entry.completed) {
            <span class="block-onboarding-checklist__check" aria-hidden="true"
              ><span uioIcon [name]="checkGlyph" [size]="14"></span
            ></span>
          } @else {
            <span class="block-onboarding-checklist__dot" aria-hidden="true"></span>
          }
          <span class="block-onboarding-checklist__state">{{
            entry.completed ? completedLabel() : incompleteLabel()
          }}</span>
        }
      </div>
    </ng-template>

    <ng-template #detail let-entry>
      @if (entry.task.description != null) {
        <div class="block-onboarding-checklist__task-description text-default-body-small">
          {{ entry.task.description }}
        </div>
      }
      @if (entry.task.actionLabel != null) {
        <div class="block-onboarding-checklist__task-action">
          @if (entry.link; as link) {
            <ng-container
              [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
              [ngTemplateOutletContext]="{ $implicit: link.link }"
              [ngTemplateOutletInjector]="link.injector"
            />
          } @else {
            <button
              uioButton
              [intent]="entry.intent"
              [size]="'sm'"
              (click)="taskAction.emit(entry.task.id)"
            >
              {{ entry.task.actionLabel }}
            </button>
          }
        </div>
      }
    </ng-template>

    <ng-template #heading let-level let-className="className" let-content="content">
      @switch (level) {
        @case (1) {
          <h1 [class]="className"><ng-container [ngTemplateOutlet]="content" /></h1>
        }
        @case (2) {
          <h2 [class]="className"><ng-container [ngTemplateOutlet]="content" /></h2>
        }
        @case (4) {
          <h4 [class]="className"><ng-container [ngTemplateOutlet]="content" /></h4>
        }
        @case (5) {
          <h5 [class]="className"><ng-container [ngTemplateOutlet]="content" /></h5>
        }
        @case (6) {
          <h6 [class]="className"><ng-container [ngTemplateOutlet]="content" /></h6>
        }
        @default {
          <h3 [class]="className"><ng-container [ngTemplateOutlet]="content" /></h3>
        }
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioOnboardingChecklist {
  /** The checklist's title, an `<h3>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** The title's heading level; a task's title is one below it. Defaults to 3. */
  readonly headingLevel = input<BlockHeadingLevel>(3);
  /** A line under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The steps, in order. Each task's `completed` is the page's. */
  readonly tasks = input.required<readonly OnboardingChecklistTask[]>();
  /** The line over the bar: `{completed}`, `{total}` and `{percent}` stand for the numbers. */
  readonly progressLabel = input.required<string>();
  /** The hidden words for a done task. Defaults to "Completed". */
  readonly completedLabel = input<string>(ONBOARDING_CHECKLIST_LABELS.completed);
  /** The hidden words for a task still to do. Defaults to "Not completed". */
  readonly incompleteLabel = input<string>(ONBOARDING_CHECKLIST_LABELS.incomplete);
  /** Whether the header folds the tasks away. Defaults to true. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /**
   * Whether the tasks show. Bound, it is yours: the checklist folds and
   * unfolds only as you move it, answering `(openChange)`. Unbound, the block
   * keeps it, starting from `defaultOpen`.
   */
  readonly open = input<boolean | undefined>(undefined);
  /** Whether the tasks show at first while `open` is unset. Defaults to true. */
  readonly defaultOpen = input(true, { transform: booleanAttribute });
  /** The hidden words in the header's toggle. Defaults to "Show steps". */
  readonly toggleLabel = input<string>(ONBOARDING_CHECKLIST_LABELS.toggle);
  /** The close button's accessible name: the button shows only with it. */
  readonly dismissLabel = input<string | undefined>(undefined);
  /**
   * Whether one task at a time shows its description and action, starting
   * with the first one not done. Off, every task shows its own. Defaults to true.
   */
  readonly expandFirstIncomplete = input(true, { transform: booleanAttribute });

  /** A task's action button (a task without `href`) was pressed: its id. */
  readonly taskAction = output<string>();
  /** A checkable task's box was pressed: its id, and whether it is now done. */
  readonly taskCheckedChange = output<OnboardingChecklistTaskCheckedChange>();
  /** The header folded or unfolded the tasks. */
  readonly openChange = output<boolean>();
  /** The close button was pressed. The block never hides itself. */
  readonly dismiss = output<void>();

  protected readonly complete = contentChild(UioOnboardingChecklistComplete);
  protected readonly footer = contentChild(UioOnboardingChecklistFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly checklist = viewChild<UioCollapsible>("checklist");

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The title's id, which names the checklist. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-onboarding-checklist__title text-strong-body-large";
  protected readonly taskTitleClass =
    "block-onboarding-checklist__task-title text-emphasis-body-medium";
  protected readonly chevron = glyph("chevron-down");
  protected readonly close = glyph("close");
  protected readonly checkGlyph = glyph("check");

  /** The reader's choice of open task, while `expandFirstIncomplete` keeps one open. */
  private readonly choice = signal<OnboardingOpenChoice | null>(null);

  protected readonly progress = computed(() => onboardingProgress(this.tasks()));
  protected readonly progressText = computed(() =>
    formatOnboardingProgress(this.progressLabel(), this.progress()),
  );
  protected readonly done = computed(() => onboardingComplete(this.tasks()));
  protected readonly openTask = computed(() =>
    this.expandFirstIncomplete() ? onboardingOpenTask(this.tasks(), this.choice()) : null,
  );
  protected readonly taskLevel = computed(() => blockHeadingLevelBelow(this.headingLevel()));

  /** Each task; its link is kept by the task's id, as it is tracked. */
  protected readonly entries = blockLinkList<TaskEntry[]>(this.injector, (entry) =>
    this.tasks().map((task) => {
      const completed = task.completed === true;
      const intent = completed ? "secondary" : "primary";
      return {
        task,
        completed,
        hasDetail: task.description != null || task.actionLabel != null,
        intent,
        link:
          task.actionLabel != null && task.href != null
            ? entry(
                task.id,
                { label: task.actionLabel, href: task.href },
                { intent, size: "sm" },
              )
            : undefined,
      };
    }),
  );

  protected readonly hostClass = computed(() =>
    blockOnboardingChecklistStyles({ complete: this.done(), collapsible: this.collapsible() }),
  );

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected onOpenChange(next: boolean): void {
    this.openChange.emit(next);
    // Bound `open` is the caller's: where it didn't follow, the Collapsible,
    // which moved itself, is put back.
    afterNextRender(
      () => {
        const held = this.open();
        const control = this.checklist();
        if (held !== undefined && control && control.open() !== held) control.open.set(held);
      },
      { injector: this.injector },
    );
  }

  protected chooseTask(id: string, next: boolean, control: UioCollapsible): void {
    this.choice.set({ id: next ? id : null, anchor: firstIncompleteTask(this.tasks())?.id });
    afterNextRender(
      () => {
        const held = this.openTask() === id;
        if (control.open() !== held) control.open.set(held);
      },
      { injector: this.injector },
    );
  }

  protected check(id: string, completed: boolean, control: UioCheckbox): void {
    this.taskCheckedChange.emit({ id, completed } satisfies OnboardingChecklistTaskCheckedChange);
    // The box is the page's: after the press has drawn, a box the page didn't
    // tick (or untick) goes back to what `completed` says.
    afterNextRender(
      () => {
        const held = this.tasks().find((task) => task.id === id)?.completed === true;
        if (control.checked() !== held) control.checked.set(held);
      },
      { injector: this.injector },
    );
  }
}
