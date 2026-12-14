import { Directive, computed, input } from "@angular/core";
import { blockProseStyles, type BlockProseSize } from "@ui-organized/blocks-core";

/**
 * Type for rich text, such as an article's body from Markdown or a CMS: its
 * headings, paragraphs, lists, quotes, code, rules, tables and figures.
 *
 * Not a section: put it in one, or in a Container or a card. It fills its
 * column, so a narrow column (a Section of width `sm`) keeps the lines short
 * enough to read. It styles only those elements as its direct children, so a
 * component placed among them keeps its own look, and only links, code and
 * images with no class of their own, as Markdown writes them.
 *
 * A directive, like Container: the caller's children are the text as they
 * stand. Bind a CMS's HTML with `[innerHTML]`, which Angular sanitises. The
 * selector is the bare attribute, so `<article uioProse>` is React's
 * `render={<article />}`.
 *
 * ```html
 * <div uioProse size="lg">
 *   <h2>What to lead with</h2>
 *   <p>Start with the change a reader will notice first.</p>
 * </div>
 * ```
 */
@Directive({
  selector: "[uioProse]",
  standalone: true,
  host: { "[class]": "hostClass()" },
})
export class UioProse {
  /**
   * The text size: body-medium (`md`, the default) for text beside other
   * content, or body-large (`lg`) for an article the page is about. Its
   * headings sit a step or two above.
   */
  readonly size = input<BlockProseSize>("md");

  protected readonly hostClass = computed(() => blockProseStyles({ size: this.size() }));
}
