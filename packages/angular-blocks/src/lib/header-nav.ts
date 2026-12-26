import {
  booleanAttribute,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAccordion,
  UioIcon,
  UioNavigationMenu,
  UioNavigationMenuItem,
  UioNavigationMenuLink,
  UioSheet,
  UioSheetFooter,
  UioSheetTitle,
  UioSheetTrigger,
  internalGlyph as glyph,
  type AccordionItem,
} from "@ui-organized/angular";
import {
  blockHeaderNavStyles,
  cx,
  type BlockHeaderNavCollapse,
  type BlockPadding,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { BlockInjector, BlockItemView, itemViews } from "./block-item-view";
import { BlockSection } from "./block-section";
import type { HeaderNavGroup, HeaderNavItem, HeaderNavLink } from "./types";

/** HeaderNav's brand at the start of the bar, usually a link home. */
@Directive({ selector: "[uioHeaderNavBrand]", standalone: true })
export class UioHeaderNavBrand {}

/**
 * HeaderNav's actions, such as Sign in: an `ng-template`, because the block
 * draws them twice, at the end of the bar and at the foot of the open sheet
 * where the links fold behind the menu button.
 *
 * ```html
 * <ng-template uioHeaderNavActions><a uioButton href="/signin">Sign in</a></ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioHeaderNavActions]", standalone: true })
export class UioHeaderNavActions {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** What an `ng-template[uioHeaderNavLink]` gets: the link, as `let-link`. */
export interface HeaderNavLinkContext {
  $implicit: HeaderNavLink;
}

/**
 * Renders the links in HeaderNav's bar and panels your way, such as router
 * links: an `ng-template` given each link as `let-link`, with
 * `uioHeaderNavMenuLink` on the element it renders. The sheet's links are
 * Buttons, which `ng-template[uioBlockLink]` renders, as in every block.
 *
 * ```html
 * <header uioHeaderNav [items]="items">
 *   <ng-template uioHeaderNavLink let-link>
 *     <a uioHeaderNavMenuLink [routerLink]="link.href"></a>
 *   </ng-template>
 *   <ng-template uioBlockLink let-link>
 *     <a uioBlockLinkButton [routerLink]="link.href"></a>
 *   </ng-template>
 * </header>
 * ```
 */
@Directive({ selector: "ng-template[uioHeaderNavLink]", standalone: true })
export class UioHeaderNavLink {
  readonly template = inject<TemplateRef<HeaderNavLinkContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioHeaderNavLink,
    context: unknown,
  ): context is HeaderNavLinkContext {
    return true;
  }
}

/**
 * Provided per bar or panel link, for the `uioHeaderNavMenuLink` a caller
 * renders it with: the link as it is now, since the injector is kept while
 * the link's place is, and the link changes under it.
 */
const HEADER_NAV_LINK = new InjectionToken<() => HeaderNavLink>("ui-organized header nav link");

function injectHeaderNavLink(): () => HeaderNavLink {
  const link = inject(HEADER_NAV_LINK, { optional: true });
  if (!link) {
    throw new Error(
      "uioHeaderNavMenuLink renders a HeaderNav link: put it inside an ng-template[uioHeaderNavLink] in a HeaderNav.",
    );
  }
  return link;
}

/**
 * The library's NavigationMenuLink, as HeaderNav renders a link in its bar or
 * a panel: the link's icon, description and `current`, `data-block-link`, and
 * the link's label unless you give it your own. A link's `onClick` runs on
 * click. It extends `UioNavigationMenuLink`, so don't add that beside it.
 *
 * ```html
 * <a uioHeaderNavMenuLink [routerLink]="link.href"></a>
 * ```
 */
@Component({
  selector: "a[uioHeaderNavMenuLink]",
  standalone: true,
  imports: [NgTemplateOutlet, UioIcon],
  // NavigationMenuLink's template, with the label as the default content.
  template: `
    <ng-template #title
      ><ng-content>{{ navLink().label }}</ng-content></ng-template
    >
    @if (inPanel()) {
      @if (icon(); as name) {
        <span [class]="classes.linkIcon"
          ><span uioIcon [name]="name" [size]="iconSize"></span
        ></span>
      }
      <span [class]="classes.linkBody"
        ><span [class]="classes.linkTitle"><ng-container [ngTemplateOutlet]="title" /></span>
        @if (description() != null) {
          <span [class]="classes.linkDescription">{{ description() }}</span>
        }
      </span>
    } @else {
      <ng-container [ngTemplateOutlet]="title" />
    }
  `,
  host: {
    "data-block-link": "",
    "(click)": "navLink().onClick?.($event)",
  },
})
export class UioHeaderNavMenuLink extends UioNavigationMenuLink {
  protected readonly navLink = injectHeaderNavLink();
  /** The link's. */
  override readonly current = input(!!this.navLink().current, { transform: booleanAttribute });
  /** The link's: an icon before the title, in a panel. */
  override readonly icon = input(
    // The library's declarations drop `| undefined` from these two inputs.
    this.navLink().icon as ReturnType<UioNavigationMenuLink["icon"]>,
  );
  /** The link's: a line under the title, in a panel. */
  override readonly description = input(
    this.navLink().description as ReturnType<UioNavigationMenuLink["description"]>,
  );
}

