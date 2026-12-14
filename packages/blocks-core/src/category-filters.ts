/**
 * CategoryFilters: the filter panel beside a list of products, as groups of
 * checkboxes, radios and ranges, with what is chosen shown as removable chips.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter,
 * so a tick, a range and a removed chip leave the same value in all four
 * frameworks. The markup each adapter renders is written out at the top of
 * `styles/category-filters.css`.
 *
 * Every function that changes a value returns a new one and leaves its
 * argument alone. A group with nothing chosen is absent from the value, never
 * an empty list, so "is anything chosen?" is "has the value any key?".
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockActiveFilterData,
  BlockCategoryFiltersVariant,
  BlockFilterGroupData,
  BlockFilterOptionData,
  BlockFilterRangeGroupData,
  BlockFiltersValueData,
} from "./commerce.js";
import { blockCountLabel } from "./shared.js";

/**
 * A CategoryFilters block's root: always in place, or in place where there is
 * room and behind a button where there isn't; and whether it lays out the
 * content it was given beside its panel.
 */
export const blockCategoryFiltersStyles = cva("block-category-filters", {
  variants: {
    variant: {
      inline: "block-category-filters--inline",
      responsive: "block-category-filters--responsive",
    } satisfies Record<BlockCategoryFiltersVariant, string>,
    content: {
      true: "block-category-filters--with-content",
      false: null,
    },
  },
  defaultVariants: { variant: "responsive", content: false },
});

export type BlockCategoryFiltersVariants = VariantProps<typeof blockCategoryFiltersStyles>;

/** The `value` an active filter carries when it stands for a range group. */
export const FILTER_RANGE = "range";

/** What sits between a range chip's two ends: an en dash with a space each side. */
export const FILTER_RANGE_SEPARATOR = " – ";

const isRange = (group: BlockFilterGroupData): group is BlockFilterRangeGroupData =>
  group.type === "range";

const isPair = (entry: unknown): entry is [number, number] =>
  Array.isArray(entry) &&
  entry.length === 2 &&
  typeof entry[0] === "number" &&
  typeof entry[1] === "number" &&
  Number.isFinite(entry[0]) &&
  Number.isFinite(entry[1]);

const without = (value: BlockFiltersValueData, id: string): BlockFiltersValueData => {
  const next = { ...value };
  delete next[id];
  return next;
};

/**
 * The values a `checkbox` or `radio` group has chosen: those of its options
 * that the value lists, in the options' order. A value the group doesn't
 * offer is dropped, and a `radio` group keeps the first only. A `range` group
 * has none.
 */
export function filterGroupValues(
  group: BlockFilterGroupData,
  value: BlockFiltersValueData | null | undefined,
): string[] {
  if (isRange(group)) return [];
  const entry = value?.[group.id];
  if (!Array.isArray(entry)) return [];
  const chosen = group.options
    .map((option) => option.value)
    .filter((option) => (entry as unknown[]).includes(option));
  return group.type === "radio" ? chosen.slice(0, 1) : chosen;
}

/**
 * A `range` group's two ends as the sliders show them: the value's, each held
 * between the group's `min` and `max` and put in order, or the whole range
 * when nothing is chosen.
 */
export function filterRange(
  group: BlockFilterRangeGroupData,
  value: BlockFiltersValueData | null | undefined,
): [number, number] {
  const lowest = Math.min(group.min, group.max);
  const highest = Math.max(group.min, group.max);
  const entry = value?.[group.id];
  if (!isPair(entry)) return [lowest, highest];
  const hold = (n: number) => Math.min(Math.max(n, lowest), highest);
  const a = hold(entry[0]);
  const b = hold(entry[1]);
  return a <= b ? [a, b] : [b, a];
}

/**
 * Tick or untick one option. In a `checkbox` group the option joins or leaves
 * the chosen ones, which stay in the options' order; in a `radio` group it
 * becomes the only one. `on` says which way; without it the option flips.
 * A group left with nothing chosen leaves the value. An option the group
 * doesn't offer, and any option of a `range` group, changes nothing.
 */
export function toggleFilterValue(
  value: BlockFiltersValueData,
  group: BlockFilterGroupData,
  option: string,
  on?: boolean,
): BlockFiltersValueData {
  if (isRange(group) || !group.options.some((entry) => entry.value === option)) return value;
  const chosen = filterGroupValues(group, value);
  const has = chosen.includes(option);
  const want = on ?? !has;
  if (want === has) return value;
  let next: string[];
  if (!want) next = chosen.filter((entry) => entry !== option);
  else if (group.type === "radio") next = [option];
  else {
    next = group.options
      .map((entry) => entry.value)
      .filter((entry) => entry === option || chosen.includes(entry));
  }
  return next.length > 0 ? { ...value, [group.id]: next } : without(value, group.id);
}

