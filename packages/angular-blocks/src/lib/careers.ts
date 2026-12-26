import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioSectionHeaderActions,
  UioSelect,
  UioTabs,
  UioTag,
  type TabItem,
} from "@ui-organized/angular";
import {
  blockCareersStyles,
  careersCount,
  careersFilter,
  careersJobKey,
  filterCountLabel,
  groupCareers,
  type BlockAlign,
  type BlockCareersFilter,
  type BlockCategoryData,
} from "@ui-organized/blocks-core";
import { blockFilter, filterAnnouncement, holdFilterValue } from "./block-filter";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, CareersJob } from "./types";

/** Careers' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioCareersActions]", standalone: true })
export class UioCareersActions {}

/**
 * What shows in place of the openings when there are none, or none in the
 * chosen department, such as "No openings right now". Always give one.
 */
@Directive({ selector: "[uioCareersNoJobs]", standalone: true })
export class UioCareersNoJobs {}

/** Under the openings, such as a line for people who don't see their role. */
@Directive({ selector: "[uioCareersFooter]", standalone: true })
export class UioCareersFooter {}

const below = (level: BlockHeadingLevel) => Math.min(level + 1, 6) as BlockHeadingLevel;

/** A job, with its key and its link when it has an `href`. */
interface JobEntry {
  key: string;
  job: CareersJob;
  link: BlockLinkEntry | undefined;
}

/** A department's openings, with what its template needs worked out once. */
interface GroupEntry {
  key: string;
  /** The department's name, or `otherLabel` for the jobs whose department isn't listed. */
  label: string | undefined;
  /** What a screen reader hears beside the count, such as "Openings: 3". */
  countLabel: string;
  /** One level under the department's name, or at its level when it has none. */
  jobLevel: BlockHeadingLevel;
  jobs: JobEntry[];
}

