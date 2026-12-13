import { Component, computed, input } from "@angular/core";
import {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockSectionStyles,
  blockToneAttributes,
  cx,
  type BlockPadding,
  type BlockTone,
  type BlockWidth,
} from "@ui-organized/blocks-core";

/**
 * A full-width band with a surface and a centred column. Every block is one,
 * and anything a block doesn't cover goes in one.
 *
 * Its inner column is a Container, so a Grid or any block-aware layout inside
 * it responds to the section's width, not the window's.
 *
 * The selector is the bare attribute, so the band can be any element: React's
 * `render={<footer />}` is `<footer uioSection>` here. A caller's own `class`
 * stays beside the section's.
 *
 * ```html
 * <section uioSection tone="subtle" padding="lg">
 *   <h2>Features</h2>
 * </section>
 * ```
 */
@Component({
  selector: "[uioSection]",
  standalone: true,
  template: `<div [class]="innerClass()"><ng-content /></div>`,
  host: {
    "[class]": "hostClass()",
    "[attr.data-tone]": "dataTone()",
  },
})
export class UioSection {
  /**
   * The surface: `default` or `subtle` from the page's own, `inverse` for the
   * other mode, or `none` to paint nothing. Defaults to `default`.
   */
  readonly tone = input<BlockTone>("default");
  /** The space above and below the content. Defaults to `md`. */
  readonly padding = input<BlockPadding>("md");
  /** The widest the inner column gets: 40, 60 or 72.5rem, or `full`. Defaults to `lg`. */
  readonly width = input<BlockWidth>("lg");

  protected readonly hostClass = computed(() =>
    blockSectionStyles({ tone: this.tone(), padding: this.padding() }),
  );
  /** `"inverse"` or `undefined`, which leaves the attribute off. */
  protected readonly dataTone = computed(() => blockToneAttributes(this.tone())["data-tone"]);
  protected readonly innerClass = computed(() =>
    cx(blockContainerStyles({ width: this.width() }), BLOCK_SECTION_INNER_CLASS),
  );
}