const isGroup = (item: HeaderNavItem): item is HeaderNavGroup =>
  Array.isArray((item as HeaderNavGroup).links);

const groupKey = (group: HeaderNavGroup, index: number) => group.id ?? group.label ?? String(index);
const linkKey = (link: HeaderNavLink, index: number) => link.id ?? link.label ?? String(index);

/** A bar link's kept injector, and what its link reads once. */
interface MenuLinkInjector {
  injector: Injector;
  variant: readonly unknown[];
  last: HeaderNavLink;
}

interface SheetGroup {
  key: string;
  label: string;
  links: BlockLinkEntry[];
}

type SheetRun =
  | { links: BlockLinkEntry[]; groups?: undefined }
  | { groups: SheetGroup[]; links?: undefined };

/**
 * The bar across the top of a page: the brand, the site's links and the
 * actions. Where the bar has room the links are a NavigationMenu; where it
 * hasn't, they fold behind a menu button into a Sheet, with each group an
 * accordion section. The fold is CSS alone, at a container breakpoint.
 *
 * The actions go with the links: in the bar where it has room, and at the
 * foot of the sheet where it hasn't, since a phone's bar seldom fits the brand,
 * two buttons and the menu button. Both navs are named "Main", and only one is
 * ever in the accessibility tree: the bar's is `display: none` while folded,
 * and the sheet's is rendered only while the sheet is open.
 *
 * `open` is two-way: unbound, the block keeps the sheet's state itself,
 * starting from `defaultOpen`; `[(open)]` keeps it in yours. Following a link
 * in the sheet closes it, after the link's own click handlers.
 *
 * ```html
 * <header uioHeaderNav [items]="items">
 *   <a uioHeaderNavBrand href="/">Mossway</a>
 *   <ng-template uioHeaderNavActions><a uioButton href="/signup">Get started</a></ng-template>
 * </header>
 * ```
 */
