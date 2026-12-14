import {
  computed,
  effect,
  signal,
  untracked,
  type Signal,
  type WritableSignal,
} from "@angular/core";
import {
  FILTER_ALL,
  filterCountLabel,
  filterTabId,
  filterTabValue,
  resolveFilterId,
  type FilterEntry,
} from "@ui-organized/blocks-core";

/** What a block's category filter reads, each as the block's own input. */
export interface BlockFilterOptions {
  /** What the filter lists: categories, departments. */
  entries: () => readonly (FilterEntry & { label: string })[];
  /** Whether the filter is drawn. A filter that isn't narrows nothing. */
  shown: () => boolean;
  /** The caller's chosen id: `undefined` while the block keeps it itself. */
  value: () => string | null | undefined;
  /** The id chosen at first while `value` is unset. */
  defaultValue: () => string | null;
  /** The first tab's or option's text, which shows everything. */
  allLabel: () => string | undefined;
  /** Says the choice changed: the block's output. */
  change: (id: string | null) => void;
}

/** One tab or option of a filter: `FILTER_ALL`, or an entry's position. */
export interface BlockFilterOption {
  value: string;
  label: string;
}

/** A block's category filter: what is chosen, and the tabs or options that stand for it. */
export interface BlockFilter {
  /** The chosen id, or `null` for everything. */
  readonly chosen: Signal<string | null>;
  /** The tab or option that stands for `chosen`. */
  readonly selected: Signal<string>;
  /** "All", then one for each entry. */
  readonly options: Signal<BlockFilterOption[]>;
  /** A tab or option was picked: its value, as Tabs or Select reports it. */
  choose(value: string | number): void;
}

/**
 * The category filter CollectionHeader, Portfolio and Careers share, over
 * blocks-core's `filter.ts`. The choice is the caller's while it binds one
 * (`[category]`, or `[(category)]`), and the block's own otherwise, starting
 * from the default. A pick of what is already chosen says nothing. Internal:
 * not exported.
 */
export function blockFilter(options: BlockFilterOptions): BlockFilter {
  const own = signal<string | null | undefined>(undefined);
  const chosen = computed(() => {
    if (!options.shown()) return null;
    const value = options.value();
    const kept = own();
    return resolveFilterId(
      options.entries(),
      value !== undefined ? value : kept !== undefined ? kept : options.defaultValue(),
    );
  });
  return {
    chosen,
    selected: computed(() => filterTabValue(options.entries(), chosen())),
    options: computed(() => [
      { value: FILTER_ALL, label: options.allLabel() ?? "" },
      ...options.entries().map((entry, index) => ({ value: String(index), label: entry.label })),
    ]),
    choose(value) {
      const next = filterTabId(options.entries(), value);
      if (next === chosen()) return;
      if (options.value() === undefined) own.set(next);
      options.change(next);
    },
  };
}

/**
 * Keeps a Tabs or a Select on the value the block holds. Both keep their own
 * `value` once picked from, so a caller that binds `category` and doesn't
 * answer a change would otherwise see the control move while the list stays:
 * after each change, a control that has drifted is written back. Call it in
 * the block's constructor. Internal.
 */
export function holdFilterValue<T extends string | number | undefined>(
  control: Signal<{ readonly value: WritableSignal<T> } | undefined>,
  selected: Signal<string>,
): void {
  effect(() => {
    const held = control()?.value;
    const want = selected();
    if (!held) return;
    const shown = held();
    if (shown !== undefined && String(shown) !== want) untracked(() => held.set(want as T));
  });
}

/**
 * What a filter's live region says: nothing until the choice has changed, so
 * a server render and the first client render agree, then how many entries
 * the change left, through `label` (`{count}` standing for the number). Call
 * it in the block's constructor. Internal.
 */
export function filterAnnouncement(
  chosen: Signal<string | null>,
  label: Signal<string>,
  count: Signal<number>,
): Signal<string> {
  const announcement = signal("");
  let last: string | null | undefined;
  effect(() => {
    const next = chosen();
    const template = label();
    const left = count();
    untracked(() => {
      const previous = last;
      last = next;
      if (previous === undefined || previous === next) return;
      announcement.set(filterCountLabel(template, left));
    });
  });
  return announcement.asReadonly();
}
