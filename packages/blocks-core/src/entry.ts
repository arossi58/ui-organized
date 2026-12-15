/**
 * The entry card BlogPosts and Portfolio share: a post, a project. Its class
 * recipe and the key an entry takes in its list. The markup each adapter
 * renders is written out at the top of `styles/entry.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";

/**
 * How an entry card arranges its picture and its text: the picture over the
 * text (`stacked`), the picture at the start of a row from 45rem (`row`), or
 * the picture beside the text in halves from 45rem, with a larger title
 * (`feature`). Below 45rem every layout is `stacked`.
 */
export type BlockEntryLayout = "stacked" | "row" | "feature";

/**
 * An entry card: a post in BlogPosts, a project in Portfolio. A Card holding a
 * picture, tags, a title that may be the link to the entry, and a line or two
 * of text. `linked` marks an entry whose title is a link, which is stretched
 * over the whole card.
 */
export const blockEntryStyles = cva("block-entry", {
  variants: {
    layout: {
      stacked: "block-entry--stacked",
      row: "block-entry--row",
      feature: "block-entry--feature",
    } satisfies Record<BlockEntryLayout, string>,
    linked: { true: "block-entry--linked", false: "" },
  },
  defaultVariants: { layout: "stacked", linked: false },
});

export type BlockEntryVariants = VariantProps<typeof blockEntryStyles>;

/** The fields an entry is keyed by. A title that isn't a string is skipped. */
export interface EntryKeyFields {
  id?: string;
  href?: string;
  title?: unknown;
}

/**
 * An entry's key in its list: its `id`, then its `href`, then its title when
 * that is text, and its place in the list for want of all three.
 */
export function entryKey(entry: EntryKeyFields, index = 0): string {
  if (entry.id != null) return entry.id;
  if (entry.href != null) return entry.href;
  return typeof entry.title === "string" ? entry.title : String(index);
}
