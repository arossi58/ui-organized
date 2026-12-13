import { Component, Directive, computed, contentChild, input, model } from "@angular/core";
import { UioAccordion, type AccordionItem, type AccordionVariant } from "@ui-organized/angular";
import { blockFaqStyles, type BlockFaqLayout } from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, FAQItem } from "./types";

/** FAQ's actions, under the heading in its column: such as a link to the help centre. */
@Directive({ selector: "[uioFAQActions]", standalone: true })
export class UioFAQActions {}

/** Content under FAQ's questions, such as where to ask one that isn't here. */
@Directive({ selector: "[uioFAQFooter]", standalone: true })
export class UioFAQFooter {}

/** Two lists of ids hold the same ids in the same order. */
const sameIds = (a: readonly string[] | undefined, b: readonly string[] | undefined) =>
  (a ?? []).length === (b ?? []).length && (a ?? []).every((id, i) => id === b?.[i]);

/**
 * A heading over a list of questions, each opening on its answer: an
 * Accordion, centred under the heading or beside it.
 *
 * Each question is a heading holding its button, one level below the title
 * (level 3 under the default level 2), so a screen reader can move through the
 * questions by heading, under the section's own. The title names the section,
 * unless `aria-label` or `aria-labelledby` on the host does.
 *
 * `open` is two-way: unbound, the Accordion keeps the open questions itself,
 * starting from `defaultOpen`; `[(open)]` keeps them in yours.
 *
 * ```html
 * <section uioFAQ title="Frequently asked questions" [items]="questions">
 *   <p uioFAQFooter>Can't find what you're looking for? Write to us.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioFAQ]",
  standalone: true,
  imports: [BlockHeading, UioAccordion],
  template: `
    <div [class]="innerClass()">
      <div class="block-faq__layout">
        <div class="block-faq__intro">
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="layout() === 'split' ? 'start' : 'center'"
            [eyebrow]="eyebrow()"
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          ></div>
          @if (actions()) {
            <div class="block-faq__actions"><ng-content select="[uioFAQActions]" /></div>
          }
        </div>
        <div class="block-faq__body">
          <div
            uioAccordion
            class="block-faq__list"
            [items]="accordionItems()"
            [multiple]="multiple()"
            [value]="openIds()"
            (valueChange)="onValueChange($event)"
            [variant]="accordionVariant()"
            [size]="'lg'"
            [headingLevel]="questionLevel()"
          ></div>
          @if (footer()) {
            <div class="block-faq__footer"><ng-content select="[uioFAQFooter]" /></div>
          }
        </div>
      </div>
    </div>
  `,
})
export class UioFAQ extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Support". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's heading. It also names the section, unless `aria-label` or
   * `aria-labelledby` does. Each question is a heading one level below it, so
   * `headingLevel` sets both: an FAQ under a page's h2 takes 3, and its
   * questions are h4.
   */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each question is one below it, down to 6. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The questions, in the order a reader would ask them. */
  readonly items = input<readonly FAQItem[]>([]);
  /**
   * `stacked` centres the heading over the questions. `split` puts the heading
   * beside them, at the start, once the section is 45rem wide. Defaults to
   * `stacked`.
   */
  readonly layout = input<BlockFaqLayout>("stacked");
  /** Whether several answers can be open at once. Defaults to true. */
  readonly multiple = input(true);
  /**
   * The ids of the open questions. Two-way: unbound, the questions open and
   * close on their own, starting from `defaultOpen`; `[(open)]` keeps them in
   * yours. Each change emits `openChange` with the ids.
   */
  readonly open = model<readonly string[] | undefined>(undefined);
  /** The ids of the questions open at first while `open` is unset. */
  readonly defaultOpen = input<readonly string[] | undefined>(undefined);
  /** The Accordion's look: rules between questions, a bordered box, or a card each. Defaults to `default`. */
  readonly accordionVariant = input<AccordionVariant>("default");

  protected readonly actions = contentChild(UioFAQActions);
  protected readonly footer = contentChild(UioFAQFooter);

  /** One level below the title, and no deeper than the last level there is. */
  protected readonly questionLevel = computed(
    () => Math.min(this.headingLevel() + 1, 6) as 2 | 3 | 4 | 5 | 6,
  );
  protected readonly openIds = computed(() => this.open() ?? this.defaultOpen());
  protected readonly accordionItems = computed<AccordionItem[]>(() =>
    this.items().map(({ id, question, answer, disabled }) => ({
      value: id,
      title: question,
      content: answer,
      disabled,
    })),
  );

  /**
   * The Accordion's change. It reports each one twice (its `value` model and
   * its `valueChange` output share a name), so the same ids are not set again.
   */
  protected onValueChange(value: readonly (string | number)[]): void {
    const ids = value.map(String);
    if (sameIds(ids, this.openIds())) return;
    this.open.set(ids);
  }

  protected override blockClass(): string {
    return blockFaqStyles({ layout: this.layout() });
  }
}