/**
 * Set a `range` group's two ends. They are held between the group's `min` and
 * `max` and put in order. The whole range is nothing chosen, so it leaves the
 * value.
 */
export function setFilterRange(
  value: BlockFiltersValueData,
  group: BlockFilterRangeGroupData,
  range: readonly [number, number],
): BlockFiltersValueData {
  const [low, high] = filterRange(group, { [group.id]: [range[0], range[1]] });
  const [lowest, highest] = filterRange(group, undefined);
  if (low === lowest && high === highest) {
    return group.id in value ? without(value, group.id) : value;
  }
  const current = value[group.id];
  if (isPair(current) && current[0] === low && current[1] === high) return value;
  return { ...value, [group.id]: [low, high] };
}

/**
 * Move one end of a `range` group, as one of its two sliders does. The end
 * stops at the other: the low one can't pass the high one, nor the high one
 * the low.
 */
export function setFilterRangeEnd(
  value: BlockFiltersValueData,
  group: BlockFilterRangeGroupData,
  end: "low" | "high",
  amount: number,
): BlockFiltersValueData {
  const [low, high] = filterRange(group, value);
  return setFilterRange(
    value,
    group,
    end === "low" ? [Math.min(amount, high), high] : [low, Math.max(amount, low)],
  );
}

/** Nothing chosen: the value "Clear all" leaves. */
export function clearFilters(): BlockFiltersValueData {
  return {};
}

/** A number in a `range` group's words: every `{value}` in its `valueLabel` replaced. */
export function filterValueLabel(template: string | undefined, amount: number): string {
  return (template ?? "{value}").split("{value}").join(String(amount));
}

/** An option's label as its control shows it: the label, then its count in brackets when it has one. */
export function filterOptionLabel(option: Pick<BlockFilterOptionData, "label" | "count">): string {
  return option.count == null ? option.label : `${option.label} (${option.count})`;
}

/**
 * What is chosen, as chips, in the groups' order and then the options': one
 * per ticked option, named by the option's label, and one per narrowed range,
 * named by its two ends ("£10 – £40"). A group the value names but the block
 * doesn't have, or an option its group doesn't offer, gives no chip.
 */
export function activeFilters(
  groups: readonly BlockFilterGroupData[],
  value: BlockFiltersValueData | null | undefined,
): BlockActiveFilterData[] {
  const active: BlockActiveFilterData[] = [];
  for (const group of groups) {
    if (isRange(group)) {
      if (!isPair(value?.[group.id])) continue;
      const [low, high] = filterRange(group, value);
      const [lowest, highest] = filterRange(group, undefined);
      if (low === lowest && high === highest) continue;
      active.push({
        group: group.id,
        value: FILTER_RANGE,
        label: `${filterValueLabel(group.valueLabel, low)}${FILTER_RANGE_SEPARATOR}${filterValueLabel(group.valueLabel, high)}`,
      });
      continue;
    }
    for (const chosen of filterGroupValues(group, value)) {
      const option = group.options.find((entry) => entry.value === chosen)!;
      active.push({ group: group.id, value: chosen, label: option.label });
    }
  }
  return active;
}

/** How many chips `activeFilters` gives: the number the trigger's Tag shows. */
export function activeFilterCount(
  groups: readonly BlockFilterGroupData[],
  value: BlockFiltersValueData | null | undefined,
): number {
  return activeFilters(groups, value).length;
}

/**
 * Take one chip away: its option unticked, or its range put back to the whole.
 * A chip for a group the block doesn't have changes nothing.
 */
export function removeActiveFilter(
  value: BlockFiltersValueData,
  groups: readonly BlockFilterGroupData[],
  active: Pick<BlockActiveFilterData, "group" | "value">,
): BlockFiltersValueData {
  const group = groups.find((entry) => entry.id === active.group);
  if (!group) return value;
  if (isRange(group)) return group.id in value ? without(value, group.id) : value;
  return toggleFilterValue(value, group, active.value, false);
}

/** A chip's key in the list: its group and its value. */
export function activeFilterKey(active: Pick<BlockActiveFilterData, "group" | "value">): string {
  return `${active.group}:${active.value}`;
}

/**
 * The chip that takes focus once the one at `removed` has gone, by its
 * position among the `remaining` ones: the chip that moved into its place, or
 * the last one when it was the last. -1 when none are left, and focus goes to
 * the panel's title instead.
 */
export function activeFilterFocusIndex(remaining: number, removed: number): number {
  if (remaining <= 0) return -1;
  return Math.min(Math.max(removed, 0), remaining - 1);
}

/** The trigger's count in words: every `{count}` in `template` replaced. */
export function activeFilterCountLabel(template: string, count: number): string {
  return blockCountLabel(template, count);
}

/** A chip's remove button's name: every `{label}` in `template` replaced. */
export function removeFilterLabel(template: string, label: string): string {
  return template.split("{label}").join(label);
}
