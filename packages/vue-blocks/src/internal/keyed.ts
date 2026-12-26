import {
  computed,
  markRaw,
  type Component,
  type ComputedRef,
  type FunctionalComponent,
  type VNodeChild,
} from "vue";

/** One item's parts, as components, beside the item they draw. */
export interface KeyedPart<T, P extends string> {
  /** The item's key, unique in the list: a key given twice has `#2` after it the second time. */
  key: string;
  item: T;
  index: number;
  parts: Record<P, Component>;
}

/**
 * The components a block hands a library component for its items, such as an
 * Accordion's panels, Tabs' labels and panels, or a Carousel's slides, kept
 * per item by `key` from one render of the list to the next.
 *
 * Those take each part as a component and draw it with `<component :is>`, so
 * a part made anew each time the list was (a refetch, or a parent handing
 * over equal items in new objects) was a new component, and everything in it
 * was mounted again: a focused checkbox or link lost focus to the page. React
 * and Svelte keep the elements of every item whose key survives, and so does
 * this. Each part draws its item as the list has it now, so it updates in
 * place; a part whose key leaves the list is let go.
 *
 * `render` is called as a part renders, so whatever it reads (the block's
 * props, a slot) redraws the part when it changes.
 */
export function keyedParts<T, P extends string>(
  items: () => readonly T[],
  key: (item: T, index: number) => string,
  render: Record<P, (item: T, index: number) => VNodeChild>,
): ComputedRef<KeyedPart<T, P>[]> {
  const list = computed(() => {
    const byKey = new Map<string, { item: T; index: number }>();
    items().forEach((item, index) => {
      const base = key(item, index);
      let id = base;
      for (let n = 2; byKey.has(id); n++) id = `${base}#${n}`;
      byKey.set(id, { item, index });
    });
    return byKey;
  });
  const kept = new Map<string, Record<P, Component>>();
  return computed(() => {
    const byKey = list.value;
    for (const id of kept.keys()) if (!byKey.has(id)) kept.delete(id);
    return [...byKey].map(([id, { item, index }]) => {
      let parts = kept.get(id);
      if (!parts) {
        parts = {} as Record<P, Component>;
        for (const name of Object.keys(render) as P[]) {
          const draw = render[name];
          const Part: FunctionalComponent = () => {
            const now = list.value.get(id);
            return now ? draw(now.item, now.index) : null;
          };
          parts[name] = markRaw(Part);
        }
        kept.set(id, parts);
      }
      return { key: id, item, index, parts };
    });
  });
}
