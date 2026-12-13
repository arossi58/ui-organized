import {
  Component,
  Directive,
  InjectionToken,
  Injector,
  TemplateRef,
  inject,
  input,
} from "@angular/core";
import { UioButton, type ButtonIntent } from "@ui-organized/angular";
import type { BlockLink, BlockLinkContext } from "./types";

type ButtonSize = ReturnType<UioButton["size"]>;

/** One link a block renders, and how its Button looks. */
interface BlockLinkState {
  link: BlockLink;
  intent: ButtonIntent;
  size: ButtonSize;
}

/** Provided per link by the block, for the `uioBlockLinkButton` it renders the link with. */
const BLOCK_LINK = new InjectionToken<BlockLinkState>("ui-organized block link");

/**
 * Renders a block's links your way, such as router links: an `ng-template`
 * inside the block, given each link as `let-link`. It replaces the block's
 * `<a href>` for every link the block renders (Footer's, and FeatureGrid's
 * item actions), so `routerLink` stays in your template.
 *
 * Put `uioBlockLinkButton` on the element it renders. That makes it the
 * block's Button, with the classes, `aria-current="page"` for a `current` link
 * and `data-block-link` it would have had, and its text is the link's label
 * unless you give it your own. A link's `onClick` runs before the element's
 * own click handlers.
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
 * label and nothing else: no icon, and no spinner for `loading`, which only
 * marks it busy.
 */
@Component({
  selector: "a[uioBlockLinkButton], button[uioBlockLinkButton]",
  standalone: true,
  template: `<ng-content>{{ blockLink.link.label }}</ng-content>`,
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

/**
 * Each link with its own injector, for the `ngTemplateOutlet` that renders it.
 * Built in a `computed`, so the outlet keeps its view while the links do.
 */
export function blockLinkEntries(
  links: readonly BlockLink[] | undefined,
  parent: Injector,
  button: { intent?: ButtonIntent; size?: ButtonSize } = {},
): BlockLinkEntry[] {
  const { intent = "link-neutral", size = "md" } = button;
  return (links ?? []).map((link) => ({
    link,
    injector: Injector.create({
      providers: [{ provide: BLOCK_LINK, useValue: { link, intent, size } }],
      parent,
    }),
  }));
}
