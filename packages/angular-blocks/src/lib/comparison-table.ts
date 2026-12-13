import {
  Component,
  Directive,
  Injector,
  computed,
  contentChild,
  inject,
  input,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioIcon,
  UioSectionHeaderActions,
  UioTag,
  internalGlyph as glyph,
  nextMachineId,
} from "@ui-organized/angular";
import {
  blockComparisonStyles,
  comparisonValue,
  cx,
  type BlockAlign,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, ComparisonGroup, ComparisonPlan } from "./types";

/** ComparisonTable's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioComparisonTableActions]", standalone: true })
export class UioComparisonTableActions {}

/** Content under ComparisonTable's table, such as a note on taxes or a link to every feature. */
@Directive({ selector: "[uioComparisonTableFooter]", standalone: true })
export class UioComparisonTableFooter {}

/**
 * A heading over a table of what each plan includes: a column a plan, a row a
 * feature, and the features in named groups.
 *
 * It is a real table, so a screen reader reads each value with its plan and
 * its feature, and hears a check or a dash as words. When the column is too
 * narrow for every plan, the table scrolls sideways in a group of its own,
 * named by the caption, which a keyboard can focus and scroll, with the
 * features held at the start. A group, not a region: the section is already a
 * region of the same name, and two landmarks may not share one. The title
 * names the section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * Plan buttons render as links: give the block an `ng-template[uioBlockLink]`
 * to render them as router links.
 *
 * ```html
 * <section uioComparisonTable title="Compare plans" [plans]="plans" [groups]="groups"></section>
 * ```
 */
