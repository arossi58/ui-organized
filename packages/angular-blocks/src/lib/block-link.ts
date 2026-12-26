import {
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  Renderer2,
  TemplateRef,
  booleanAttribute,
  inject,
  input,
  type Signal,
  type StaticProvider,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioButton, UioIcon, UioSpinner, type ButtonIntent } from "@ui-organized/angular";
import { keyedInjectors, type BlockItemKey } from "./block-injectors";
import type { BlockLink, BlockLinkContext } from "./types";

type ButtonSize = ReturnType<UioButton["size"]>;
type ButtonIcon = ReturnType<UioButton["icon"]>;

/** One link a block renders, and how its Button looks. */
interface BlockLinkState {
  link: BlockLink;
  intent: ButtonIntent;
  size: ButtonSize;
  /** The block's own classes on the Button, beside its recipe's, such as HeaderNav's `block-header-nav__sheet-link`. */
  className?: string;
  /**
   * What the Button holds in place of the label: LogoCloud's logo. A function,
   * read as the Button renders, because the block's template is a view query
   * that resolves after the links are built.
   */
  content?: () => BlockLinkContent | undefined;
  /**
   * An icon the Button draws in place of the label, as Team's profile links
   * do. The link is then named by `ariaLabel`.
   */
  icon?: ButtonIcon;
  /**
   * The link's accessible name, where the Button holds no text of its own: an
   * icon, or Team's wall avatar.
   */
  ariaLabel?: string;
  /**
   * Whether the block is busy with what the link does, as Cart is while
   * checking out: the Button is `loading`, as it is when its own `loading`
   * input says so. A function, read as the Button renders.
   */
  loading?: () => boolean;
}

/** A template and the context to render it with. */
export interface BlockLinkContent {
  template: TemplateRef<unknown>;
  context: object;
}

/** Provided per link by the block, for the `uioBlockLinkButton` it renders the link with. */
const BLOCK_LINK = new InjectionToken<BlockLinkState>("ui-organized block link");

/**
 * Renders a block's links your way, such as router links: an `ng-template`
 * inside the block, given each link as `let-link`. It replaces the block's
 * `<a href>` for every Button link the block renders (Footer's, FeatureGrid's
 * item actions, Pricing's and ComparisonTable's plan buttons, LogoCloud's
 * linked logos and HeaderNav's sheet), so `routerLink` stays in your template.
 * HeaderNav's bar is a NavigationMenu, whose links take
 * `ng-template[uioHeaderNavLink]` instead.
 *
 * Put `uioBlockLinkButton` on the element it renders. That makes it the
 * block's Button, with the classes, `aria-current="page"` for a `current` link
 * and `data-block-link` it would have had, and it holds what the block's would
 * (the link's label, or LogoCloud's logo) unless you give it your own. A
 * link's `onClick` runs before the element's own click handlers.
 *
 * ```html
 * <footer uioFooter [links]="links">
 *   <ng-template uioBlockLink let-link>
 *     <a uioBlockLinkButton [routerLink]="link.href"></a>
 *   </ng-template>
 * </footer>
 * ```
 */
@Directive({ selector: "ng-template[uioBlockLink]", standalone: true })
export class UioBlockLink {
  readonly template = inject<TemplateRef<BlockLinkContext>>(TemplateRef);

  static ngTemplateContextGuard(_dir: UioBlockLink, context: unknown): context is BlockLinkContext {
    return true;
  }
}

/**
 * The library's Button, as a block renders a link with it: `link-neutral`, or
 * the intent and size the block asks for, `aria-current="page"` for a
 * `current` link, and `data-block-link`, which marks it for blocks that react
 * to a link being followed. The block renders its own links with it, and an
 * `ng-template[uioBlockLink]` puts it on the element it renders instead.
 *
 * ```html
 * <a uioBlockLinkButton [routerLink]="link.href"></a>
 * ```
 *
 * It extends `UioButton`, so don't add `uioButton` beside it. It renders the
 * label (or the block's own content, such as a logo, or the icon of a link the
 * block draws as an icon alone), behind the Button's spinner while it is
 * `loading`: by its own input, or because the block is busy with what the
 * link does.
 */
@Component({
  selector: "a[uioBlockLinkButton], button[uioBlockLinkButton]",
  standalone: true,
  imports: [NgTemplateOutlet, UioIcon, UioSpinner],
  template: `@if (loading()) {
      <span uioSpinner [size]="size()" decorative></span>
    } @else if (icon(); as name) {
      <span uioIcon [name]="name" [size]="iconSize()"></span>
    }
    <ng-content>
      @if (content(); as own) {
        <ng-container [ngTemplateOutlet]="own.template" [ngTemplateOutletContext]="own.context" />
      } @else if (icon() == null) {
        {{ blockLink.link.label }}
      }
    </ng-content>`,
  host: {
    "[attr.aria-current]": "blockLink.link.current ? 'page' : null",
    "data-block-link": "",
  },
})
export class UioBlockLinkButton extends UioButton {
  protected readonly blockLink = injectBlockLink();
  /** The block's: `link-neutral` unless it asks for another, such as FeatureGrid's `link`. */
  override readonly intent = input<ButtonIntent>(this.blockLink.intent);
  /** The block's: `md` unless it asks for another, such as Footer's `sm`. */
  override readonly size = input<ButtonSize>(this.blockLink.size);
  /**
   * The block's: an icon drawn in place of the label, for a link named by the
   * block. None by default, as the Button's own is: its declared type leaves
   * `undefined` out, hence the cast.
   */
  override readonly icon = input<ButtonIcon>(this.blockLink.icon as ButtonIcon);
  /** The Button's `loading` input, as the caller binds it. */
  readonly ownLoading = input(false, {
    alias: "loading",
    transform: booleanAttribute,
  });
  /**
   * Whether the Button is loading: by its own input, or because the block is
   * busy. A proxy over the input, read in its place, so everything the Button
   * does while loading (the busy attributes, the `href` it takes off, the
   * click it swallows) follows the block's as well.
   */
  override readonly loading = new Proxy(this.ownLoading, {
    apply: (own) => own() || (this.blockLink.loading?.() ?? false),
  });

