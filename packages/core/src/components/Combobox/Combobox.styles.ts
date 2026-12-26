import { cva, type VariantProps } from "class-variance-authority";

/**
 * Reuses the shared field chrome (`.field`, `.field--{size}`) so the label,
 * description and control padding match Input/Select. The size class drives the
 * input padding via the shared `.field--{size} .field__control` rules.
 */
export const comboboxFieldStyles = cva("field", {
  variants: {
    size: {
      sm: "field--sm",
      md: "field--md",
      lg: "field--lg",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export type ComboboxVariants = VariantProps<typeof comboboxFieldStyles>;

/**
 * The text a Combobox's box should hold once focus leaves it, or `null` when
 * it already does: the chosen option's label, or nothing when none is chosen.
 * In multiple mode the box holds only the query, so it empties.
 *
 * A Combobox submits the text in its box, so text that isn't an option, left
 * there by typing and then leaving, would be sent as if it were one (#325).
 * zag puts the label back when the list is open; this covers leaving with it
 * closed, after Escape say. Resolved against every option rather than the ones
 * the query left, which may not include the chosen one.
 *
 * `chosenLabel` is the label the library already holds for the chosen value,
 * used when `options` no longer has it: an app that fetches options per query
 * passes only the latest results, and zag keeps the chosen item (its
 * `valueAsString`) across them. Without either, the box empties.
 */
export function comboboxTextOnLeave({
  text,
  values,
  options,
  multiple = false,
  chosenLabel,
}: {
  text: string;
  values: readonly string[];
  options: readonly { value: string; label: string }[];
  multiple?: boolean;
  chosenLabel?: string;
}): string | null {
  const chosen = values[0];
  const wanted =
    multiple || chosen == null
      ? ""
      : (options.find((o) => o.value === chosen)?.label ?? chosenLabel ?? "");
  return text === wanted ? null : wanted;
}