/**
 * A company's open roles, grouped by department, with a filter to narrow them
 * to one.
 *
 * Each department with an opening is a group: its name is a heading one level
 * below the section's, with the number of openings beside it, over a list of
 * jobs. A job's title is a heading one level below that; with an `href`, the
 * title is the link, stretched over the whole row: give the block an
 * `ng-template[uioBlockLink]` to render those as router links. After the
 * filter changes, a polite live region says how many openings are left. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * Unbound, the block keeps `department` itself, starting from
 * `defaultDepartment`; `[(department)]` keeps it in yours.
 *
 * ```html
 * <section uioCareers title="Open roles" [jobs]="jobs" [departments]="departments" allLabel="All">
 *   <p uioCareersNoJobs>No openings right now.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioCareers]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioSectionHeaderActions,
    UioSelect,
    UioTabs,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-careers__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioCareersActions]" /></div>
            }
          </div>
        }
        <div class="block-careers__body">
          @if (drawn() === "tabs") {
            <!--
              The chosen tab's panel holds the openings; the others are empty
              and hidden, so a job is in the page once.
            -->
            <div
              uioTabs
              class="block-careers__tabs"
              [tabs]="tabs()"
              [value]="choice.selected()"
              (valueChange)="$event !== undefined && choice.choose($event)"
            ></div>
          }
          @if (drawn() === "select") {
            <div class="block-careers__controls">
              <div class="block-careers__filter">
                <div
                  uioSelect
                  [label]="filterLabel()"
                  [options]="choice.options()"
                  [value]="choice.selected()"
                  (valueChange)="$event !== undefined && choice.choose($event)"
                ></div>
              </div>
            </div>
          }
          @if (drawn() !== "none") {
            <!-- Empty at first, and said after each change to the filter. -->
            <p class="block-careers__status" role="status">{{ announcement() }}</p>
          }
          @if (drawn() !== "tabs") {
            <ng-container [ngTemplateOutlet]="openings" />
          }
        </div>
        @if (footer()) {
          <div class="block-careers__footer"><ng-content select="[uioCareersFooter]" /></div>
        }
      </div>
    </div>

    <!-- The openings the filter leaves, by department, or what stands in for them. -->
    <ng-template #openings>
      @if (groups().length > 0) {
        <div class="block-careers__groups">
          @for (group of groups(); track group.key) {
            <div class="block-careers__group">
              @if (group.label != null) {
                <div class="block-careers__group-header">
                  @switch (groupLevel()) {
                    @case (1) {
                      <h1 class="block-careers__department text-strong-heading-small">
                        {{ group.label }}
                      </h1>
                    }
                    @case (2) {
                      <h2 class="block-careers__department text-strong-heading-small">
                        {{ group.label }}
                      </h2>
                    }
                    @case (4) {
                      <h4 class="block-careers__department text-strong-heading-small">
                        {{ group.label }}
                      </h4>
                    }
                    @case (5) {
                      <h5 class="block-careers__department text-strong-heading-small">
                        {{ group.label }}
                      </h5>
                    }
                    @case (6) {
                      <h6 class="block-careers__department text-strong-heading-small">
                        {{ group.label }}
                      </h6>
                    }
                    @default {
                      <h3 class="block-careers__department text-strong-heading-small">
                        {{ group.label }}
                      </h3>
                    }
                  }
                  <span class="block-careers__count">
                    <span
                      uioTag
                      aria-hidden="true"
                      [variant]="'neutral'"
                      [appearance]="'subtle'"
                      [shape]="'pill'"
                      [size]="'sm'"
                      >{{ group.jobs.length }}</span
                    >
                    <span class="block-careers__count-label">{{ group.countLabel }}</span>
                  </span>
                </div>
              }
              <ul class="block-careers__list">
                @for (entry of group.jobs; track entry.key) {
                  <li
                    [class]="
                      entry.link
                        ? 'block-careers__job block-careers__job--linked'
                        : 'block-careers__job'
                    "
                  >
                    <div class="block-careers__main">
                      <div class="block-careers__heading">
                        @switch (group.jobLevel) {
                          @case (1) {
                            <h1 class="block-careers__title text-strong-body-large">
                              <ng-container
                                [ngTemplateOutlet]="jobTitle"
                                [ngTemplateOutletContext]="{ $implicit: entry }"
                              />
                            </h1>
                          }
                          @case (2) {
                            <h2 class="block-careers__title text-strong-body-large">
                              <ng-container
                                [ngTemplateOutlet]="jobTitle"
                                [ngTemplateOutletContext]="{ $implicit: entry }"
                              />
                            </h2>
                          }
                          @case (3) {
                            <h3 class="block-careers__title text-strong-body-large">
                              <ng-container
                                [ngTemplateOutlet]="jobTitle"
                                [ngTemplateOutletContext]="{ $implicit: entry }"
                              />
                            </h3>
                          }
                          @case (5) {
                            <h5 class="block-careers__title text-strong-body-large">
                              <ng-container
                                [ngTemplateOutlet]="jobTitle"
                                [ngTemplateOutletContext]="{ $implicit: entry }"
                              />
                            </h5>
                          }
                          @case (6) {
                            <h6 class="block-careers__title text-strong-body-large">
                              <ng-container
                                [ngTemplateOutlet]="jobTitle"
                                [ngTemplateOutletContext]="{ $implicit: entry }"
                              />
                            </h6>
                          }
                          @default {
                            <h4 class="block-careers__title text-strong-body-large">
                              <ng-container
                                [ngTemplateOutlet]="jobTitle"
                                [ngTemplateOutletContext]="{ $implicit: entry }"
                              />
                            </h4>
                          }
                        }
                        @if (entry.job.tags?.length) {
                          <div class="block-careers__tags">
                            @for (tag of entry.job.tags; track $index) {
                              <span
                                uioTag
                                [variant]="'brand'"
                                [appearance]="'subtle'"
                                [shape]="'pill'"
                                [size]="'sm'"
                                >{{ tag }}</span
                              >
                            }
                          </div>
                        }
                      </div>
                      @if (entry.job.description != null) {
                        <p class="block-careers__description text-default-body-medium">
                          {{ entry.job.description }}
                        </p>
                      }
                    </div>
                    @if (entry.job.location != null || entry.job.type != null) {
                      <ul class="block-careers__facts text-default-body-medium">
                        <!-- [textContent]: a space around the text would sit before the dot
                             between facts (#292). See Events. -->
                        @if (entry.job.location != null) {
                          <li
                            class="block-careers__fact block-careers__fact--location"
                            [textContent]="entry.job.location"
                          ></li>
                        }
                        @if (entry.job.type != null) {
                          <li
                            class="block-careers__fact block-careers__fact--type"
                            [textContent]="entry.job.type"
                          ></li>
                        }
                      </ul>
                    }
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      } @else {
        <div class="block-careers__empty"><ng-content select="[uioCareersNoJobs]" /></div>
      }
    </ng-template>

    <!-- A job's title: the link to the posting, or its text. -->
    <ng-template #jobTitle let-entry>
      @if (entry.link; as link) {
        <ng-container
          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: link.link }"
          [ngTemplateOutletInjector]="link.injector"
        />
      } @else {
        {{ entry.job.title }}
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioCareers extends TitledBlockSection {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a department's name takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each department's name is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The openings, in the order to show them within their department. */
  readonly jobs = input<readonly CareersJob[]>([]);
  /**
   * The departments, in the order to show their groups and list them in the
   * filter. One without an opening has no group.
   */
  readonly departments = input<readonly BlockCategoryData[]>([]);
  /**
   * The heading of the last group, the jobs whose department isn't listed,
   * such as "Other". Without it that group has no heading.
   */
  readonly otherLabel = input<string | undefined>(undefined);
  /** Whether the heading (and a Select filter) centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /**
   * How the openings are narrowed to one department: a row of `tabs`, a
   * `select`, or not at all (`none`). Nothing is drawn while there is nothing
   * to narrow. Defaults to `tabs`.
   */
  readonly filter = input<BlockCareersFilter>("tabs");
  /** The first tab's or option's text, which shows every department, such as "All". Give one unless `filter` is `none`. */
  readonly allLabel = input<string | undefined>(undefined);
  /**
   * The chosen department's id, or `null` for all. Unbound, the block keeps
   * it, starting from `defaultDepartment`; bound, it is yours, and
   * `[(department)]` keeps the two together. An id no department has counts as
   * `null`.
   */
  readonly department = input<string | null | undefined>(undefined);
  /** The department chosen at first while `department` is unset. Defaults to `null`, all of them. */
  readonly defaultDepartment = input<string | null>(null);
  /** The Select's label, which isn't shown. Defaults to "Department". */
  readonly filterLabel = input("Department");
  /**
   * What the live region says after the filter changes, with `{count}`
   * standing for how many openings are left. The default is "Results: {count}".
   */
  readonly resultsLabel = input("Results: {count}");
  /**
   * What a screen reader hears beside each department's count, with `{count}`
   * standing for the number. The default is "Openings: {count}".
   */
  readonly openingsLabel = input("Openings: {count}");

  /** The filter changed: a department's id, or `null` for all. */
  readonly departmentChange = output<string | null>();

  protected readonly actions = contentChild(UioCareersActions);
  protected readonly footer = contentChild(UioCareersFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly openingsTemplate = viewChild<TemplateRef<unknown>>("openings");
  private readonly tabsControl = viewChild(UioTabs);
  private readonly selectControl = viewChild(UioSelect);

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly groupLevel = computed(() =>
    this.title() != null ? below(this.headingLevel()) : this.headingLevel(),
  );

  /** Drawn only while there is something to narrow, and narrowing only while drawn. */
  protected readonly drawn = computed(() =>
    careersFilter(this.filter(), this.departments(), this.jobs().length),
  );
  protected readonly choice = blockFilter({
    entries: this.departments,
    shown: () => this.drawn() !== "none",
    value: this.department,
    defaultValue: this.defaultDepartment,
    allLabel: this.allLabel,
    change: (id) => this.departmentChange.emit(id),
  });
  protected readonly tabs = computed<TabItem[]>(() => {
    const selected = this.choice.selected();
    const openings = this.openingsTemplate();
    return this.choice
      .options()
      .map((tab) => ({ ...tab, content: tab.value === selected ? openings : undefined }));
  });

  /** Every job with its key and its link, kept by that key, by the job it was built from. */
  private readonly entries = blockLinkList(this.injector, (entry) => {
    const entries = new Map<CareersJob, JobEntry>();
    this.jobs().forEach((job, index) => {
      const key = careersJobKey(job) || String(index);
      entries.set(job, {
        key,
        job,
        link:
          job.href != null
            ? entry(
                key,
                { id: job.id, label: job.title, href: job.href, onClick: job.onClick },
                { className: "block-careers__link" },
              )
            : undefined,
      });
    });
    return entries;
  });

  /** The openings the filter leaves, a group for each department that has any. */
  protected readonly groups = computed<GroupEntry[]>(() => {
    const entries = this.entries();
    const level = this.groupLevel();
    const openingsLabel = this.openingsLabel();
    return groupCareers(this.jobs(), this.departments(), this.choice.chosen()).map((group) => {
      const label = group.id == null ? this.otherLabel() : (group.label ?? undefined);
      return {
        key: group.id ?? "\u0000other",
        label,
        countLabel: filterCountLabel(openingsLabel, group.jobs.length),
        jobLevel: label != null ? below(level) : level,
        jobs: group.jobs.map((job) => entries.get(job)!),
      };
    });
  });

  /** What the live region says: nothing until the filter has changed. */
  protected readonly announcement = filterAnnouncement(
    this.choice.chosen,
    this.resultsLabel,
    computed(() => careersCount(this.groups())),
  );

  constructor() {
    super();
    holdFilterValue(this.tabsControl, this.choice.selected);
    holdFilterValue(this.selectControl, this.choice.selected);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockCareersStyles({ filter: this.drawn(), align: this.align() });
  }
}
