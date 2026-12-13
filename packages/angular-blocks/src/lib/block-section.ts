import { Directive, ElementRef, computed, inject, input } from "@angular/core";
import { nextMachineId } from "@ui-organized/angular";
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
 * What every Section-based block shares: the band's classes and `data-tone` on
 * the host, and the class of the inner column its template wraps the content
 * in (`<div [class]="innerClass()">`).
 *
 * A block is a Section, but two components can't share one host element, so a
 * block doesn't render a `UioSection`: it extends this, which `UioSection`
 * extends too. The host binds blocks-core's section recipe merged with the
 * block's own (`blockClass`), and a caller's `class` stays beside both.
 */
@Directive({
  host: {
    "[class]": "hostClass()",
    "[attr.data-tone]": "dataTone()",
  },
})
export abstract class BlockSection {
  /**
   * The surface: `default` or `subtle` from the page's own, `inverse` for the
   * other mode, or `none` to paint nothing. Defaults to `default`.
   */
  readonly tone = input<BlockTone>("default");
  /**
   * The space above and below the content. Each step grows once the section is
   * 45rem wide. Defaults to `md`. A page can give a step its own value, at
   * every width, with `--block-padding-sm`, `-md` or `-lg` (`BLOCK_HOOKS`).
   */
  readonly padding = input<BlockPadding>("md");
  /**
   * The widest the inner column gets: 40, 60 or 72.5rem, or `full`. Defaults
   * to `lg`. A page can redefine a width with `--block-width-sm`, `-md` or
   * `-lg`, and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  readonly width = input<BlockWidth>("lg");

  /** The block's own classes beside the section's, read inside `hostClass`. */
  protected blockClass(): string | undefined {
    return undefined;
  }

  protected readonly hostClass = computed(() =>
    cx(blockSectionStyles({ tone: this.tone(), padding: this.padding() }), this.blockClass()),
  );
  /** `"inverse"` or `undefined`, which leaves the attribute off. */
  protected readonly dataTone = computed(() => blockToneAttributes(this.tone())["data-tone"]);
  protected readonly innerClass = computed(() =>
    cx(blockContainerStyles({ width: this.width() }), BLOCK_SECTION_INNER_CLASS),
  );
}

/**
 * A Section-based block named by its own title: the host's `aria-labelledby`
 * points at the title's id, unless the caller names the block with
 * `aria-label` or `aria-labelledby` of its own.
 *
 * Those are read off the host element when the host bindings run, which is
 * after the caller's template has written its own bindings to it, so a bound
 * `[attr.aria-label]` counts as well as a static one. (An injected
 * `HostAttributeToken` would see only the static attribute.) A caller's
 * `aria-labelledby` is kept rather than overwritten.
 *
 * `title` is an input on each block, so the host never keeps it as a tooltip.
 */
@Directive({
  host: {
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export abstract class TitledBlockSection extends BlockSection {
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The id of the element holding the title. */
  protected readonly titleId = `block:${nextMachineId()}:title`;

  /** Whether there is a title to be named by. FeatureGrid's and Metrics' is optional. */
  protected hasTitle(): boolean {
    return true;
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId, this.hasTitle());
  }
}

/**
 * What a titled block's host binds as `aria-labelledby`: the caller's own when
 * it wrote one, nothing when the caller named the block with `aria-label`, and
 * the title's id otherwise. For the blocks that are not Sections
 * (SettingsSection, DashboardPanel), which bind it themselves.
 */
export function blockLabelledBy(
  host: HTMLElement,
  titleId: string,
  hasTitle = true,
): string | null {
  const own = host.getAttribute("aria-labelledby");
  if (own !== null && own !== titleId) return own;
  if (host.getAttribute("aria-label") !== null) return null;
  return hasTitle ? titleId : null;
}
