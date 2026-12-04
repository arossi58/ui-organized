import { cva, type VariantProps } from "class-variance-authority";

export const sheetStyles = cva("sheet__popup", {
  variants: {
    // `start` and `end` follow the page's direction: `end` is the right edge
    // in a left-to-right page and the left edge under dir="rtl". `left` and
    // `right` stay pinned to that physical edge in either direction.
    side: {
      top:    "sheet__popup--top",
      end:    "sheet__popup--end",
      bottom: "sheet__popup--bottom",
      start:  "sheet__popup--start",
      right:  "sheet__popup--right",
      left:   "sheet__popup--left",
    },
    size: {
      sm: "sheet__popup--sm",
      md: "sheet__popup--md",
      lg: "sheet__popup--lg",
    },
  },
  defaultVariants: {
    side: "end",
    size: "md",
  },
});

export type SheetVariants = VariantProps<typeof sheetStyles>;
