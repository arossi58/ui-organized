import { cva, type VariantProps } from "class-variance-authority";

/**
 * Composes the shared `.field` layout (label / control / description stack) so
 * the label and helper text match every other form control, and layers the
 * pin-specific cell row on top of it.
 */
export const pinInputStyles = cva("field pin-input", {
  variants: {
    size: {
      sm: "field--sm pin-input--sm",
      md: "field--md pin-input--md",
      lg: "field--lg pin-input--lg",
    },
    variant: {
      default: "pin-input--default",
      underline: "pin-input--underline",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "default",
  },
});

export type PinInputVariants = VariantProps<typeof pinInputStyles>;

/**
 * What Backspace does in a PinInput, the same in all four libraries: the cell
 * to clear and the cell to focus, or `null` when there is nothing to do.
 *
 * On a cell with a digit it blanks that cell and stays, so correcting the last
 * digit of 418023 and typing 9 gives 418029. On an empty cell it moves back
 * and blanks the one before. Nothing shifts: zag splices the cell out and
 * moves back, which put the next digit in the wrong place (#307).
 */
export function pinInputBackspace(
  cells: readonly string[],
  index: number,
): { clear: number; focus: number } | null {
  if (!Number.isInteger(index) || index < 0 || index >= cells.length) return null;
  if ((cells[index] ?? "") !== "") return { clear: index, focus: index };
  if (index === 0) return null;
  return { clear: index - 1, focus: index - 1 };
}
