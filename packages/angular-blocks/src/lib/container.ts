import { Directive, computed, input } from "@angular/core";
import { blockContainerStyles, type BlockWidth } from "@ui-organized/blocks-core";

/**
 * A centred column of at most `width`, with a gutter. Blocks inside it lay out
 * against its width. A Section already has one; use this for content outside a
 * section, or a narrower column inside one.
 *
 * The gutter is 20px, and 32px once the space it sits in is 45rem wide, the
 * same as a Section's, so a Container between sections lines up with them. A
 * Container inside another (or inside a Section) adds no gutter of its own.
 *
 * A directive, not a component: the caller's children are already the
 * column's, so there is nothing to project and no template. The selector is
 * the bare attribute, so any element can be the column (`<section uioContainer>`).
 *
 * ```html
 * <div uioContainer width="md"><p>…</p></div>
 * ```
 */
@Directive({
  selector: "[uioContainer]",
  standalone: true,
  host: { "[class]": "hostClass()" },
})
export class UioContainer {
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  readonly width = input<BlockWidth>("lg");

  protected readonly hostClass = computed(() => blockContainerStyles({ width: this.width() }));
}
