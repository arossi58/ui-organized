import {
  Component,
  Directive,
  HostAttributeToken,
  Injector,
  computed,
  contentChild,
  inject,
  input,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioFeaturedIcon, internalGlyph as glyph } from "@ui-organized/angular";
import {
  STATUS_PAGE_ICONS,
  blockStatusPageStyles,
  statusPageActionIntent,
  statusPageAlign,
  statusPageRole,
  type BlockAlign,
  type BlockPadding,
  type BlockStatusPageLayout,
  type BlockStatusPageStatus,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, StatusPageAction } from "./types";

/** `split` only: beside the text, such as an illustration. Ignored when centred. */
@Directive({ selector: "[uioStatusPageMedia]", standalone: true })
export class UioStatusPageMedia {}

/** Content under StatusPage's actions, such as a search box or a line of links. */
@Directive({ selector: "[uioStatusPageContent]", standalone: true })
export class UioStatusPageContent {}

/**
 * A page that says one thing happened, or didn't: a page that wasn't found,
 * an error, a success, planned maintenance. An icon, an optional figure such
 * as "404", a title, a line of description and the ways out.
 *
 * EmptyState at the scale of a page. `status` picks the icon, its colour and
 * how the page is announced (`role="alert"` for an error, `role="status"` for
 * a success; a `role` of your own on the host applies to the other two), and
 * nothing about the copy. The title is an `<h1>` unless told otherwise, since
 * this is usually the whole page, and names the section unless `aria-label` or
 * `aria-labelledby` on the host does.
 *
 * The actions render as links: give the block an `ng-template[uioBlockLink]`
 * to render them as router links.
 *
 * ```html
 * <main uioStatusPage code="404" title="Page not found" [actions]="[{ label: 'Go home', href: '/' }]"></main>
 * ```
 */
@Component({
  selector: "[uioStatusPage]",
  standalone: true,
  imports: [BlockHeading, NgTemplateOutlet, UioBlockLinkButton, UioFeaturedIcon],
  template: `
    <div [class]="innerClass()">
      <div class="block-status-page__layout">
        <div class="block-status-page__body">
          <div class="block-status-page__icon">
            <span
              uioFeaturedIcon
              [icon]="glyphOrIcon()"
              [variant]="look().color"
              [size]="'xl'"
            ></span>
          </div>
          @if (code() != null) {
            <p class="block-status-page__code text-strong-display-large" aria-hidden="true">
              {{ code() }}
            </p>
          }
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="resolvedAlign()"
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          ></div>
          @if (entries().length > 0) {
            <div class="block-status-page__actions">
              @for (entry of entries(); track entry.key) {
                <ng-container
                  [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                  [ngTemplateOutletContext]="{ $implicit: entry.link }"
                  [ngTemplateOutletInjector]="entry.injector"
                />
              }
            </div>
          }
          @if (content()) {
            <div class="block-status-page__content">
              <ng-content select="[uioStatusPageContent]" />
            </div>
          }
        </div>
        @if (layout() === "split" && media()) {
          <div class="block-status-page__media"><ng-content select="[uioStatusPageMedia]" /></div>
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
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[attr.role]": "role()",
  },
})
export class UioStatusPage extends TitledBlockSection {
  /**
   * What happened, which picks the icon, its colour and how the page is
   * announced: `error` is an alert, `success` a status, and `not-found` and
   * `maintenance` just a page. Defaults to `not-found`.
   */
  readonly status = input<BlockStatusPageStatus>("not-found");
  /** A registered icon's name, in place of the status's own. The colour stays the status's. */
  readonly icon = input<string | undefined>(undefined);
  /**
   * `centered` is one column. `split` sets the media beside the text once the
   * section is 45rem wide. Defaults to `centered`.
   */
  readonly layout = input<BlockStatusPageLayout>("centered");
  /** Whether the text centres or starts at the edge. Defaults to `center`, or `start` for `split`. */
  readonly align = input<BlockAlign | undefined>(undefined);
  /** A figure over the title, such as "404". Decoration: hidden from a screen reader. */
  readonly code = input<string | undefined>(undefined);
  /** The page's title, an `<h1>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 1: this is usually the whole page. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The ways out, as Buttons: the first `primary` and the rest `secondary`, unless one says. */
  readonly actions = input<readonly StatusPageAction[] | undefined>(undefined);
  /** The space above and below the content. Defaults to `lg`, where a Section's is `md`. */
  override readonly padding = input<BlockPadding>("lg");

  protected readonly media = contentChild(UioStatusPageMedia);
  protected readonly content = contentChild(UioStatusPageContent);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);
  /** The caller's own `role`, which an error's or a success's replaces. */
  private readonly ownRole = inject(new HostAttributeToken("role"), { optional: true });

  protected readonly look = computed(() => STATUS_PAGE_ICONS[this.status()]);
  protected readonly glyphOrIcon = computed(() => this.icon() ?? glyph(this.look().glyph));
  protected readonly resolvedAlign = computed(() => statusPageAlign(this.layout(), this.align()));
  protected readonly role = computed(() => statusPageRole(this.status()) ?? this.ownRole);

  /** Each action as a large Button, kept by its key. */
  protected readonly entries = blockLinkList<(BlockLinkEntry & { key: string })[]>(
    this.injector,
    (entry) =>
      (this.actions() ?? []).map((action, index) => {
        const { intent: _intent, ...link } = action;
        const key = link.id ?? link.label ?? String(index);
        return {
          ...entry(key, link, { intent: statusPageActionIntent(action, index), size: "lg" }),
          key,
        };
      }),
  );

  protected override blockClass(): string {
    return blockStatusPageStyles({
      layout: this.layout(),
      status: this.status(),
      align: this.resolvedAlign(),
    });
  }
}