  /** The block's own content for the Button, when it has some. */
  protected content(): BlockLinkContent | undefined {
    return this.blockLink.content?.();
  }

  constructor() {
    super();
    const { className, ariaLabel } = this.blockLink;
    const renderer = inject(Renderer2);
    const element = inject(ElementRef).nativeElement;
    for (const name of className?.split(/\s+/) ?? []) if (name) renderer.addClass(element, name);
    if (ariaLabel != null) renderer.setAttribute(element, "aria-label", ariaLabel);
  }

  /** Button's own (a busy link swallows the click), then the link's `onClick`. */
  protected override onClick(event: Event): void {
    super.onClick(event);
    if (!this.loading()) this.blockLink.link.onClick?.(event as MouseEvent);
  }
}

function injectBlockLink(): BlockLinkState {
  const state = inject(BLOCK_LINK, { optional: true });
  if (!state) {
    throw new Error(
      "uioBlockLinkButton renders a block's link: put it inside an ng-template[uioBlockLink] in a block.",
    );
  }
  return state;
}

/** A link, with the injector its `uioBlockLinkButton` reads it from. */
export interface BlockLinkEntry {
  link: BlockLink;
  injector: Injector;
}

/** How a block draws a link with its Button: everything but the link. */
export type BlockLinkButtonOptions = Omit<Partial<BlockLinkState>, "link">;

/** The entry for one link a block renders, kept by `key`: see `blockLinkList`. */
export type BlockLinkKeeper = (
  key: BlockItemKey,
  link: BlockLink,
  button?: BlockLinkButtonOptions,
) => BlockLinkEntry;

/**
 * A block's links, built in a `computed` that `build` makes, each with an
 * injector kept by its key from one build to the next (see `keyedInjectors`).
 * The `ngTemplateOutlet` that renders a link keeps its view while its key
 * does, so the element stays, focus and all, while its label and `href`
 * change, as they do in the other three libraries. Key each link as the
 * block's `@for` tracks it.
 *
 * What the Button reads once (the intent, the size, the classes, the icon and
 * the accessible name) makes a new element when it changes. The content and
 * the loading state are read as the Button renders, from the newest build.
 *
 * ```ts
 * protected readonly entries = blockLinkList(this.injector, (link) =>
 *   this.items().map((item) => ({ item, action: link(item.id, item.action) })),
 * );
 * ```
 */
export function blockLinkList<R>(
  parent: Injector,
  build: (link: BlockLinkKeeper) => R,
): Signal<R> {
  return keyedInjectors(parent, (keep) =>
    build((key, link, button = {}) => ({
      link,
      injector: keep(key, { link, button }, provideLink, [
        button.intent,
        button.size,
        button.className,
        button.icon,
        button.ariaLabel,
      ]),
    })),
  );
}

/**
 * One link a block keeps drawing while it changes, such as AuthForm's footer,
 * whose own click swaps "Sign up" for "Sign in": `blockLinkList` with one
 * link. Call it once, in a field initialiser. It gives the entry to render, or
 * `undefined` while there is no link.
 */
export function blockLinkSlot(
  link: () => BlockLink | undefined,
  parent: Injector,
  button: BlockLinkButtonOptions = {},
): Signal<BlockLinkEntry | undefined> {
  return blockLinkList(parent, (entry) => {
    const now = link();
    return now ? entry("link", now, button) : undefined;
  });
}

interface LinkValue {
  link: BlockLink;
  button: BlockLinkButtonOptions;
}

const provideLink = (current: () => LinkValue, first: LinkValue): StaticProvider[] => [
  { provide: BLOCK_LINK, useValue: linkState(current, first.button) },
];

/**
 * What a link's `uioBlockLinkButton` reads: the link as it is now, and how the
 * block draws it. The Button reads its intent, size, classes, icon and name
 * once, so those are the first build's; its content and loading state are
 * read as it renders.
 */
function linkState(current: () => LinkValue, first: BlockLinkButtonOptions): BlockLinkState {
  const { intent = "link-neutral", size = "md", className, icon, ariaLabel } = first;
  return {
    get link() {
      return current().link;
    },
    intent,
    size,
    className,
    icon,
    ariaLabel,
    content: () => current().button.content?.(),
    loading: () => current().button.loading?.() ?? false,
  };
}