@Component({
  selector: "[uioComparisonTable]",
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioIcon,
    UioSectionHeaderActions,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-comparison__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [eyebrow]="eyebrow()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions>
                <ng-content select="[uioComparisonTableActions]" />
              </div>
            }
          </div>
        }
        <!--
          Focusable, so a keyboard can scroll a table wider than the column
          (axe's scrollable-region-focusable). A group rather than a region,
          because the section is already a region of the same name.
        -->
        <div
          class="block-comparison__scroller"
          role="group"
          tabindex="0"
          [attr.aria-labelledby]="tableName() != null ? captionId : null"
          [attr.aria-label]="tableName() != null ? null : label()"
        >
          <table class="block-comparison__table" [style.--block-comparison-plans]="plans().length">
            @if (tableName() != null) {
              <caption [id]="captionId" class="block-comparison__caption">
                {{
                  tableName()
                }}
              </caption>
            }
            <thead>
              <tr class="block-comparison__names">
                <td class="block-comparison__corner" [attr.rowspan]="headerRows()"></td>
                @for (column of columns(); track column.plan.id) {
                  <th scope="col" [class]="column.planClass">
                    <span class="block-comparison__plan-name text-strong-body-large">{{
                      column.plan.name
                    }}</span>
                    @if (column.plan.badge != null) {
                      <span uioTag variant="brand" appearance="subtle" shape="pill" size="sm">{{
                        column.plan.badge
                      }}</span>
                    }
                  </th>
                }
              </tr>
              @if (hasDescriptions()) {
                <tr class="block-comparison__descriptions">
                  @for (column of columns(); track column.plan.id) {
                    <td [class]="column.descriptionClass">{{ column.plan.description }}</td>
                  }
                </tr>
              }
              @if (hasActions()) {
                <tr class="block-comparison__actions">
                  @for (column of columns(); track column.plan.id) {
                    <!-- A plan without a button still gets its cell in the row. -->
                    <td [class]="column.actionClass">
                      @if (column.action; as action) {
                        <div class="block-comparison__action-inner">
                          <ng-container
                            [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                            [ngTemplateOutletContext]="{ $implicit: action.link }"
                            [ngTemplateOutletInjector]="action.injector"
                          />
                        </div>
                      }
                    </td>
                  }
                </tr>
              }
            </thead>
            @for (group of groups(); track group.id) {
              <tbody class="block-comparison__group">
                @if (group.title != null) {
                  <tr class="block-comparison__group-row">
                    <th scope="rowgroup" class="block-comparison__group-title">
                      <span class="text-strong-body-medium">{{ group.title }}</span>
                    </th>
                    @for (column of columns(); track column.plan.id) {
                      <td [class]="column.groupCellClass"></td>
                    }
                  </tr>
                }
                @for (feature of group.features; track feature.id) {
                  <tr class="block-comparison__row">
                    <th scope="row" class="block-comparison__feature">
                      <span class="block-comparison__feature-label text-default-body-medium">{{
                        feature.label
                      }}</span>
                      @if (feature.description != null) {
                        <span
                          class="block-comparison__feature-description text-default-body-small"
                          >{{ feature.description }}</span
                        >
                      }
                    </th>
                    @for (column of columns(); track column.plan.id) {
                      <td [class]="column.valueClass">
                        @switch (kindOf(feature.values[column.plan.id])) {
                          @case ("content") {
                            <span class="text-default-body-medium">{{
                              feature.values[column.plan.id]
                            }}</span>
                          }
                          @case ("included") {
                            <span
                              class="block-comparison__mark block-comparison__mark--included"
                              aria-hidden="true"
                              ><span uioIcon [name]="check" [size]="20"></span
                            ></span>
                            <span class="block-comparison__sr">{{ includedLabel() }}</span>
                          }
                          @default {
                            <span
                              class="block-comparison__mark block-comparison__mark--excluded"
                              aria-hidden="true"
                              ><span uioIcon [name]="minus" [size]="20"></span
                            ></span>
                            <span class="block-comparison__sr">{{ excludedLabel() }}</span>
                          }
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            }
          </table>
        </div>
        @if (footer()) {
          <div class="block-comparison__footer">
            <ng-content select="[uioComparisonTableFooter]" />
          </div>
        }
      </div>
    </div>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
})
export class UioComparisonTable extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Plans". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise, and
   * the table's caption unless `caption` is given.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The plans, in reading order: a column each. */
  readonly plans = input<readonly ComparisonPlan[]>([]);
  /** The features, in groups. A single group with no title is a plain list. */
  readonly groups = input<readonly ComparisonGroup[]>([]);
  /** What a screen reader hears for a check. Defaults to "Included". */
  readonly includedLabel = input("Included");
  /** What a screen reader hears for a dash. Defaults to "Not included". */
  readonly excludedLabel = input("Not included");
  /**
   * The table's name, read before its rows, and the name of the group it
   * scrolls in. Defaults to the `title`; without either, the group is named
   * by `label`.
   */
  readonly caption = input<string | undefined>(undefined);
  /** The scrolling group's name when there is no caption or title. Defaults to "Plan comparison". */
  readonly label = input("Plan comparison");
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  readonly align = input<BlockAlign>("center");

  protected readonly actions = contentChild(UioComparisonTableActions);
  protected readonly footer = contentChild(UioComparisonTableFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);
  protected readonly captionId = `block:${nextMachineId()}:caption`;
  protected readonly check = glyph("check");
  protected readonly minus = glyph("minus");
  protected readonly kindOf = comparisonValue;

  protected readonly tableName = computed(() => this.caption() ?? this.title());
  protected readonly hasDescriptions = computed(() =>
    this.plans().some((plan) => plan.description != null),
  );
  protected readonly hasActions = computed(() => this.plans().some((plan) => plan.action != null));
  /** The corner cell spans every header row: the names, and the descriptions and buttons when any plan has them. */
  protected readonly headerRows = computed(
    () => 1 + Number(this.hasDescriptions()) + Number(this.hasActions()),
  );

  /** Each plan's column: its cells' classes, tinted when highlighted, and its button. */
  protected readonly columns = computed(() =>
    this.plans().map((plan) => {
      const tint = (part: string) => plan.highlighted && `block-comparison__${part}--highlighted`;
      const action = plan.action;
      let link;
      if (action) {
        const { intent, ...rest } = action;
        link = blockLinkEntries([rest], this.injector, {
          intent: intent ?? (plan.highlighted ? "primary" : "secondary"),
        })[0];
      }
      return {
        plan,
        planClass: cx("block-comparison__plan", tint("plan")),
        descriptionClass: cx(
          "block-comparison__plan-description text-default-body-small",
          tint("plan-description"),
        ),
        actionClass: cx("block-comparison__action", tint("action")),
        groupCellClass: cx("block-comparison__group-cell", tint("group-cell")),
        valueClass: cx("block-comparison__value", tint("value")),
        action: link,
      };
    }),
  );

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockComparisonStyles({ align: this.align() });
  }
}
