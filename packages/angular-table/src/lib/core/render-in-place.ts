import {
  ApplicationRef,
  DestroyRef,
  EnvironmentInjector,
  InjectionToken,
  Injector,
  ViewContainerRef,
  createComponent,
  inject,
  type EmbeddedViewRef,
  type TemplateRef,
  type Type,
} from "@angular/core";

/**
 * How a toolbar part renders exactly the elements it is in React, Vue and
 * Svelte, and no element of its own.
 *
 * ── The problem ─────────────────────────────────────────────────────────────
 *
 * `TableSortMenu` in React is a button and a portalled menu: a fragment. An
 * Angular component always has a host element, and an element can host only one
 * component, so neither shape fits. `<uio-table-sort-menu>` puts a node in the
 * toolbar that the other three libraries do not render, which the parity gate
 * reports on every case. `<button uioTableSortMenu>` cannot work at all, because
 * that button is already `uioButton`'s host.
 *
 * ── What this does instead ──────────────────────────────────────────────────
 *
 * The part is a directive on an `<ng-container>`, which renders nothing:
 *
 *   <ng-container uioTableSortMenu label="Order" />
 *
 * Its markup is an `<ng-template>` in a companion component, which is created
 * on its own and never attached to the document. The template is stamped into
 * the container's place, so its elements land where the `<ng-container>` was,
 * siblings of whatever the caller wrote around it. The same mechanism as the
 * CDK's `TemplatePortal`: bindings still evaluate against the component that
 * declares the template, and injection resolves through the part's own place in
 * the tree, so the view finds the table from wherever the part is written.
 *
 * The view reads its part's inputs through `TABLE_PART`. Its host view is
 * attached to the application so its effects and queries run, and both views are
 * destroyed with the part.
 */

/** The part a view was created for: how its view reads the part's inputs. */
export const TABLE_PART = new InjectionToken<object>("UioTablePart");

/** A component that only declares the template a part stamps in place. */
export interface InPlaceView {
  readonly template: TemplateRef<unknown>;
}

/**
 * The elements a part has put in the document. A part has no host element to
 * query under, so a view that needs its own DOM (the column settings drawer
 * does) finds it here.
 */
export class InPlaceNodes {
  view: EmbeddedViewRef<unknown> | null = null;

  /** The part's top-level elements, in document order, including any inside `@if`. */
  elements(): HTMLElement[] {
    return (this.view?.rootNodes ?? []).filter(
      (node): node is HTMLElement => (node as Node).nodeType === 1,
    );
  }
}

/**
 * Stamp `view`'s template where the calling directive sits. Call it from the
 * directive's constructor: it injects.
 */
export function renderInPlace(part: object, view: Type<InPlaceView>): InPlaceNodes {
  const nodes = new InPlaceNodes();
  const injector = Injector.create({
    providers: [
      { provide: TABLE_PART, useValue: part },
      { provide: InPlaceNodes, useValue: nodes },
    ],
    parent: inject(Injector),
  });
  const holder = createComponent(view, {
    environmentInjector: inject(EnvironmentInjector),
    elementInjector: injector,
  });
  inject(ApplicationRef).attachView(holder.hostView);
  nodes.view = inject(ViewContainerRef).createEmbeddedView(holder.instance.template, undefined, {
    injector,
  });
  inject(DestroyRef).onDestroy(() => {
    nodes.view?.destroy();
    nodes.view = null;
    // Detaches it from the application as well.
    holder.destroy();
  });
  return nodes;
}
