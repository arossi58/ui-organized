/**
 * FeatureTabs: its class recipe, and how it names and picks the selected item.
 *
 * Every adapter keys its Tabs or Accordion by the item's position rather than
 * by its value. A value is the item's `id`, or its label, and a label such as
 * "Live totals" holds a space: written into the trigger's and panel's ids, it
 * would split an `aria-labelledby` into two references that name nothing. So
 * `value` is what the block takes and reports, and the position is what the
 * component underneath sees.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockFeatureTabsVariant } from "./showcase.js";

/**
 * A FeatureTabs block's root, on top of the section classes: tabs over a panel
 * or an accordion beside the media, which side the media takes, and whether
 * the heading centres.
 */
export const blockFeatureTabsStyles = cva("block-feature-tabs", {
  variants: {
    variant: {
      tabs: "block-feature-tabs--tabs",
      accordion: "block-feature-tabs--accordion",
    } satisfies Record<BlockFeatureTabsVariant, string>,
    mediaPosition: {
      start: "block-feature-tabs--media-start",
      end: "block-feature-tabs--media-end",
    },
    align: {
      start: "block-feature-tabs--align-start",
      center: "block-feature-tabs--align-center",
    },
  },
  defaultVariants: { variant: "tabs", mediaPosition: "end", align: "start" },
});

export type BlockFeatureTabsVariants = VariantProps<typeof blockFeatureTabsStyles>;

/**
 * The value an item goes by: its `id`, or its label when the label is text,
 * or else its position, as a string. An adapter whose labels can be markup
 * (React's) reaches the last case; one whose labels are strings never does.
 */
export function featureTabsValue(item: { id?: string; label?: unknown }, index: number): string {
  if (item.id != null) return item.id;
  return typeof item.label === "string" ? item.label : String(index);
}

/**
 * The position of the selected item among `values`: the one `value` names, or
 * the first when it names none (or is unset), so something is always
 * selected. `-1` only for an empty list.
 */
export function featureTabsIndex(
  values: readonly string[],
  value: string | null | undefined,
): number {
  if (values.length === 0) return -1;
  const at = value == null ? -1 : values.indexOf(value);
  return at === -1 ? 0 : at;
}
