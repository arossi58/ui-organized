import { Directive, Injector, TemplateRef, inject, input, type Signal } from "@angular/core";

/**
 * Marks an `ng-template` a block declares once per item inside an `@for`, so
 * it can hand a library component one `TemplateRef` per item. Marquee's
 * items, Carousel's slides and Accordion's panels take a template but pass it
 * no context; a view created from this one keeps the `@for` iteration it was
 * declared in, and with it the item. It is the pattern angular-table's filter
 * sheet uses for its accordion. Internal: not exported.
 *
 * ```html
 * @for (logo of logos(); track logo.key) {
 *   <ng-template [uioBlockItemView]="logo.key">…</ng-template>
 * }
 * ```
 *
 * The block reads them with `viewChildren(BlockItemView)` and `itemViews`.
 */
@Directive({ selector: "ng-template[uioBlockItemView]", standalone: true })
export class BlockItemView {
  /**
   * The item's key, unique among the block's templates. Not `required`: an
   * `@for` refreshes its views after the block's own bindings have read the
   * query, so a new template's key is unset for that first read.
   */
  readonly key = input<string | undefined>(undefined, { alias: "uioBlockItemView" });
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Each item template by its key, for a block's `computed` to look up. A
 * template whose key isn't set yet is left out; the key is a signal, so the
 * `computed` runs again once it is.
 */
export function itemViews(
  views: Signal<readonly BlockItemView[]>,
): Map<string, TemplateRef<unknown>> {
  const map = new Map<string, TemplateRef<unknown>>();
  for (const view of views()) {
    const key = view.key();
    if (key !== undefined) map.set(key, view.template);
  }
  return map;
}

/**
 * Exposes the injector of the element it sits on, so a template rendered
 * there through an `ngTemplateOutlet` with an injector of the block's making
 * can still reach the library component around it. HeaderNav's
 * `uioHeaderNavMenuLink`, written in a caller's template, needs the
 * NavigationMenu and NavigationMenuItem it sits in, which a caller's template
 * can't see: its own element injectors are the caller's. Internal.
 */
@Directive({ selector: "[uioBlockInjector]", standalone: true, exportAs: "uioBlockInjector" })
export class BlockInjector {
  readonly injector = inject(Injector);
}