@Component({
  selector: "[uioHeaderNav]",
  standalone: true,
  imports: [
    BlockInjector,
    BlockItemView,
    NgTemplateOutlet,
    UioAccordion,
    UioBlockLinkButton,
    UioIcon,
    UioNavigationMenu,
    UioNavigationMenuItem,
    UioNavigationMenuLink,
    UioSheet,
    UioSheetFooter,
    UioSheetTitle,
    UioSheetTrigger,
  ],
  template: `
    <ng-template #brandSlot>
      @if (brand()) {
        <div class="block-header-nav__brand"><ng-content select="[uioHeaderNavBrand]" /></div>
      }
    </ng-template>
    <ng-template #barActions>
      @if (actions(); as slot) {
        <div [class]="actionsClass()"><ng-container [ngTemplateOutlet]="slot.template" /></div>
      }
    </ng-template>

    <div [class]="innerClass()">
      @if (hasItems()) {
        <div class="block-header-nav__bar">
          <ng-container [ngTemplateOutlet]="brandSlot" />
          <div class="block-header-nav__menu">
            <nav uioNavigationMenu [attr.aria-label]="navLabel()">
              @for (entry of barEntries(); track entry.key) {
                <!--
                  A group is a trigger and its panel; a link alone is an item
                  holding only the link. The links are written here, inside
                  the item, because the library's link finds its item and menu
                  by injection, from where it is declared.
                -->
                <div
                  uioNavigationMenuItem
                  [value]="entry.value"
                  [label]="entry.label"
                  [columns]="entry.columns"
                >
                  @for (link of entry.links; track $index) {
                    @if (menuLinkTemplate(); as template) {
                      <ng-container
                        uioBlockInjector
                        #at="uioBlockInjector"
                        [ngTemplateOutlet]="template"
                        [ngTemplateOutletContext]="{ $implicit: link }"
                        [ngTemplateOutletInjector]="menuLinkInjector(entry.key, $index, at.injector)"
                      />
                    } @else {
                      <a
                        uioNavigationMenuLink
                        [attr.href]="link.href"
                        [icon]="link.icon"
                        [description]="link.description"
                        [current]="!!link.current"
                        data-block-link
                        (click)="runOnClick(link, $event)"
                        >{{ link.label }}</a
                      >
                    }
                  }
                </div>
              }
            </nav>
          </div>
          <ng-container [ngTemplateOutlet]="barActions" />
          <span #toggle class="block-header-nav__toggle">
            <button
              uioSheetTrigger
              [sheet]="sheet"
              class="btn btn--ghost btn--md btn--icon-only"
              [attr.aria-label]="menuLabel()"
            >
              <span uioIcon [name]="menuGlyph" [size]="20"></span>
            </button>
          </span>
        </div>
        <uio-sheet
          #sheet="uioSheet"
          side="end"
          size="sm"
          panelClass="block-header-nav__sheet"
          [open]="isOpen()"
          (openChange)="setOpen($event)"
        >
          @if (isOpen()) {
            <h2 uioSheetTitle>{{ sheetTitle() }}</h2>
            <nav
              class="block-header-nav__sheet-nav"
              [attr.aria-label]="navLabel()"
              (click)="closeOnLink($event)"
            >
              @for (run of sheetRuns(); track $index) {
                @if (run.groups; as groups) {
                  @for (group of groups; track group.key) {
                    <ng-template [uioBlockItemView]="group.key">
                      <ng-container
                        [ngTemplateOutlet]="sheetLinks"
                        [ngTemplateOutletContext]="{ $implicit: group.links }"
                      />
                    </ng-template>
                  }
                  <div uioAccordion [items]="accordionItems(groups)"></div>
                } @else {
                  <ng-container
                    [ngTemplateOutlet]="sheetLinks"
                    [ngTemplateOutletContext]="{ $implicit: run.links }"
                  />
                }
              }
            </nav>
            @if (actions(); as slot) {
              <div
                uioSheetFooter
                class="block-header-nav__sheet-actions"
                (click)="closeOnLink($event)"
              >
                <ng-container [ngTemplateOutlet]="slot.template" />
              </div>
            }
          }
        </uio-sheet>
      } @else {
        <div class="block-header-nav__bar">
          <ng-container [ngTemplateOutlet]="brandSlot" />
          <ng-container [ngTemplateOutlet]="barActions" />
        </div>
      }
    </div>

    <!-- The sheet's links, one full-width row each. -->
    <ng-template #sheetLinks let-links>
      <ul class="block-header-nav__sheet-links">
        @for (entry of links; track $index) {
          <li>
            <ng-container
              [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
              [ngTemplateOutletContext]="{ $implicit: entry.link }"
              [ngTemplateOutletInjector]="entry.injector"
            />
          </li>
        }
      </ul>
    </ng-template>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
})
export class UioHeaderNav extends BlockSection {
  /** The links and groups, in the bar where it has room and in a sheet where it hasn't. */
  readonly items = input<readonly HeaderNavItem[]>([]);
  /** Stick to the top of the page as it scrolls. Defaults to false. */
  readonly sticky = input(false);
  /** Fold the links behind a menu button below this breakpoint of the bar's width. Defaults to `md`. */
  readonly collapseBelow = input<BlockHeaderNavCollapse>("md");
  /**
   * Whether the sheet is open. Two-way: unbound, the block keeps it itself,
   * starting from `defaultOpen`; `[(open)]` keeps it in yours. Each change
   * emits `openChange`, including when a link in the sheet is followed.
   */
  readonly open = model<boolean | undefined>(undefined);
  /** Whether the sheet is open at first while `open` is unset. Defaults to false. */
  readonly defaultOpen = input(false);
  /** The nav's accessible name, in the bar and in the sheet. Defaults to "Main". */
  readonly navLabel = input("Main");
  /** The menu button's accessible name. Defaults to "Open navigation". */
  readonly menuLabel = input("Open navigation");
  /** The sheet's title. Defaults to "Menu". */
  readonly sheetTitle = input("Menu");
  /** A HeaderNav has no padding of its own: the bar sets its height. */
  override readonly padding = input<BlockPadding>("none");

  protected readonly brand = contentChild(UioHeaderNavBrand);
  protected readonly actions = contentChild(UioHeaderNavActions);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly menuLinkOverride = contentChild(UioHeaderNavLink);
  protected readonly menuLinkTemplate = computed(() => this.menuLinkOverride()?.template ?? null);
  private readonly views = viewChildren(BlockItemView);
  private readonly toggle = viewChild<ElementRef<HTMLElement>>("toggle");

  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly menuGlyph = glyph("menu");

  protected readonly hasItems = computed(() => this.items().length > 0);
  protected readonly isOpen = computed(() => this.open() ?? this.defaultOpen());
  protected readonly actionsClass = computed(() =>
    cx("block-header-nav__actions", this.hasItems() && "block-header-nav__actions--fold"),
  );

  /**
   * The bar's entries, valued `item-<index>`: a group has a label (its
   * trigger) and its panel's links; a link alone has no label and is the
   * item's one link.
   */
  protected readonly barEntries = computed(() =>
    this.items().map((item, index) =>
      isGroup(item)
        ? {
            key: groupKey(item, index),
            value: `item-${index}`,
            label: item.label as string | undefined,
            columns: item.columns ?? 1,
            links: item.links,
          }
        : {
            key: linkKey(item, index),
            value: `item-${index}`,
            label: undefined,
            columns: 1 as const,
            links: [item],
          },
    ),
  );

  /**
   * The items in order, as runs: consecutive links as one list, and
   * consecutive groups as one accordion, so the sheet reads in the bar's order.
   * Each link is kept by its place, as the sheet tracks it: in its group, or
   * in its run.
   */
  protected readonly sheetRuns = blockLinkList<SheetRun[]>(this.injector, (entry) => {
    const runs: SheetRun[] = [];
    const button = {
      intent: "ghost",
      size: "lg",
      className: "block-header-nav__sheet-link",
    } as const;
    this.items().forEach((item, index) => {
      const last = runs[runs.length - 1];
      if (isGroup(item)) {
        const key = groupKey(item, index);
        const links = item.links.map((link, at) => entry(["group", key, at], link, button));
        const group = { key, label: item.label, links };
        if (last?.groups) last.groups.push(group);
        else runs.push({ groups: [group] });
      } else {
        const run = last?.links ? runs.length - 1 : runs.length;
        const at = last?.links?.length ?? 0;
        const link = entry(["run", run, at], item, button);
        if (last?.links) last.links.push(link);
        else runs.push({ links: [link] });
      }
    });
    return runs;
  });

  private readonly templates = computed(() => itemViews(this.views));

  /** A run of groups as the Accordion's items, each holding its links' template. */
  protected accordionItems(groups: readonly SheetGroup[]): AccordionItem[] {
    const templates = this.templates();
    return groups.map((group) => ({
      value: group.key,
      title: group.label,
      content: templates.get(group.key),
    }));
  }

  /** Each bar link's injector, by the `uioBlockInjector` it sits under: one per link. */
  private readonly menuLinkInjectors = new WeakMap<Injector, MenuLinkInjector>();

  /**
   * The injector a caller's `uioHeaderNavMenuLink` reads its link from, under
   * the NavigationMenuItem it sits in. One per link's place in its item, as
   * the bar tracks it, so the outlet keeps its view (element and focus) while
   * equal links arrive in new objects: it provides the link as it is now. What
   * the link reads once (`current`, `icon` and `description`) makes a new one
   * when it changes. It goes with the `uioBlockInjector` it is kept by.
   */
  protected menuLinkInjector(key: string, at: number, parent: Injector): Injector {
    const linkAt = () => this.barEntries().find((entry) => entry.key === key)?.links[at];
    const link = linkAt()!;
    const variant = [!!link.current, link.icon, link.description];
    let kept = this.menuLinkInjectors.get(parent);
    if (!kept || !kept.variant.every((value, i) => Object.is(value, variant[i]))) {
      const made: MenuLinkInjector = { injector: parent, variant, last: link };
      const current = () => (made.last = linkAt() ?? made.last);
      made.injector = Injector.create({
        providers: [{ provide: HEADER_NAV_LINK, useValue: current }],
        parent,
      });
      this.menuLinkInjectors.set(parent, (kept = made));
    }
    return kept.injector;
  }

  protected runOnClick(link: HeaderNavLink, event: MouseEvent): void {
    link.onClick?.(event);
  }

  constructor() {
    super();
    // An open sheet whose button has gone, because the bar grew past the
    // breakpoint, is closed: the links are back in the bar.
    effect((onCleanup) => {
      const toggle = this.toggle()?.nativeElement;
      if (!this.isOpen() || !toggle || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => {
        if (toggle.getClientRects().length === 0) this.setOpen(false);
      });
      observer.observe(this.host);
      onCleanup(() => observer.disconnect());
    });
  }

  /** The sheet's state, from its button, its dismissals or the block. */
  protected setOpen(next: boolean): void {
    if (next === this.isOpen()) return;
    this.open.set(next);
  }

  /**
   * Following a link in the sheet closes it, after the link's own handlers:
   * one of the items, or an action that is a link. A button, such as an
   * accordion trigger, leaves it open.
   */
  protected closeOnLink(event: Event): void {
    if ((event.target as Element | null)?.closest?.("[data-block-link], a[href]")) {
      this.setOpen(false);
    }
  }

  protected override blockClass(): string {
    return blockHeaderNavStyles({ collapseBelow: this.collapseBelow(), sticky: this.sticky() });
  }
}
