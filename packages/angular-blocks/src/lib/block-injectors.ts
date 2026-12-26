import { Injector, computed, type Signal, type StaticProvider } from "@angular/core";

/**
 * What tells one item of a block's list from another, as React's `key` and
 * Svelte's keyed `#each` do: an id, a label, or the item's place. A list,
 * such as `[group.id, index]`, names an item in a nested list.
 */
export type BlockItemKey = string | number | readonly (string | number | null | undefined)[];

/**
 * The injector kept for `key`. Its providers are made once, from `provide`,
 * and read the item as it is now through `current`, so whatever renders
 * through the injector follows the item without being drawn again. `first` is
 * the item the injector is made for, for what a provider reads only once.
 *
 * `variant` is what those providers read once: an injector made for another
 * variant is replaced, element and all. Its entries are compared one by one,
 * by identity.
 */
export type KeepInjector = <T>(
  key: BlockItemKey,
  value: T,
  provide: (current: () => T, first: T) => StaticProvider[],
  variant?: readonly unknown[],
) => Injector;

interface Kept {
  injector: Injector;
  variant: readonly unknown[] | undefined;
  value: unknown;
}

const sameVariant = (a: readonly unknown[] | undefined, b: readonly unknown[] | undefined) =>
  a === b ||
  (a != null && b != null && a.length === b.length && a.every((value, i) => Object.is(value, b[i])));

/**
 * A block's list, built in a `computed`, with an injector kept per item from
 * one build to the next. An `ngTemplateOutlet` draws a new view for a new
 * injector, so a block that made one per item each time its list was built
 * (a refetch, or a parent handing over equal data in new objects) drew every
 * link anew: one that had focus lost it to the page. React and Svelte keep
 * the element of every item whose key survives, and so does this.
 *
 * `build` makes the list, calling `keep` for each injector it needs. Keys are
 * unique within one build; a key given twice gets a second injector of its
 * own. An injector whose key no build gave since is dropped. Call it once, in
 * a field initialiser: the injectors live as long as the block.
 */
export function keyedInjectors<R>(parent: Injector, build: (keep: KeepInjector) => R): Signal<R> {
  const kept = new Map<string, Kept>();
  const list: Signal<R> = computed(() => {
    const seen = new Set<string>();
    const result = build((key, value, provide, variant) => {
      const base = JSON.stringify(key);
      let id = base;
      for (let n = 2; seen.has(id); n++) id = `${base}#${n}`;
      seen.add(id);
      let entry = kept.get(id);
      if (!entry || !sameVariant(entry.variant, variant)) {
        const made: Kept = { injector: parent, variant, value };
        // Reading the list first subscribes whatever reads the item to the
        // list, and makes sure the item is the newest build's.
        const current = () => {
          list();
          return made.value as typeof value;
        };
        made.injector = Injector.create({ providers: provide(current, value), parent });
        kept.set(id, made);
        entry = made;
      }
      entry.value = value;
      return entry.injector;
    });
    for (const id of kept.keys()) if (!seen.has(id)) kept.delete(id);
    return result;
  });
  return list;
}
